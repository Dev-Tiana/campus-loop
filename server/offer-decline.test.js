import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {pendingActionItems,unreadNotificationsSummary} from '../src/booking-approvals.js';

test('individual offer decline preserves other offers, updates notifications and blocks unauthorized/duplicate calls',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'campusloop-decline-'));
  const port=String(21000+Math.floor(Math.random()*20000));
  const server=spawn(process.execPath,['server/index.js'],{
    env:{...process.env,PORT:port,MONGODB_URI:'',NODE_ENV:'test',LOCAL_DATA_FILE:join(dir,'data.json')}
  });
  const base='http://127.0.0.1:'+port+'/api/';
  async function call(path,body,cookie){
    const response=await fetch(base+path,{
      method:body!==undefined?'POST':'GET',
      headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
      body:body!==undefined?JSON.stringify(body):undefined
    });
    return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  async function ok(path,body,cookie){
    const result=await call(path,body,cookie);
    assert.equal(result.status,200,JSON.stringify(result.data));
    return result;
  }
  try{
    for(let i=0;i<40;i++){
      try{await ok('state',undefined);break;}catch(error){if(i===39)throw error;await pause(50);}
    }
    const signup=(name,role)=>ok('account/signup',{accountRole:role,name,email:name.toLowerCase()+'@example.com',password:'testonly123',campus:'delsu-abraka'});
    const customer=await signup('AdaCustomer','customer');
    const otherCustomer=await signup('OtherCustomer','customer');
    const providerA=await signup('ProviderOne','provider');
    const providerB=await signup('ProviderTwo','provider');
    const outsider=await signup('OutsiderProvider','provider');

    const listingSpec={category:'Nails',area:'Big Gate',description:'Gel manicure studio',package:'Gel manicure',price:12000,modes:['Home visit']};
    const listingA=(await ok('listings',{...listingSpec,title:'Ada Nails Studio'},providerA.cookie)).data.id;
    const listingB=(await ok('listings',{...listingSpec,title:'Bella Nails Bar'},providerB.cookie)).data.id;

    // Multi-offer request
    const reqId=(await ok('requests',{category:'Nails',details:'Gel manicure with chrome finish',budget:12000,mode:'Home visit',time:'Tomorrow at 2 pm'},customer.cookie)).data.id;
    const otherReqId=(await ok('requests',{category:'Nails',details:'Classic manicure',budget:9000,mode:'Home visit',time:'Friday at 11 am'},customer.cookie)).data.id;

    const quote={price:12000,time:'Tomorrow at 2 pm',details:'Included extensions'};
    const offerAResp=await ok('requests/'+reqId+'/offer',{...quote,listing:listingA},providerA.cookie);
    const offerBResp=await ok('requests/'+reqId+'/offer',{...quote,listing:listingB,price:13500},providerB.cookie);
    await ok('requests/'+reqId+'/offers/'+offerAResp.data.id+'/message',{message:'Available at 2 pm sharp.'},providerA.cookie);
    await ok('requests/'+reqId+'/offers/'+offerBResp.data.id+'/message',{message:'I can include edge control.'},providerB.cookie);

    // Confirm customer initially sees 2 active offers and unread notifications for both
    let custState=(await ok('state',undefined,customer.cookie)).data;
    let trackedReq=custState.requests.find(r=>r.id===reqId);
    assert.equal(trackedReq.status,'Open');
    assert.equal(trackedReq.statusLabel,'2 offers received');
    assert.equal(trackedReq.offers.length,2);
    assert.equal(pendingActionItems(custState.requests,custState.user,custState.listings).filter(i=>i.request.id===reqId)[0].offers.length,2);
    assert.equal(unreadNotificationsSummary(custState.notifications).unreadCount,4); // 2 offer + 2 message

    // Unauthorized decline attempts:
    // 1. Provider cannot decline offer
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1},providerA.cookie)).status,403);
    // 2. Another customer cannot decline offer
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1},otherCustomer.cookie)).status,404);
    // 3. Outsider provider cannot decline offer
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1},outsider.cookie)).status,403);
    // 4. Offer belonging to another request fails with 404
    assert.equal((await call('requests/'+otherReqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1},customer.cookie)).status,404);
    // 5. Stale revision fails with 409
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:99},customer.cookie)).status,409);

    // Valid individual offer decline with clientMutationId
    const mutationId='decline_offer_a_12345';
    const declined=(await ok('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1,clientMutationId:mutationId},customer.cookie)).data;
    assert.equal(declined.id,offerAResp.data.id);
    assert.equal(declined.status,'declined');

    // Duplicate retry with SAME clientMutationId is idempotent (200)
    const idempotent=await ok('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1,clientMutationId:mutationId},customer.cookie);
    assert.equal(idempotent.data.id,offerAResp.data.id);
    assert.equal(idempotent.data.status,'declined');

    // Second decline WITHOUT same clientMutationId is blocked (409)
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/decline',{revision:1},customer.cookie)).status,409);

    // Request remains Open, Provider B's offer stays active, Action Required drops declined offer, unread notifications for Offer A marked read
    custState=(await ok('state',undefined,customer.cookie)).data;
    trackedReq=custState.requests.find(r=>r.id===reqId);
    assert.equal(trackedReq.status,'Open');
    assert.equal(trackedReq.statusLabel,'1 offer received');
    assert.equal(trackedReq.offers.find(o=>o.id===offerAResp.data.id).status,'declined');
    assert.equal(trackedReq.offers.find(o=>o.id===offerBResp.data.id).status,undefined);
    const reqAction=pendingActionItems(custState.requests,custState.user,custState.listings).find(i=>i.request.id===reqId);
    assert.equal(reqAction.offers.length,1);
    assert.equal(reqAction.offers[0].id,offerBResp.data.id);
    assert.equal(unreadNotificationsSummary(custState.notifications).unreadCount,2); // only Provider B's offer + message

    // Confirming or messaging the declined offer fails with 409
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/confirm',{revision:1},customer.cookie)).status,409);
    assert.equal((await call('requests/'+reqId+'/offers/'+offerAResp.data.id+'/message',{message:'Wait actually?'},customer.cookie)).status,409);

    // Declined provider receives 'offer-declined' notification once and sees declined state
    const provAState=(await ok('state',undefined,providerA.cookie)).data;
    const declinedNotices=provAState.notifications.filter(n=>n.type==='offer-declined'&&n.offerId===offerAResp.data.id);
    assert.equal(declinedNotices.length,1);
    assert.equal(provAState.requests.find(r=>r.id===reqId).statusLabel,'Offer declined');
    assert.equal(provAState.requests.find(r=>r.id===reqId).customerAvatarUrl,null);
    // Provider A cannot re-submit exact same declined terms (409), but CAN revise price
    assert.equal((await call('requests/'+reqId+'/offer',{...quote,listing:listingA},providerA.cookie)).status,409);

    // Customer can still confirm Provider B's active offer
    await ok('requests/'+reqId+'/offers/'+offerBResp.data.id+'/confirm',{revision:1},customer.cookie);
    const afterConfirm=(await ok('state',undefined,customer.cookie)).data;
    assert.equal(afterConfirm.requests.find(r=>r.id===reqId).status,'Booked');
    // Once booked, cannot decline remaining offer
    assert.equal((await call('requests/'+reqId+'/offers/'+offerBResp.data.id+'/decline',{revision:1},customer.cookie)).status,409);

    // Declining the ONLY active offer on otherReqId keeps the request Open with 'Waiting for replies', Action Required 0, and preserves full-request cancel
    const soloOffer=(await ok('requests/'+otherReqId+'/offer',{price:9000,time:'Friday at 11 am',details:'Quick braids',listing:listingA},providerA.cookie)).data;
    await ok('requests/'+otherReqId+'/offers/'+soloOffer.id+'/decline',{revision:1},customer.cookie);
    custState=(await ok('state',undefined,customer.cookie)).data;
    const soloReq=custState.requests.find(r=>r.id===otherReqId);
    assert.equal(soloReq.status,'Open');
    assert.equal(soloReq.statusLabel,'Waiting for replies');
    assert.equal(pendingActionItems(custState.requests,custState.user,custState.listings).length,0);

    // Existing full-request cancel continues to work cleanly on open requests
    await ok('requests/'+otherReqId+'/cancel',{},customer.cookie);
    const cancelledState=(await ok('state',undefined,customer.cookie)).data;
    assert.equal(cancelledState.requests.find(r=>r.id===otherReqId).status,'Cancelled');
  }finally{
    if(server.exitCode===null&&server.signalCode===null){
      server.kill();
      await new Promise(resolve=>server.once('exit',resolve));
    }
    await rm(dir,{recursive:true,force:true});
  }
});
