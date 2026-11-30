import React,{useState} from 'react';
import {
  ArrowRight,
  Bookmark,
  CalendarCheck,
  Inbox,
  ListChecks,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Store,
  MapPin
} from 'lucide-react';
import {activityTime,requestStatus} from './RequestTracking.jsx';
import './account-dashboard.css';
import {Avatar} from './ProfilePhoto.jsx';
import {AccountWalkthrough} from './Walkthrough.jsx';
import {Announcements} from './CommunityContent.jsx';
import {coverPhotoUrl} from './cover-photo.js';
import {money} from '../server/seed.js';
import {ListingRating} from './listing-ratings.jsx';
import {ActionRequiredSection} from './BookingApprovalPrompt.jsx';
import {pendingActionItems} from './booking-approvals.js';

export default function AccountDashboard({
  user,
  campus,
  requests=[],
  listings=[],
  allListings=[],
  businesses=[],
  categories=[],
  announcements=[],
  unfinishedBusiness,
  savedCount=0,
  ratings={},
  onRequest,
  onCreate,
  onManage,
  onRequests,
  onBrowse,
  onSearch,
  onCategory,
  onOpenListing,
  onSaved,
  onSetup,
  onOpen,
  onEditProfile,
  onAppointments,
  onHelp,
  onMessages,
  actionRequired,
  submittingActionKey='',
  actionError='',
  onApproveAction,
  onDeclineAction,
  onOpenLumi
}){

  const [searchQuery,setSearchQuery]=useState('');
  const provider=user.accountRole==='provider';
  const ready=!!user.accountRole;
  const firstName=user.name?.trim().split(/\s+/)[0]||'there';
  const recent=requests
    .filter(r=>!r.archivedAt&&r.category!=='Housing'&&(provider?r.owner!==user.id:r.owner===user.id))
    .sort((a,b)=>(b.updatedAt||b.created||0)-(a.updatedAt||a.created||0));
  const active=recent.filter(r=>provider?r.isNew||r.status==='Pending seller':r.status==='Open'||r.status==='Pending seller');
  const live=listings.filter(l=>l.available&&l.category!=='Housing');
  const completed=recent.filter(r=>r.status==='Completed');
  const featured=(allListings.length?allListings:[]).filter(l=>l.available&&l.category!=='Housing').slice(0,4);
  const quickCategories=(categories||[]).filter(c=>c!=='Housing').slice(0,7);
  const pendingItems=actionRequired ?? pendingActionItems(requests,user,allListings.length?allListings:listings);
  const openLumi=()=>{if(onOpenLumi)onOpenLumi();else document.querySelector('.lumi-launcher')?.click();};

  if(!provider){
    return <div className="cl-dashboard">
      <div className="cl-dashboard-main">
        <section className="cl-welcome" aria-label="Welcome to Campus Loop">
          <span className="cl-welcome-kicker">{campus||'DELSU Abraka'} · Student home</span>
          <h1>Hi, {firstName}.</h1>
          <p>Find trusted campus services, compare offers, and manage your requests in one place.</p>
          <form className="cl-home-search" onSubmit={e=>{e.preventDefault();if(onSearch)onSearch(searchQuery);else onBrowse?.();}}>
            <label className="cl-home-search-input">
              <Search size={18} aria-hidden="true"/>
              <input
                aria-label="Search campus services"
                value={searchQuery}
                onChange={e=>setSearchQuery(e.target.value)}
                placeholder="Search braids, food, cleaning, repairs..."
              />
            </label>
            <button type="submit">Find</button>
          </form>
        </section>

        {!ready&&<button className="cl-setup" onClick={onSetup}>
          <span>Choose your account role to request or offer services</span>
          <ArrowRight size={17}/>
        </button>}

        <ActionRequiredSection
          items={pendingItems}
          listings={allListings.length?allListings:listings}
          submittingKey={submittingActionKey}
          error={actionError}
          onApprove={onApproveAction}
          onDecline={onDeclineAction}
          onOpenRequest={(r,focusOffer)=>onOpen?.(r,focusOffer)}
        />

        {quickCategories.length>0&&<section aria-label="Browse categories">
          <div className="cl-section-head">
            <h2>Browse categories</h2>
            <button onClick={onBrowse}>Explore all <ArrowRight size={15}/></button>
          </div>
          <div className="cl-quick-cats">
            {quickCategories.map(cat=><button key={cat} type="button" className="cl-quick-cat" onClick={()=>onCategory?onCategory(cat):onBrowse?.()}>
              <Sparkles size={14} aria-hidden="true"/>{cat}
            </button>)}
          </div>
        </section>}

        {announcements.length>0&&<Announcements items={announcements}/>}

        <section className="cl-action-grid" aria-label="Quick actions">
          <button onClick={onRequest} className="cl-action">
            <span className="cl-create-icon"><Plus size={20}/></span>
            <span>Request a service</span>
          </button>
          <button onClick={onBrowse} className="cl-action">
            <span className="cl-action-icon"><Search size={20}/></span>
            <span>Explore services</span>
          </button>
          <button onClick={onAppointments} className="cl-action">
            <span className="cl-action-icon"><CalendarCheck size={20}/></span>
            <span>Appointments</span>
          </button>
          <button onClick={onSaved} className="cl-action">
            <span className="cl-action-icon"><Bookmark size={20}/></span>
            <span>Saved ({savedCount})</span>
          </button>
        </section>

        {featured.length>0&&<section className="cl-featured" aria-label="Featured campus services">
          <div className="cl-section-head">
            <h2>Available near campus</h2>
            <button onClick={onBrowse}>See all <ArrowRight size={15}/></button>
          </div>
          <div className="cards">
            {featured.map(l=><article className="listing" key={l.id}>
              <button className="listing-card-link" onClick={()=>onOpenListing?.(l)}>
                <div className={'listing-photo '+(l.flyerPhotoId?'is-flyer ':'')+(!coverPhotoUrl(l)?'no-photo':'')}>
                  {coverPhotoUrl(l)?<img src={coverPhotoUrl(l)} loading="lazy" decoding="async" alt=""/>:<Store size={36}/>}
                  <span className="pill">{l.categoryName||l.category}</span>
                </div>
                <div className="listing-info">
                  <div className="meta"><MapPin size={12}/>{l.area}</div>
                  <h3>{l.title}</h3>
                  <ListingRating listing={l} summary={ratings?.[l.id]}/>
                  <div className="card-foot">
                    <span>From</span>
                    <strong>{l.pricingMode==='quote'?'Request a quote':'₦'+money(l.price+(l.fees||0))}</strong>
                  </div>
                </div>
              </button>
            </article>)}
          </div>
        </section>}

        <section className="cl-recent" aria-label="Recent service requests">
          <div className="cl-section-head">
            <h2>Recent requests</h2>
            <button onClick={onRequests}>View all <ArrowRight size={15}/></button>
          </div>
          {recent.length?<ul>{recent.slice(0,4).map(r=><li key={r.id}>
            <button onClick={()=>onOpen(r)}>
              <span className="cl-request-person">
                <Avatar name={r.customerName||r.requesterName||r.ownerName||r.name||'Student'} src={r.customerAvatarUrl||r.requesterAvatarUrl||r.ownerAvatarUrl||r.avatarUrl}/>
                <span>
                  <strong>{r.serviceType||r.categoryName||r.category}</strong>
                  <small>{activityTime(r.updatedAt||r.created)}</small>
                </span>
              </span>
              <span className="cl-request-status">{requestStatus(r,true)}</span>
              <ArrowRight size={15}/>
            </button>
          </li>)}</ul>:<div className="cl-empty">
            <Inbox size={24}/>
            <div>
              <strong>No requests yet</strong>
              <p>Send a request to receive quotes from available providers.</p>
            </div>
          </div>}
        </section>

        <section className="cl-lumi cl-lumi-mobile" aria-label="Lumi assistant">
          <div className="cl-lumi-top">
            <span className="cl-lumi-symbol"><img src="/images/lumi-assistant.svg" alt="Lumi robot assistant"/></span>
            <div>
              <h2>Meet Lumi <Sparkles size={15}/></h2>
              <p>Get quick help finding services, sending requests, and approving bookings.</p>
            </div>
          </div>
          <button type="button" onClick={openLumi}>Chat with Lumi <ArrowRight size={16}/></button>
        </section>

        {user.id&&<AccountWalkthrough role="customer" accountId={user.id}/>}
      </div>

      <aside className="cl-dashboard-aside">
        <section className="cl-lumi">
          <div className="cl-lumi-top">
            <span className="cl-lumi-symbol"><img src="/images/lumi-assistant.svg" alt="Lumi robot assistant"/></span>
            <div><h2>Meet Lumi</h2><p>Ask how to find providers, approve bookings, or track requests.</p></div>
          </div>
          <button type="button" onClick={openLumi}>Chat with Lumi <ArrowRight size={16}/></button>
        </section>
        <section className="cl-aside-tip">
          <h2>Need something done?</h2>
          <p>Post one request and compare replies from providers around {campus||'DELSU Abraka'}.</p>
          <button onClick={onRequest}>Request a service <ArrowRight size={15}/></button>
        </section>
        <section className="cl-aside-tip">
          <h2>Need help?</h2>
          <p>Read common answers or message Campus Loop support directly.</p>
          <button onClick={onHelp}>Open help centre <ArrowRight size={15}/></button>
        </section>
      </aside>
    </div>;
  }

  const stats=[
    ['My Business',businesses.length,Store,onManage],
    ['Active listings',live.length,ListChecks,onManage],
    ['New Requests',active.length,Inbox,onRequests],
    ['Completed Orders',completed.length,CalendarCheck,onRequests]
  ];
  const actions=[
    ['Add a service',Plus,onCreate],
    ['Manage business',Store,onManage],
    ['Messages & quotes',MessageCircle,onMessages],
    ['Appointments',CalendarCheck,onAppointments]
  ];

  return <div className="cl-dashboard">
    <div className="cl-dashboard-main">
      <section className="cl-welcome" aria-label="Welcome to Campus Loop">
        <span className="cl-welcome-kicker">{campus||'DELSU Abraka'} · Business dashboard</span>
        <h1>Hi, {firstName}.</h1>
        <p>Manage your business page, track incoming student requests, and stay on top of bookings.</p>
      </section>

      {unfinishedBusiness&&<section className="cl-unfinished-banner" aria-label="Finish business setup">
        <div>
          <strong>Your business page is ready</strong>
          <p>Add your first service to {unfinishedBusiness.name} so students can discover and request you.</p>
        </div>
        <button className="dark" onClick={onCreate}><Plus size={16}/> Add your first service</button>
      </section>}

      <ActionRequiredSection
        items={pendingItems}
        listings={allListings.length?allListings:listings}
        submittingKey={submittingActionKey}
        error={actionError}
        onApprove={onApproveAction}
        onDecline={onDeclineAction}
        onOpenRequest={(r,focusOffer)=>onOpen?.(r,focusOffer)}
      />

      {announcements.length>0&&<Announcements items={announcements}/>}

      <section className="cl-overview" aria-label="Dashboard overview">
        <h2>Business Overview</h2>
        <div className="cl-metrics">
          {stats.map(([label,value,Icon,action])=><button key={label} onClick={action} className="cl-metric">
            <Icon size={22}/>
            <strong>{value}</strong>
            <span>{label}</span>
          </button>)}
        </div>
      </section>

      <section className="cl-actions" aria-label="Quick actions">
        <h2>Quick Actions</h2>
        <div className="cl-action-grid">
          {actions.map(([label,Icon,action],idx)=><button key={label} onClick={action} className="cl-action">
            <span className={idx===0?'cl-create-icon':'cl-action-icon'}><Icon size={22}/></span>
            <span>{label}</span>
          </button>)}
        </div>
      </section>

      <section className="cl-lumi cl-lumi-mobile" aria-label="Lumi assistant">
        <div className="cl-lumi-top">
          <span className="cl-lumi-symbol"><img src="/images/lumi-assistant.svg" alt="Lumi robot assistant"/></span>
          <div>
            <h2>Meet Lumi <Sparkles size={15}/></h2>
            <p>Your setup helper for pricing, listings, and business tips.</p>
          </div>
        </div>
        <button onClick={()=>document.querySelector('.lumi-launcher')?.click()}>Chat with Lumi <ArrowRight size={16}/></button>
      </section>

      <section className="cl-recent" aria-label="Recent service requests">
        <div className="cl-section-head">
          <h2>Recent Service Requests</h2>
          <button onClick={onRequests}>View all <ArrowRight size={15}/></button>
        </div>
        {recent.length?<ul>{recent.slice(0,4).map(r=><li key={r.id}>
          <button onClick={()=>onOpen(r)}>
            <span className="cl-request-person">
              <Avatar name={r.customerName||r.requesterName||r.ownerName||r.name||'Student'} src={r.customerAvatarUrl||r.requesterAvatarUrl||r.ownerAvatarUrl||r.avatarUrl}/>
              <span>
                <strong>{r.serviceType||r.categoryName||r.category}</strong>
                <small>{r.customerName||r.requesterName||r.ownerName||'Campus Loop student'} · {activityTime(r.updatedAt||r.created)}</small>
              </span>
            </span>
            <span className="cl-request-status">{requestStatus(r,false)}</span>
            <ArrowRight size={15}/>
          </button>
        </li>)}</ul>:<div className="cl-empty">
          <Inbox size={24}/>
          <div>
            <strong>No requests yet</strong>
            <p>New service requests matching your listings will appear here.</p>
          </div>
        </div>}
      </section>

      {user.id&&<AccountWalkthrough role="provider" accountId={user.id}/>}
    </div>

    <aside className="cl-dashboard-aside">
      <section className="cl-lumi">
        <div className="cl-lumi-top">
          <span className="cl-lumi-symbol"><img src="/images/lumi-assistant.svg" alt="Lumi robot assistant"/></span>
          <div><h2>Meet Lumi</h2><p>Get help organizing services, prices, and photos.</p></div>
        </div>
        <button onClick={()=>document.querySelector('.lumi-launcher')?.click()}>Chat with Lumi <ArrowRight size={16}/></button>
      </section>
      <section className="cl-aside-tip">
        <h2>Campus Tip</h2>
        <p>List each service separately with clear inclusions so students can book you faster.</p>
        <button onClick={onManage}>Manage listings <ArrowRight size={15}/></button>
      </section>
      <section className="cl-aside-tip">
        <h2>Account &amp; Profile</h2>
        <p>Update your business logo or photo and manage support messages.</p>
        <button onClick={onEditProfile}>Edit profile photo <ArrowRight size={15}/></button>
      </section>
    </aside>
  </div>;
}
