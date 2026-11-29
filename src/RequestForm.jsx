import React,{useState} from 'react';
import {ArrowRight,MapPin} from 'lucide-react';
import {defaultCategories} from '../shared/category-defaults.js';
import {servicePresets,propertyTypes} from '../shared/listing-options.js';
import {appointmentTypes,serviceName} from '../shared/marketplace.js';
import {allowsServiceLocation} from '../shared/service-location.js';
import {cleaningPropertyTypes,cleaningAreas} from '../shared/booking-options.js';
import {Choices} from './ListingForm.jsx';
import {CookingRequest,DeliveryRequest} from './Commerce.jsx';
import TransportRequest from './Transport.jsx';
import ServiceLocation from './ServiceLocation.jsx';
import AppointmentPicker from './AppointmentPicker.jsx';
import {money} from '../server/seed.js';

export default function RequestForm({
  categoryRecords=defaultCategories,
  accountRole,
  target,
  initialCategory,
  busy,
  onSend,
  listings=[]
}){
  const [category,setCategory]=useState(
    target?.category ||
    categoryRecords.find(c=>c.visible!==false&&c.value===initialCategory)?.value ||
    categoryRecords.find(c=>c.visible!==false&&(accountRole==='customer'||c.value==='Housing'))?.value ||
    ''
  );
  const [type,setType]=useState(target?serviceName(target):'');
  const [rooms,setRooms]=useState(target?.propertyType?[target.propertyType]:[]);
  const [space,setSpace]=useState('');
  const [areas,setAreas]=useState([]);
  const [showBudget,setShowBudget]=useState(false);

  const types=[...new Set([
    ...Object.keys(servicePresets[category] || {}),
    ...listings.filter(l=>(l.category===category||l.categoryId===categoryRecords.find(c=>c.value===category)?.id)&&l.available).map(serviceName).filter(Boolean)
  ])];
  const modes=target?.modes?.length?target.modes:(category==='Housing'?['Viewing']:appointmentTypes);
  const [visit,setVisit]=useState(target?.modes?.length===1?target.modes[0]:(target?.modes?.[0] || ''));
  const [serviceLocation,setServiceLocation]=useState(null);
  const mode=category==='Housing'?'Viewing':visit;

  if(category==='Food & Cooking'){
    return <>
      {!target&&<button type="button" className="text-btn" onClick={()=>setCategory('Nails')}>← Choose another category</button>}
      <CookingRequest target={target} busy={busy} onSend={onSend}/>
    </>;
  }
  if(category==='Delivery'){
    return <>
      {!target&&<button type="button" className="text-btn" onClick={()=>setCategory('Nails')}>← Choose another category</button>}
      <DeliveryRequest target={target} busy={busy} onSend={onSend}/>
    </>;
  }
  if(category==='Transport'){
    return <TransportRequest target={target} busy={busy} onSend={onSend} onBack={target?undefined:()=>setCategory('Nails')}/>;
  }

  return <>
    <h2>{target?'Request '+target.title:category==='Housing'?'Post a housing request':'Request a service'}</h2>
    <p className="muted">
      {target?'Share your timing and details directly with this provider.':'Only relevant details are shown for the service you selected.'}
    </p>

    {target&&<div className="terms">
      <strong>{target.title}</strong>
      <span className="muted">{target.categoryName||target.category} · <MapPin size={12}/> {target.area} · {target.pricingMode==='quote'?'Quote on request':'From ₦'+money(target.price+(target.fees||0))}</span>
    </div>}

    <form onSubmit={e=>{
      e.preventDefault();
      const fields=Object.fromEntries(new FormData(e.currentTarget));
      onSend({
        ...fields,
        category,
        serviceType:category==='Housing'?'':type,
        target:target?.id,
        propertyTypes:category==='Housing'?rooms:[],
        serviceLocation:allowsServiceLocation(category,mode)?serviceLocation:null,
        cleaning:category==='Cleaning'?{propertyType:space,areas,workAreas:fields.workAreas}:undefined
      });
    }}>
      {!target&&<label>Category
        <select aria-label="Category" value={category} onChange={e=>{
          setCategory(e.target.value);
          setType('');
          setVisit('');
          setServiceLocation(null);
          setRooms([]);
          setSpace('');
          setAreas([]);
        }}>
          {categoryRecords.filter(c=>c.visible!==false&&(accountRole==='customer'||c.value==='Housing')).map(c=><option key={c.id} value={c.value}>{c.name}</option>)}
        </select>
      </label>}

      {!target&&category!=='Housing'&&types.length>0&&<label>Specific service (optional)
        <select aria-label="Requested service type" value={type} onChange={e=>setType(e.target.value)}>
          <option value="">Any {category.toLowerCase()} service</option>
          {types.map(t=><option key={t}>{t}</option>)}
        </select>
      </label>}

      {category==='Housing'&&!target&&<>
        <Choices legend="Room types you would consider" options={propertyTypes.filter(t=>t!=='Self contained room'&&t!=='Flat')} value={rooms} onChange={setRooms} multiple/>
        {rooms.includes('Bedsitter / Self contain')&&<p className="muted">One main room for sleeping and living. Confirm facilities in each listing.</p>}
      </>}

      {category==='Cleaning'&&<>
        <Choices legend="Property type" options={target?.cleaningPropertyTypes?.length?target.cleaningPropertyTypes:cleaningPropertyTypes} value={space} onChange={t=>{setSpace(t);setAreas([]);}}/>
        {space&&<Choices legend="Areas to clean" options={cleaningAreas.filter(area=>!['Office','Shop'].includes(space)||!['Bedroom','Kitchenette','Living area','Oven'].includes(area))} value={areas} onChange={setAreas} multiple/>}
        {space&&<label>{['Office','Shop'].includes(space)?'Number of work areas (optional)':'Number of rooms or areas (optional)'}<input name="workAreas" type="number" min="1" max="500"/></label>}
      </>}

      <label>{category==='Housing'?'What kind of room do you need?':'What do you need?'}
        <textarea name="details" maxLength={1000} placeholder={category==='Housing'?'Area, preferred rent range and must-haves':'Describe exactly what you need'} required/>
      </label>

      {category!=='Housing'&&(modes.length===1?
        <input type="hidden" name="mode" value={modes[0]}/>:
        <label>Appointment type
          <select aria-label="Appointment type" name="mode" value={mode} onChange={e=>setVisit(e.target.value)}>
            {!target&&<option value="">Any visit type</option>}
            {modes.map(m=><option key={m}>{m}</option>)}
          </select>
        </label>)}

      {allowsServiceLocation(category,mode)&&<ServiceLocation value={serviceLocation} onChange={setServiceLocation}/>}

      <AppointmentPicker/>

      {!showBudget&&target?.pricingMode!=='quote'?
        <button type="button" className="text-btn" onClick={()=>setShowBudget(true)}>+ Add a proposed budget (optional)</button>:
        <label>Budget in naira (optional)<input name="budget" type="number" min="0" placeholder="e.g. 5000"/></label>}

      <button className="dark" disabled={busy}>{busy?'Sending…':'Send request'} <ArrowRight size={16}/></button>
    </form>
  </>;
}
