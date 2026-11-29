import React from 'react';
import {Plus,ArrowUpRight} from 'lucide-react';

export default function MarketplaceHero({onRequest,onOffer}){
  return <section className="explore-banner">
    <div>
      <div className="hero-campus"><span aria-hidden="true">●</span> DELSU ABRAKA</div>
      <h1><span className="hero-line">Campus life,</span><em>sorted.</em></h1>
      <p>Discover trusted local services around campus — food, laundry, beauty, repairs and more.</p>
      <div className="hero-actions">
        <button className="dark" onClick={onRequest}><Plus size={17}/> Request a service</button>
        <button className="light" onClick={onOffer}>Offer a service <ArrowUpRight size={16}/></button>
      </div>
    </div>
    <div className="explore-banner-media">
      <img src="/images/hero.webp" alt="University students around campus" loading="eager"/>
    </div>
  </section>;
}
