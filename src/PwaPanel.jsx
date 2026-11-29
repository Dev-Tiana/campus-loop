import React,{useEffect,useState} from 'react';
import {X} from 'lucide-react';
import './install-app.css';

const installKey='campusloop-install-id';
const dismissKey='campusloop-install-dismissed';

const shared={
  prompt:null,
  installed:false,
  dismissed:false,
  initialized:false,
  listeners:new Set()
};

function isStandaloneMode(){
  if(typeof window==='undefined')return false;
  return (typeof matchMedia==='function'&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: minimal-ui)').matches))||navigator.standalone===true;
}

function readDismissed(){
  try{return typeof localStorage!=='undefined'&&localStorage.getItem(dismissKey)==='1';}catch{return false;}
}

function emitShared(){
  for(const fn of shared.listeners)fn({prompt:shared.prompt,installed:shared.installed,dismissed:shared.dismissed});
}

function initSharedListeners(){
  if(shared.initialized||typeof window==='undefined')return;
  shared.initialized=true;
  shared.installed=isStandaloneMode();
  shared.dismissed=readDismissed();

  const before=e=>{e.preventDefault();shared.prompt=e;emitShared();};
  const done=()=>{shared.prompt=null;shared.installed=true;installedId();emitShared();};
  const display=typeof matchMedia==='function'?matchMedia('(display-mode: standalone)'):null;
  const displayChanged=()=>{
    const active=isStandaloneMode();
    shared.installed=active;
    if(active)installedId();
    emitShared();
  };
  display?.addEventListener?.('change',displayChanged);
  addEventListener('beforeinstallprompt',before);
  addEventListener('appinstalled',done);
}

function dismissInstallBanner(){
  shared.dismissed=true;
  try{localStorage.setItem(dismissKey,'1');}catch{}
  emitShared();
}

function installedId(){
  try{
    let id=localStorage.getItem(installKey);
    if(!id){
      id=crypto.randomUUID();
      localStorage.setItem(installKey,id);
    }
    return id;
  }catch{return null;}
}

export function usePwaInstallStatus(){
  const [state,setState]=useState(()=>{
    initSharedListeners();
    return {prompt:shared.prompt,installed:isStandaloneMode()||shared.installed,dismissed:readDismissed()||shared.dismissed};
  });
  useEffect(()=>{
    initSharedListeners();
    setState({prompt:shared.prompt,installed:shared.installed,dismissed:shared.dismissed});
    shared.listeners.add(setState);
    return()=>{shared.listeners.delete(setState);};
  },[]);
  return state;
}

export default function PwaPanel({user,variant='banner'}){
  const [remoteVersion,setRemoteVersion]=useState(null),[currentVersion,setCurrentVersion]=useState(null);
  const [waiting,setWaiting]=useState(null),[instructions,setInstructions]=useState(false);
  const [online,setOnline]=useState(typeof navigator!=='undefined'?navigator.onLine:true);
  const {prompt,installed,dismissed}=usePwaInstallStatus();
  const [installId,setInstallId]=useState(()=>{
    if(installed)return installedId();
    try{return typeof localStorage!=='undefined'?localStorage.getItem(installKey):null;}catch{return null;}
  });

  useEffect(()=>{
    if(installed)setInstallId(installedId());
  },[installed]);

  const accountId=user?.id,role=user?.accountRole;
  useEffect(()=>{
    if(!installId||!accountId||!online||!['customer','provider'].includes(role))return;
    const receiptKey=installKey+':'+accountId+':'+role;
    const controller=new AbortController();
    async function record(){
      try{
        if(localStorage.getItem(receiptKey)===installId)return;
        const response=await fetch('/api/app-installs',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({installId}),signal:controller.signal
        });
        if(response.ok&&!controller.signal.aborted)localStorage.setItem(receiptKey,installId);
      }catch{}
    }
    record();
    const onVisible=()=>{if(document.visibilityState==='visible')record();};
    document.addEventListener('visibilitychange',onVisible);
    return()=>{controller.abort();document.removeEventListener('visibilitychange',onVisible);};
  },[installId,accountId,role,online]);

  const ios=typeof navigator!=='undefined'&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));

  useEffect(()=>{
    if(typeof window==='undefined')return;
    const connect=()=>setOnline(navigator.onLine);
    addEventListener('online',connect);addEventListener('offline',connect);
    let registration,disposed=false,reloading=false;const hadController=!!navigator.serviceWorker?.controller;

    const checkVersion=async()=>{if(!navigator.onLine||disposed)return;try{const response=await fetch('/app-version.json',{cache:'no-store'});if(!response.ok)return;const info=await response.json();if(!info.version)return;setRemoteVersion(info.version);const stored=sessionStorage.getItem('campusloop-loaded-version');if(!stored){sessionStorage.setItem('campusloop-loaded-version',info.version);setCurrentVersion(info.version);}else{setCurrentVersion(stored);}}catch{}};
    checkVersion();const versionTimer=setInterval(()=>{registration?.update().catch(()=>{});checkVersion();},5*60*1000);
    const control=()=>{if(hadController&&!reloading){reloading=true;location.reload();}};
    navigator.serviceWorker?.addEventListener('controllerchange',control);
    if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>{if(disposed)return;registration=r;if(r.waiting)setWaiting(r.waiting);r.addEventListener('updatefound',()=>{const worker=r.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)setWaiting(worker);});});}).catch(()=>{});
    const visible=()=>{if(document.visibilityState==='visible'){registration?.update().catch(()=>{});checkVersion();}};const onFocus=()=>{registration?.update().catch(()=>{});checkVersion();};document.addEventListener('visibilitychange',visible);addEventListener('focus',onFocus);
    return()=>{disposed=true;clearInterval(versionTimer);document.removeEventListener('visibilitychange',visible);removeEventListener('focus',onFocus);removeEventListener('online',connect);removeEventListener('offline',connect);navigator.serviceWorker?.removeEventListener('controllerchange',control);};
  },[]);

  async function triggerInstall(){
    if(prompt){
      try{
        await prompt.prompt();
        const choice=await prompt.userChoice;
        if(choice.outcome!=='accepted')setInstructions(true);
      }catch{
        setInstructions(true);
      }finally{
        shared.prompt=null;
        emitShared();
      }
    }else{
      setInstructions(!instructions);
    }
  }

  const showInstall=!installed&&(variant==='account'||!dismissed);
  const helpId=variant==='account'?'campus-account-install-help':'campus-install-help';

  return <div className="pwa-panel">
    {(waiting||(remoteVersion&&currentVersion&&remoteVersion!==currentVersion))&&<div className="campus-update-notice" role="status">
      <strong>Campus Loop has a new version</strong>
      <span>Update to get the latest features. Your account and saved information stay on the server.</span>
      <button type="button" onClick={()=>{if(remoteVersion)sessionStorage.setItem('campusloop-loaded-version',remoteVersion);if(waiting)waiting.postMessage({type:'SKIP_WAITING'});else location.reload();}}>Update Campus Loop</button>
    </div>}

    {!online&&<p className="notice" role="status">You are offline. Browsing the app shell is available; sign-in, live listings, uploads, requests and chats need internet.</p>}

    {showInstall&&<section className={variant==='account'?'install-callout install-account-card':'install-callout'} aria-label="Install Campus Loop">
      <img src="/icons/loop-v4-192.png" width="52" height="52" alt=""/>
      <div className="install-callout-copy">
        <strong>{variant==='account'?'Install Campus Loop app':'Take Campus Loop with you'}</strong>
        <span>Install the app for quick access from your home screen.</span>
      </div>
      <div className="install-callout-actions">
        <button type="button" className="install-app-button" aria-expanded={instructions} aria-controls={helpId} onClick={triggerInstall}>
          {prompt?'Install Campus Loop':variant==='account'?'Install / View steps':'Install Campus Loop'}
        </button>
        {variant==='banner'&&<button type="button" className="install-dismiss" aria-label="Dismiss install prompt" title="Dismiss" onClick={()=>{setInstructions(false);dismissInstallBanner();}}>
          <X size={18} aria-hidden="true"/>
        </button>}
      </div>
    </section>}

    {showInstall&&instructions&&<section id={helpId} className="install-help" aria-label="Installation instructions">
      {ios?<><strong>Install on iPhone or iPad</strong><ol><li>Open <a href="https://www.campusloopnaija.name.ng/">campusloopnaija.name.ng</a> in Safari.</li><li>Tap Share, then Add to Home Screen.</li><li>If shown, leave Open as Web App switched on, then tap Add.</li></ol></>:<><strong>Install on Android</strong><ol><li>Open <a href="https://www.campusloopnaija.name.ng/">campusloopnaija.name.ng</a> directly in Chrome, outside WhatsApp, Instagram or another app.</li><li>Tap Chrome’s three dot menu, then Install app. Some versions show Add to Home screen, then Install.</li><li>Open Campus Loop using its icon on your home screen.</li></ol><p>On a computer, use the install icon in Chrome or Edge’s address bar.</p></>}
      <p>If your current icon opens a tab with an address bar, it may be a shortcut. Install the app from your browser’s menu. If it only offers a shortcut, use the website for now and check that Chrome is up to date.</p>
      <p>Already installed? Close this browser tab and open the Campus Loop icon. Signed in users return to their account. Signed out users see the welcome page and can sign in.</p>
    </section>}
  </div>;
}
