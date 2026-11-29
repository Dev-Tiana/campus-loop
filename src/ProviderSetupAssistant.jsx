import {reviewServiceListing,answerProviderQuestion} from './provider-assistant.js';
import React,{useEffect,useState} from 'react';
import {Sparkles,X} from 'lucide-react';

const parts=s=>String(s||'').split(/[,;\n]+|\s+and\s+/i).map(x=>x.trim()).filter(Boolean);
export default function ProviderSetupAssistant({user,businesses=[],listings=[],onCreateBusiness,onAddService,onManage}){
 const [open,setOpen]=useState(false),[step,setStep]=useState(0),[businessId,setBusinessId]=useState('');
 const [question,setQuestion]=useState('');
 const [reply,setReply]=useState('');
 const [asking,setAsking]=useState(false);
 const [aiStatus,setAiStatus]=useState('');
 async function ask(e){e.preventDefault();if(!question.trim()||asking)return;setAsking(true);setAiStatus('');try{const response=await fetch('/api/assistant',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:question.trim()+'\nCurrent provider business: '+(selected?.name||'none selected')+'. Existing service listings: '+linked.slice(0,8).map(l=>String(l.title||l.serviceType||'Untitled').slice(0,65)+' (₦'+String(l.price??'not set')+')').join('; ')+'. Give guidance using these actual listings without claiming you made changes.'}),signal:AbortSignal.timeout(25000)});const result=await response.json();if(!response.ok)throw new Error(result.error||'AI unavailable');setReply(result.answer);setAiStatus('Lumi replied');}catch(err){setReply(answerProviderQuestion(question));setAiStatus((err.name==='TimeoutError'?'The AI request took too long.':err.message||'AI unavailable')+' Showing basic guidance instead.');}finally{setAsking(false);}}

 useEffect(()=>{
  if(!user?.id||user.accountRole!=='provider')return;
  try{if(!localStorage.getItem('campus-loop-assistant-seen-'+user.id)){setOpen(true);setStep(0);}}catch{}
 },[user?.id,user?.accountRole]);
 if(!user||user.accountRole!=='provider')return null;
 const selected=businesses.find(b=>b.id===businessId)||businesses[0];
 const linked=listings.filter(l=>l.businessId===selected?.id);
 const combined=listings.map(l=>({listing:l,review:reviewServiceListing(l)})).filter(x=>x.review.needsReview);
 function close(){setOpen(false);try{localStorage.setItem('campus-loop-assistant-seen-'+user.id,'1');}catch{}}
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
