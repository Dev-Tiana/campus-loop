import {reviewServiceListing,answerProviderQuestion,answerCustomerQuestion} from './provider-assistant.js';
import React,{useEffect,useState} from 'react';
import {Sparkles,X} from 'lucide-react';

export default function ProviderSetupAssistant({
  user,
  businesses=[],
  listings=[],
  actionRequiredCount=0,
  onCreateBusiness,
  onAddService,
  onManage,
  onBrowse,
  onRequest,
  onRequests,
  onAppointments,
  onNotifications,
  onAccount,
  onHelp
}){
 const [open,setOpen]=useState(false),[step,setStep]=useState(0),[businessId,setBusinessId]=useState('');
 const [question,setQuestion]=useState('');
 const [reply,setReply]=useState('');
 const [asking,setAsking]=useState(false);
 const [aiStatus,setAiStatus]=useState('');
 const role=user?.accountRole;
 const isProvider=role==='provider';
 const isCustomer=role==='customer';

 useEffect(()=>{
  setReply('');setAiStatus('');setQuestion('');setStep(0);
  if(!user?.id||(!isProvider&&!isCustomer)){setOpen(false);return;}
  try{if(!localStorage.getItem('campus-loop-assistant-seen-'+user.id)){setOpen(true);setStep(0);}}catch{}
 },[user?.id,role]);

 if(!user||(!isProvider&&!isCustomer))return null;

 const selected=businesses.find(b=>b.id===businessId)||businesses[0];
 const linked=listings.filter(l=>l.businessId===selected?.id);
 const combined=isProvider?listings.map(l=>({listing:l,review:reviewServiceListing(l)})).filter(x=>x.review.needsReview):[];

 async function ask(e){
  e.preventDefault();
  if(!question.trim()||asking)return;
  setAsking(true);setAiStatus('');
  try{
   const payload=isProvider
    ? {question:question.trim()+'\nCurrent provider business: '+(selected?.name||'none selected')+'. Existing service listings: '+linked.slice(0,8).map(l=>String(l.title||l.serviceType||'Untitled').slice(0,65)+' (₦'+String(l.price??'not set')+')').join('; ')+'. Give guidance using these actual listings without claiming you made changes.'}
    : {question:question.trim()};
   const response=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||'AI unavailable');
   setReply(result.answer);setAiStatus('Lumi replied');
  }catch(err){
   setReply(isProvider?answerProviderQuestion(question):answerCustomerQuestion(question));
   setAiStatus((err.name==='TimeoutError'?'The AI request took too long.':err.message||'AI unavailable')+' Showing basic guidance instead.');
  }finally{setAsking(false);}
 }

 function close(){setOpen(false);try{localStorage.setItem('campus-loop-assistant-seen-'+user.id,'1');}catch{}}

 if(isCustomer){
  const nextCustomer=()=>{
   if(step<3){setStep(v=>v+1);return;}
   close();onBrowse?.();
  };
  return <>
   <button type="button" className="lumi-launcher" aria-label="Open Lumi assistant" onClick={()=>{setStep(0);setOpen(true);}}><Sparkles size={19} aria-hidden="true"/><span>Lumi</span></button>
   {open&&<div role="presentation" className="lumi-modal-backdrop" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label="Lumi assistant" className="lumi-modal-card" onClick={e=>e.stopPropagation()}>
     <div className="lumi-modal-header"><strong className="lumi-modal-title"><Sparkles size={20}/> Lumi · Your Campus Loop helper</strong><button type="button" className="icon-btn" aria-label="Close assistant" onClick={close}><X size={18}/></button></div>
     <p className="lumi-step-label">Guide {step+1} of 4</p>
     {step===0&&<><h3>Welcome! Let's find what you need.</h3><p>Use <strong>Explore</strong> to browse verified campus services by category, area, or visit type, or post one <strong>Service request</strong> so matching providers reply to you.</p><p className="muted">You can also check Housing &amp; Roommates or Campus Guide from the menu.</p></>}
     {step===1&&<><h3>Create requests &amp; compare offers</h3><p>When you submit a request with your preferred time, location, and optional budget, matching providers can accept your budget or send a quote.</p><p className="muted">Open <strong>Requests</strong> anytime to inspect every offer, inclusions, and provider details.</p></>}
     {step===2&&<><h3>Approve bookings &amp; track statuses</h3><p>When a provider accepts your budget or sends a booking confirmation, you will see an approval popup and an <strong>Action Required</strong> card on your dashboard until you choose <strong>Approve Booking</strong> or <strong>Decline</strong>.</p><p className="muted"><strong>Statuses:</strong> Open (waiting/reviewing), Booked or Viewing confirmed (scheduled), Completed (finished), Cancelled (closed).{actionRequiredCount>0?' You currently have '+actionRequiredCount+' pending '+(actionRequiredCount===1?'action':'actions')+'.':''}</p></>}
     {step===3&&<><h3>Chats, notifications &amp; account</h3><p>Use <strong>Notifications</strong> (bell badge) for unread chat messages and updates, and <strong>Action Required</strong> for pending booking approvals. Opening a chat clears its unread messages automatically.</p><p className="muted">Visit <strong>Appointments</strong> for reminders and <strong>Account</strong> for saved listings, profile photo, or Help &amp; Support.</p></>}
     <div className="lumi-modal-section">
      <strong>Quick shortcuts</strong>
      <div className="row-actions">
       <button type="button" className="secondary" onClick={()=>{close();onBrowse?.();}}>Explore services</button>
       <button type="button" className="secondary" onClick={()=>{close();onRequest?.();}}>Request a service</button>
       <button type="button" className="secondary" onClick={()=>{close();onRequests?.();}}>My Requests</button>
       <button type="button" className="secondary" onClick={()=>{close();onAppointments?.();}}>Appointments</button>
       <button type="button" className="secondary" onClick={()=>{close();onNotifications?.();}}>Notifications</button>
       <button type="button" className="secondary" onClick={()=>{close();onAccount?.();}}>Account</button>
       <button type="button" className="secondary" onClick={()=>{close();onHelp?.();}}>Help &amp; Support</button>
      </div>
     </div>
     <div className="lumi-modal-section">
      <strong>Ask Lumi</strong>
      <p className="muted">Ask about finding providers, sending requests, booking approvals, statuses, chat or notifications. You can also use Nigerian Pidgin.</p>
      <form onSubmit={ask} className="lumi-ask-form">
       <input aria-label="Question for Lumi" placeholder="How do booking approvals work?" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={300}/>
       <button type="submit" className="dark" disabled={!question.trim()||asking}>{asking?'Thinking…':'Ask AI'}</button>
      </form>
      {aiStatus&&<p role="status" className="muted">{aiStatus}</p>}
      {reply&&<p role="status" className="lumi-reply-box">{reply}</p>}
     </div>
     <div className="lumi-modal-actions">
      {step>0&&<button type="button" className="secondary" onClick={()=>setStep(v=>v-1)}>Back</button>}
      <button type="button" className="dark" onClick={nextCustomer}>{step<3?'Next tip':'Explore services'}</button>
      <button type="button" className="secondary" onClick={close}>Not now</button>
     </div>
    </section>
   </div>}
  </>;
 }

 function next(){if(step===0){setStep(1);return;}if(step===1){if(!selected){close();onCreateBusiness();}else setStep(2);return;}if(step===2){close();onAddService(selected,!linked.length);return;}close();onManage();}
 return <><button type="button" className="lumi-launcher" aria-label="Open Lumi business setup assistant" onClick={()=>{setStep(0);setOpen(true);}}><Sparkles size={19} aria-hidden="true"/><span>Lumi</span></button>
 {open&&<div role="presentation" className="lumi-modal-backdrop" onClick={close}>
 <section role="dialog" aria-modal="true" aria-label="Lumi business setup assistant" className="lumi-modal-card" onClick={e=>e.stopPropagation()}>
 <div className="lumi-modal-header"><strong className="lumi-modal-title"><Sparkles size={20}/> Lumi · Your setup helper</strong><button type="button" className="icon-btn" aria-label="Close assistant" onClick={close}><X size={18}/></button></div>
 <p className="lumi-step-label">Step {step+1} of 4</p>
 {step===0&&<><h3>Welcome! Let's organize your services.</h3><p>Create one business page, then give each service its own listing, price and photos. This makes it easier for customers to choose what they need.</p><p className="muted">For example, Hair Revamping and Hair Ventilation should be separate listings.</p></>}
 {step===1&&<><h3>Choose your business</h3><p>{businesses.length?'Select the business you want to work on.':'Start by creating your business page.'}</p>{businesses.length>0&&<label>Business<select value={selected?.id||''} onChange={e=>setBusinessId(e.target.value)}>{businesses.map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select></label>}</>}
 {step===2&&<><h3>Add one service at a time</h3><p>Enter one service name, its price, description and photos. Save it, then add the next service.</p><p><strong>Important:</strong> Optional extras are additions to one service, not a place to combine unrelated services.</p><p className="muted">{selected?.name}: {linked.length} existing {linked.length===1?'listing':'listings'}.</p></>}
 {step===3&&<><h3>Review your listings</h3><p>Each service should have its own price, description and photos. Open My Business to edit existing listings and link any unassigned services.</p>{combined.length>0&&<><strong>{combined.length} listings may need review:</strong><ul>{combined.slice(0,5).map(({listing,review},i)=><li key={listing.id||i}>{listing.title||listing.serviceType||'Untitled listing'}: {review.issues.join(' ')}</li>)}</ul><p className="muted">Keep your original listings until you have checked the changes.</p></>}</>}
 <div className="lumi-modal-section"><strong>Your current services</strong><p className="muted">These are the listings already linked to {selected?.name||'your selected business'}. No existing listing will be changed by AI.</p>{linked.length?<ul>{linked.slice(0,8).map(l=><li key={l.id}>{l.title||l.serviceType||'Untitled service'} {l.price!=null?'· ₦'+l.price:''}</li>)}</ul>:<p className="muted">No linked services yet.</p>}<div className="row-actions"><button type="button" className="secondary" onClick={()=>{close();onManage();}}>Open My Business</button>{selected&&<button type="button" className="secondary" onClick={()=>{close();onAddService(selected,false);}}>Create a separate service listing</button>}</div></div>
 <div className="lumi-modal-section"><strong>Ask the assistant</strong><p className="muted">Ask about adding services, prices, photos or fixing a listing. You can also use Nigerian Pidgin.</p><form onSubmit={ask} className="lumi-ask-form"><input aria-label="Question for setup assistant" placeholder="How do I change my price?" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={300}/><button type="submit" className="dark" disabled={!question.trim()||asking}>{asking?'Thinking…':'Ask AI'}</button></form>{aiStatus&&<p role="status" className="muted">{aiStatus}</p>}{reply&&<p role="status" className="lumi-reply-box">{reply}</p>}</div>
 <div className="lumi-modal-actions">{step>0&&<button type="button" className="secondary" onClick={()=>setStep(v=>v-1)}>Back</button>}<button type="button" className="dark" onClick={next}>{step===0?'Get started':step===1?(selected?'Continue':'Create business'):step===2?'Add service':'My Business'}</button>{step===2&&<button type="button" className="secondary" onClick={()=>setStep(3)}>Review existing listings</button>}<button type="button" className="secondary" onClick={close}>Not now</button></div>
 </section></div>}</>;
}

