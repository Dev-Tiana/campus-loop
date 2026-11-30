import React,{useEffect,useState} from 'react';
import {AlertCircle,CalendarCheck,Check,Clock,MapPin,Store,X} from 'lucide-react';
import {OfferTerms} from './OfferForm.jsx';
import {money} from '../server/seed.js';

const naira=value=>'₦'+money(value);

export function BookingApprovalModal({
  item,
  listings=[],
  submittingKey='',
  error='',
  onApprove,
  onDecline,
  onOpenRequest,
  onDismiss
}){
 const [selectedOfferId,setSelectedOfferId]=useState('');

 useEffect(()=>{
  setSelectedOfferId(item?.offer?.id||'');
 },[item?.key,item?.offer?.id]);

 if(!item)return null;

 const offers=item.offers||[];
 const chosenOffer=offers.find(o=>o.id===selectedOfferId)||item.offer;
 const chosenListing=chosenOffer?listings.find(l=>l.id===chosenOffer.listing)||item.listing:item.listing;
 const isBusy=submittingKey===item.key;
 const isReschedule=item.kind==='reschedule';
 const isMultiOffer=offers.length>1;
 const resolvedPrice=chosenOffer?.terms?.price??item.price;
 const resolvedTime=chosenOffer?.terms?.time||item.time;
 const resolvedMode=chosenOffer?.terms?.mode||item.mode;
 const resolvedAcceptedBudget=chosenOffer?!!chosenOffer.terms?.acceptedBudget:item.acceptedBudget;
 const providerTitle=chosenListing?.title||item.providerName||'Provider';
 const area=item.request?.serviceLocation?.area||chosenListing?.area||'';

 function handleDecline(){
  if(isBusy)return;
  onDecline(item,chosenOffer);
 }

 return <div className="overlay cl-approval-overlay" role="presentation" onClick={e=>{if(e.target===e.currentTarget&&!isBusy)onDismiss(item.key);}}>
  <section className="dialog cl-approval-dialog" role="dialog" aria-modal="true" aria-labelledby="cl-approval-heading">
   <button type="button" className="icon-btn close" aria-label="Review later" disabled={isBusy} onClick={()=>onDismiss(item.key)}><X size={20}/></button>
   <span className="eyebrow cl-approval-eyebrow"><AlertCircle size={14} aria-hidden="true"/> {isReschedule?'Reschedule approval required':'Booking approval required'}</span>
   <h2 id="cl-approval-heading">{isReschedule?'Approve new booking time?':'A booking requires your approval'}</h2>
   <p className="muted">
    {isReschedule
     ?'Your provider proposed a new appointment date and time. Approve to update your booking or decline to keep the original time.'
     :resolvedAcceptedBudget
      ?'A provider accepted your requested service and budget. Confirm if you want to lock in this booking.'
      :'A provider sent a booking offer for your request. Review the details below and choose whether to approve or decline.'}
   </p>

   {isMultiOffer&&<div className="cl-approval-switcher" role="group" aria-label="Choose offer to review">
    <span className="muted">{offers.length} provider offers awaiting approval — declining one keeps the other offers open:</span>
    <div className="cl-approval-offer-tabs">
     {offers.map(o=>{
      const l=listings.find(x=>x.id===o.listing);
      const active=o.id===chosenOffer?.id;
      return <button type="button" key={o.id} disabled={isBusy} className={active?'option-chip is-selected':'option-chip'} onClick={()=>setSelectedOfferId(o.id)}>
       {l?.title||'Provider'} · {o.terms?.price!=null?naira(o.terms.price):'Quote'}
      </button>;
     })}
    </div>
   </div>}

   <div className="cl-approval-card">
    <div className="cl-approval-card-head">
     <strong>{item.title}</strong>
     {resolvedPrice!=null&&<span className="cl-approval-price">{naira(resolvedPrice)}</span>}
    </div>
    <div className="cl-approval-meta">
     <span><Store size={15} aria-hidden="true"/> <strong>Provider:</strong> {providerTitle}</span>
     <span><CalendarCheck size={15} aria-hidden="true"/> <strong>{isReschedule?'Proposed date:':'Booking date:'}</strong> {resolvedTime}</span>
     {isReschedule&&item.currentTime&&<span><Clock size={15} aria-hidden="true"/> <strong>Current date:</strong> {item.currentTime}</span>}
     {(resolvedMode||area)&&<span><MapPin size={15} aria-hidden="true"/> {[resolvedMode,area].filter(Boolean).join(' · ')}</span>}
    </div>
    {resolvedAcceptedBudget&&<span className="status is-pending">Provider accepted your budget</span>}
    {chosenOffer?.terms&&<div className="cl-approval-terms"><OfferTerms terms={chosenOffer.terms} hideServiceType hideAcceptance/></div>}
   </div>

   {error&&<p className="error" role="alert">{error}</p>}

   <div className="cl-approval-actions">
    <button type="button" className="dark" disabled={isBusy} onClick={()=>onApprove(item,chosenOffer)}>
     <Check size={17} aria-hidden="true"/> {isBusy?'Processing…':'Approve Booking'}
    </button>
    <button type="button" className="secondary" disabled={isBusy} onClick={handleDecline}>
     {isBusy?'Processing…':'Decline'}
    </button>
   </div>

   <div className="cl-approval-footer">
    <button type="button" className="text-btn" disabled={isBusy} onClick={()=>onOpenRequest(item.request,chosenOffer?.id)}>View full request details</button>
    <button type="button" className="text-btn" disabled={isBusy} onClick={()=>onDismiss(item.key)}>Review later</button>
   </div>
  </section>
 </div>;
}

export function ActionRequiredSection({
  items=[],
  listings=[],
  submittingKey='',
  error='',
  onApprove,
  onDecline,
  onOpenRequest
}){
 if(!items.length)return null;
 return <section className="cl-action-required" aria-label="Action Required">
  <div className="cl-section-head">
   <div className="cl-action-required-title">
    <span className="cl-action-required-pill"><AlertCircle size={15} aria-hidden="true"/> Action Required · {items.length}</span>
    <h2>{items.some(i=>i.audience==='customer')?'Bookings awaiting your approval':'Responses needed'}</h2>
   </div>
  </div>
  {error&&<p className="error" role="alert">{error}</p>}
  <ul className="cl-action-required-list">
   {items.map(item=>{
    const isBusy=submittingKey===item.key;
    const isOrder=item.kind==='food-order';
    const isReschedule=item.kind==='reschedule';
    const chosenListing=item.offer?listings.find(l=>l.id===item.offer.listing)||item.listing:item.listing;
    const counterparty=chosenListing?.title||item.providerName;
    return <li key={item.key} className="cl-action-required-item">
     <div className="cl-action-required-info">
      <div className="cl-action-required-head">
       <span className="status is-pending">{isReschedule?'Reschedule proposed':isOrder?'Order awaiting reply':'Awaiting your approval'}</span>
       {item.price!=null&&<strong>{naira(item.price)}</strong>}
      </div>
      <h3>{item.title}</h3>
      <p className="muted">
       {counterparty} · {item.time}{item.mode?' · '+item.mode:''}
      </p>
      {item.acceptedBudget&&<p className="cl-action-required-note">Provider accepted your budget. Confirm or decline to update status.</p>}
     </div>
     <div className="cl-action-required-buttons">
      <button type="button" className="dark" disabled={isBusy} onClick={()=>onApprove(item,item.offer)}>
       {isBusy?'Saving…':isOrder?'Accept order':'Approve Booking'}
      </button>
      <button type="button" className="secondary" disabled={isBusy} onClick={()=>onDecline(item,item.offer)}>
       {isBusy?'Saving…':isOrder?'Decline order':'Decline'}
      </button>
      <button type="button" className="text-btn" disabled={isBusy} onClick={()=>onOpenRequest(item.request,item.offer?.id)}>
       View details
      </button>
     </div>
    </li>;
   })}
  </ul>
 </section>;
}
