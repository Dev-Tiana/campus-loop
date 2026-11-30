import {ReportButton} from './CommunityContent.jsx';
import React,{useEffect,useRef} from 'react';
import {X,CalendarDays,Hotel,Users,Utensils,MapPin,ArrowRight,House,Inbox,CalendarCheck,Bookmark,Store,Plus,Bell,User,HelpCircle,Search,AlertCircle} from 'lucide-react';
const icons={events:CalendarDays,hotels:Hotel,groups:Users,restaurants:Utensils};
export const visibleGuideItems=items=>(items || []).filter(m=>m.visible!==false).slice().sort((a,b)=>(a.displayOrder || 0)-(b.displayOrder || 0));
export const guideHref=id=>'/app/guide/'+encodeURIComponent(id);
export function GuideLinks({items,activeId,onChoose}){return <nav className="guide-links" aria-label="Campus Guide">{visibleGuideItems(items).map(m=>{const Icon=icons[m.type] || MapPin;return <a key={m.id} href={guideHref(m.id)} aria-current={activeId===m.id?'page':undefined} className={activeId===m.id?'is-active':''} onClick={e=>{if(!onChoose||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();onChoose(m.id);}}><Icon size={20}/><span>{m.label}</span><ArrowRight size={15}/></a>;})}</nav>;}
export function GuideSidebar({items,activeId,onChoose}){return <aside className="guide-desktop-panel" aria-label="Campus Guide navigation"><span className="eyebrow">AROUND ABRAKA</span><h2>Campus Guide</h2><p>Places, events and communities near campus.</p><GuideLinks items={items} activeId={activeId} onChoose={onChoose}/>{!visibleGuideItems(items).length&&<p className="notice">Guide sections are being prepared.</p>}</aside>;}
export function GuideMenu({items,activeId,onChoose,onClose,user,page,incoming=0,unread=0,actionRequired=0,onActionRequired,onNavigate,onOffer,onHelp}){
 const panel=useRef(null);
 useEffect(()=>{
  const previous=document.activeElement,overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  panel.current?.querySelector('button')?.focus();
  const key=e=>{
   if(e.key==='Escape'){onClose();return;}
   if(e.key==='Tab'){
    const controls=[...panel.current.querySelectorAll('button,a[href]')],first=controls[0],last=controls[controls.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  document.addEventListener('keydown',key);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',key);if(previous?.getClientRects().length)previous.focus();};
 },[]);
 return <div className="guide-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><aside ref={panel} id="campus-guide-menu" className="guide-drawer" role="dialog" aria-modal="true" aria-label="Navigation menu">
  <div className="section-head"><h2>Campus Loop</h2><button className="icon-btn" aria-label="Close menu" onClick={onClose}><X size={21}/></button></div>
  {user?(
   <div className="cl-drawer-nav" style={{display:'flex',flexDirection:'column',gap:'4px'}}>
    <div className="cl-sidebar-group" style={{paddingTop:4}}>MENU</div>
    <button className={'cl-sidebar-btn'+(page==='Dashboard'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Dashboard');}}><House size={18}/><span>Home</span></button>
    <button className={'cl-sidebar-btn'+(page==='Explore'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Explore');}}><Search size={18}/><span>Explore</span></button>
    <button className={'cl-sidebar-btn'+(page==='Housing'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Housing');}}><MapPin size={18}/><span>Housing &amp; Roommates</span></button>
    <button className={'cl-sidebar-btn'+(page==='Requests'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Requests');}}><Inbox size={18}/><span>Requests</span>{incoming>0&&<span className="cl-sidebar-badge">{incoming}</span>}</button>
    <button className={'cl-sidebar-btn'+(page==='Appointments'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Appointments');}}><CalendarCheck size={18}/><span>Appointments</span></button>
    <button className={'cl-sidebar-btn'+(page==='Saved'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Saved');}}><Bookmark size={18}/><span>Saved</span></button>

    <div className="cl-sidebar-group">BUSINESS</div>
    <button className={'cl-sidebar-btn'+(['My listings','Business'].includes(page)?' is-active':'')} onClick={()=>{onClose();onNavigate?.('My listings');}}><Store size={18}/><span>My Business</span></button>
    {user.accountRole==='provider'&&<button className="cl-sidebar-btn" onClick={()=>{onClose();onOffer?.();}}><Plus size={18}/><span>Add a service</span></button>}

    <div className="cl-sidebar-group">CAMPUS GUIDE</div>
    <GuideLinks items={items} activeId={page==='Guide'?activeId:null} onChoose={id=>{onClose();onChoose(id);}}/>

    <div className="cl-sidebar-group">ACCOUNT</div>
    {actionRequired>0&&<button className="cl-sidebar-btn cl-sidebar-action-required" onClick={()=>{onClose();onActionRequired?.();}}><AlertCircle size={18}/><span>Action Required</span><span className="cl-sidebar-badge is-action-required">{actionRequired}</span></button>}
    <button className={'cl-sidebar-btn'+(page==='Notifications'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Notifications');}}><Bell size={18}/><span>Notifications</span>{unread>0&&<span className="cl-sidebar-badge">{unread}</span>}</button>
    <button className={'cl-sidebar-btn'+(page==='Account'?' is-active':'')} onClick={()=>{onClose();onNavigate?.('Account');}}><User size={18}/><span>Account</span></button>
    <button className="cl-sidebar-btn" onClick={()=>{onClose();onHelp?.();}}><HelpCircle size={18}/><span>Help &amp; Support</span></button>
   </div>
  ):(
   <>
    <p className="muted">Useful places, events and communities around Abraka.</p>
    <GuideLinks items={items} activeId={activeId} onChoose={id=>{onClose();onChoose(id);}}/>
    {!visibleGuideItems(items).length&&<p className="notice">Guide sections are being prepared.</p>}
   </>
  )}
 </aside></div>;
}
const date=value=>new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium'}).format(new Date(value));
const time=value=>new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',timeStyle:'short'}).format(new Date(value));
export default function CampusGuide({guide,id,listings,onListing}){
 const menu=guide.menuItems.find(m=>m.id===id),entries=guide.entries.filter(e=>e.menuId===id);
 if(!menu)return <section className="workspace"><h1>Campus Guide</h1><p>This section is not currently available.</p></section>;
 const empty={events:'No approved upcoming events yet.',hotels:'Approved hotels and guesthouses will appear here.',groups:'Approved WhatsApp groups will appear here.',restaurants:'Approved restaurants and food spots will appear here.'};
 return <section className="workspace guide-page"><span className="eyebrow">Campus Guide · DELSU Abraka</span><h1>{menu.label}</h1><p className="muted">Selected by Campus Loop. Business owners, organisers and group admins can contact the owner directly to request a feature.</p>{guide.ownerContactUrl&&<a className="secondary guide-contact" href={guide.ownerContactUrl} target="_blank" rel="noopener noreferrer">Contact Campus Loop</a>}
 <div className="guide-entries">{entries.map(e=><article className="guide-card" key={e.id}><h2>{e.name}</h2>{e.description&&<p>{e.description}</p>}{e.area&&<p><strong>Area:</strong> {e.area}</p>}{menu.type==='events'&&<><p><strong>Venue:</strong> {e.venue}</p><p><strong>Date:</strong> {date(e.startsAt)}</p><p><strong>Time:</strong> {time(e.startsAt)}–{time(e.endsAt)} (Nigeria)</p><p><strong>Organiser:</strong> {e.organiser}</p>{e.registrationUrl&&<a className="dark" href={e.registrationUrl} target="_blank" rel="noopener noreferrer">Register for event</a>}</>}{e.foodType&&<p><strong>Food:</strong> {e.foodType}</p>}{e.whoCanJoin&&<p><strong>Who can join:</strong> {e.whoCanJoin}</p>}<div className="row-actions">{e.directionsUrl&&<a className="dark" href={e.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions <MapPin size={16}/></a>}{e.inviteUrl&&<a className="dark" href={e.inviteUrl} target="_blank" rel="noopener noreferrer">Join on WhatsApp</a>}{e.foodListingId&&listings.some(l=>l.id===e.foodListingId&&l.food?.kind==='menu'&&l.available)&&<button className="secondary" onClick={()=>onListing(listings.find(l=>l.id===e.foodListingId))}>View food listing</button>}</div><ReportButton targetType="guide-entry" targetId={e.id} label="Report a problem"/></article>)}</div>
 {!entries.length&&<div className="empty"><h2>{empty[menu.type] || 'Approved entries will appear here.'}</h2><p>Entries are added after the owner approves them.</p></div>}
 </section>;
}
