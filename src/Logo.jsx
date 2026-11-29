import React from 'react';
export default function Logo({iconOnly=false}){
 return <span className="loop-logo campus-brand-logo">
  <img className="campus-cap" src="/brand/loop.svg" alt={iconOnly?'Campus Loop':''} width="34" height="34"/>
  {!iconOnly&&<span className="loop-wordmark"><span>Campus</span><span>Loop</span></span>}
 </span>;
}
