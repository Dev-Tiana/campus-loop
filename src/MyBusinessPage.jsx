import React from 'react';
import {ArrowRight,Plus,Store,Sparkles} from 'lucide-react';
import GoogleSignIn from './GoogleSignIn.jsx';

export default function MyBusinessPage({
  user,
  ownBusinesses=[],
  ownServices=[],
  busy,
  onCreateBusiness,
  onAddService,
  onViewBusiness,
  onEditListing,
  onToggleAvailability,
  onSetupRole,
  onSwitchToProvider,
  onLinkGoogle,
  onError
}){
  const isProvider=user?.accountRole==='provider';
  const unassigned=ownServices.filter(l=>!l.businessId||!ownBusinesses.some(b=>b.id===l.businessId));

  function renderListingRow(l){
    return <article className="request-card manage" key={l.id}>
      <div>
        <span className="eyebrow">{l.categoryName||l.category}</span>
        <h3>{l.title}</h3>
        <p className="muted">{l.available?'Available for requests':'Paused'}</p>
      </div>
      <div className="row-actions">
        <button className="secondary" disabled={busy} onClick={()=>onEditListing(l)}>Edit</button>
        <button className="secondary" disabled={busy} onClick={()=>onToggleAvailability(l)}>
          {l.available?'Pause listing':'Make available'}
        </button>
      </div>
    </article>;
  }

  return <section className="workspace">
    <div className="section-head">
      <div>
        <h1>{isProvider?'My Business':'Offer Services on Campus Loop'}</h1>
        <p>{isProvider?'Organize your business pages, service listings, and availability.':'Reach students around DELSU Abraka with a separate Provider account.'}</p>
      </div>
      {isProvider&&<button className="dark" onClick={onCreateBusiness}><Plus size={18}/> Create a business</button>}
    </div>

    {isProvider?<>
      {ownBusinesses.map(b=>{
        const services=ownServices.filter(l=>l.businessId===b.id);
        return <section className="business-manager" key={b.id} aria-label={b.name}>
          <div className="section-head">
            <div>
              <h2>{b.name}</h2>
              <p>{services.length} {services.length===1?'listing':'listings'} · {(b.areas||[]).join(', ')}</p>
            </div>
            <div className="row-actions">
              <button className="dark" onClick={()=>onAddService(b,!services.length)}><Plus size={16}/> Add listing</button>
              <button className="secondary" onClick={()=>onViewBusiness(b.id)}>Manage business</button>
            </div>
          </div>
          {services.length?services.map(renderListingRow):<div className="empty">
            <Store size={24}/>
            <h3>No listings for this business yet</h3>
            <p>Add your first service to {b.name} so students can book you.</p>
            <button className="secondary" onClick={()=>onAddService(b,true)}>Add first service</button>
          </div>}
        </section>;
      })}

      {!ownBusinesses.length&&<div className="empty">
        <Store size={26}/>
        <h3>No businesses yet</h3>
        <p>Create your first business page, then list each service you offer.</p>
        <button className="dark" onClick={onCreateBusiness}><Plus size={16}/> Create a business</button>
      </div>}

      {unassigned.length>0&&<section className="business-manager" aria-label="Unassigned listings">
        <div className="section-head">
          <div>
            <h2>Listings not assigned to a business</h2>
            <p>These existing listings stay live until you link them to one of your businesses.</p>
          </div>
        </div>
        {unassigned.map(renderListingRow)}
        <p className="muted">Open any business page and tap <strong>Link an existing listing</strong> to organize these services.</p>
      </section>}
    </>:<div className="cl-provider-upsell">
      <span className="eyebrow"><Sparkles size={14}/> Provider workspace</span>
      <h2>{user?.accountRole?'Use a Provider account to offer services':'Choose your account role first'}</h2>
      <p className="muted">
        Campus Loop keeps customer requests and provider businesses on separate accounts so your personal orders and business bookings never mix.
      </p>
      <ul>
        <li>Create a business page and showcase photos or videos of your work.</li>
        <li>Publish individual services with clear prices or quote requests.</li>
        <li>Receive matching student requests and manage appointments in one place.</li>
      </ul>
      <div className="row-actions">
        {user?.accountRole?
          <button className="dark" onClick={onSwitchToProvider}>Set up or switch to a Provider account <ArrowRight size={16}/></button>:
          <button className="dark" onClick={onSetupRole}>Set up Provider role <ArrowRight size={16}/></button>}
      </div>
    </div>}

    {user&&!user.googleConnected&&<div className="google-signin">
      <GoogleSignIn link onError={onError} onCredential={onLinkGoogle}/>
    </div>}
  </section>;
}
