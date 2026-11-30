import {availableBooking,formatBookingTime} from '../shared/booking-options.js';

export function pendingActionItems(requests=[],user=null,listings=[],now=Date.now()){
 if(!user?.id)return [];
 const items=[];
 for(const r of requests){
  if(!r)continue;
  const own=r.owner===user.id;
  const canActAsCustomer=own&&(user.accountRole!=='provider'||r.category==='Housing');
  const activeOffers=Array.isArray(r.offers)?r.offers.filter(o=>o.status!=='declined'):[];
  if(canActAsCustomer&&r.status==='Open'&&r.kind!=='food-order'&&activeOffers.length>0){
   const sorted=[...activeOffers].sort((a,b)=>(b.updatedAt||b.created||0)-(a.updatedAt||a.created||0));
   const primary=sorted[0];
   const listing=listings.find(l=>l.id===primary.listing);
   items.push({
    key:'offer:'+r.id+':'+primary.id+':'+(primary.revision||1),
    kind:'offer',
    audience:'customer',
    request:r,
    offer:primary,
    offers:sorted,
    listing,
    title:r.serviceType||r.categoryName||r.category||'Service booking',
    providerName:listing?.title||'Provider',
    price:primary.terms?.price??r.budget??null,
    time:primary.terms?.time||r.time||'Time to confirm',
    mode:primary.terms?.mode||r.mode||'',
    acceptedBudget:!!primary.terms?.acceptedBudget,
    details:primary.terms?.details||r.details||'',
    updatedAt:primary.updatedAt||primary.created||r.updatedAt||r.created||0
   });
   continue;
  }
  const proposal=availableBooking(r)?r.booking?.proposedTime:null;
  const canRespondReschedule=canActAsCustomer||(!own&&r.offers?.some(o=>o.id===r.confirmed&&o.provider===user.id));
  if(proposal&&proposal.by!==user.id&&proposal.at>now&&canRespondReschedule){
   const listing=listings.find(l=>l.id===r.booking?.listing);
   items.push({
    key:'reschedule:'+r.id+':'+proposal.id,
    kind:'reschedule',
    audience:own?'customer':'provider',
    request:r,
    proposal,
    listing,
    title:r.booking?.listingTitle||r.serviceType||r.categoryName||r.category||'Appointment',
    providerName:own?(r.booking?.providerName||listing?.title||'Provider'):(r.student||'Customer'),
    price:r.booking?.agreedPrice??null,
    time:formatBookingTime(proposal.at),
    currentTime:r.booking?.time||'',
    mode:r.booking?.terms?.mode||r.mode||'',
    acceptedBudget:false,
    details:r.details||'',
    updatedAt:r.booking?.changedAt||r.updatedAt||r.created||0
   });
   continue;
  }
  if(!own&&r.kind==='food-order'&&r.foodOrder?.seller===user.id&&r.status==='Pending seller'){
   items.push({
    key:'food-order:'+r.id,
    kind:'food-order',
    audience:'provider',
    request:r,
    title:r.foodOrder?.item||r.serviceType||'Food order',
    providerName:r.student||'Customer',
    price:r.foodOrder?.total??null,
    time:r.time||'Scheduled pickup or delivery',
    mode:r.foodOrder?.fulfilment||r.mode||'',
    acceptedBudget:false,
    details:r.details||'',
    updatedAt:r.updatedAt||r.created||0
   });
  }
 }
 return items.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
}

export function unreadNotificationsSummary(notifications=[],activeChat=null){
 const unread=[];
 const seenOfferKeys=new Set();
 for(const n of notifications){
  if(!n||n.readAt)continue;
  if(activeChat&&n.type==='message'&&n.requestId===activeChat.request&&n.offerId===activeChat.offer)continue;
  if(n.type==='offer'&&n.requestId&&n.offerId){
   const k='offer:'+n.requestId+':'+n.offerId;
   if(seenOfferKeys.has(k))continue;
   seenOfferKeys.add(k);
  }
  unread.push(n);
 }
 return {unread,unreadCount:unread.length};
}
