import React from 'react';
import {
  ArrowRight,
  Bell,
  Bookmark,
  CalendarCheck,
  Camera,
  HelpCircle,
  House,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Store
} from 'lucide-react';
import {Avatar} from './ProfilePhoto.jsx';
import PwaPanel from './PwaPanel.jsx';
import GoogleSignIn from './GoogleSignIn.jsx';

export default function AccountPage({
  user,
  campusName,
  unread=0,
  savedCount=0,
  busy,
  onEditProfile,
  onSwitchAccount,
  onRoleSetup,
  onAppointments,
  onSaved,
  onNotifications,
  onHousing,
  onBusiness,
  onHelp,
  onLinkGoogle,
  onError,
  onSignOut
}){
  const isProvider=user?.accountRole==='provider';
  return <section className="cl-account-hub" aria-label="Your account">
    <div className="cl-account-hero">
      <div className="account-avatar-row">
        <Avatar name={user.name} src={user.avatarUrl} large/>
        <div>
          <span className="eyebrow">{campusName||'DELSU Abraka'}</span>
          <h1>{user.name}</h1>
          <span className="account-role-label">
            {user.accountRole?user.accountRole+' account':'Account role needs setup'}
          </span>
        </div>
      </div>
      <div className="row-actions">
        <button className="secondary" onClick={onEditProfile}><Camera size={16}/> Edit photo</button>
        <button className="dark" onClick={onSwitchAccount}><RefreshCw size={16}/> Switch account</button>
      </div>
    </div>

    {user.roleStatus==='inferred'&&<p className="notice">
      Role recognised from your existing service activity. Your stored account has not been migrated.
    </p>}

    {!user.accountRole&&<button className="cl-setup" onClick={onRoleSetup}>
      <span>Set up your Customer or Provider role</span>
      <ArrowRight size={17}/>
    </button>}

    <PwaPanel user={user} variant="account"/>

    <div className="cl-account-grid">
      <button className="cl-account-tile" onClick={onAppointments}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><CalendarCheck size={19}/></span>
          <span><strong>Appointments</strong><small>Confirmed dates &amp; reminder times</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>

      <button className="cl-account-tile" onClick={onSaved}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><Bookmark size={19}/></span>
          <span><strong>Saved listings</strong><small>{savedCount} {savedCount===1?'listing':'listings'} saved</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>

      <button className="cl-account-tile" onClick={onNotifications}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><Bell size={19}/></span>
          <span><strong>Notifications &amp; alerts</strong><small>{unread?unread+' unread alerts':'Manage phone alerts & inbox'}</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>

      <button className="cl-account-tile" onClick={onHousing}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><House size={19}/></span>
          <span><strong>Housing &amp; Roommates</strong><small>Browse rooms, list a spot or manage rooms</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>

      <button className="cl-account-tile" onClick={onBusiness}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><Store size={19}/></span>
          <span><strong>{isProvider?'My Business':'Offer a service'}</strong><small>{isProvider?'Manage businesses & services':'Switch or set up a Provider account'}</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>

      <button className="cl-account-tile" onClick={onHelp}>
        <span className="cl-account-tile-left">
          <span className="cl-account-tile-icon"><HelpCircle size={19}/></span>
          <span><strong>Help &amp; Support</strong><small>FAQs, contact support &amp; app review</small></span>
        </span>
        <ArrowRight size={16}/>
      </button>
    </div>

    {!user.googleConnected&&<section className="workspace">
      <div className="section-head">
        <div>
          <h2><ShieldCheck size={18}/> Connect Google Sign-In</h2>
          <p>Sign in faster next time by linking your Google account.</p>
        </div>
      </div>
      <GoogleSignIn link onError={onError} onCredential={onLinkGoogle}/>
    </section>}

    <div className="row-actions">
      <button className="secondary" disabled={busy} onClick={onSignOut}><LogOut size={16}/> Sign out</button>
    </div>
  </section>;
}
