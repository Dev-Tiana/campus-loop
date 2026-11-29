import React from 'react';
import {
  Sparkles,
  Scissors,
  Eye,
  Shirt,
  WashingMachine,
  SprayCan,
  BookOpen,
  House,
  Hand,
  CarFront,
  Wrench,
  Droplets,
  Armchair,
  PaintRoller,
  Camera,
  Utensils,
  Package
} from 'lucide-react';

const icons={
  Nails:Sparkles,
  Hair:Scissors,
  Lashes:Eye,
  Tailoring:Shirt,
  Laundry:WashingMachine,
  Cleaning:SprayCan,
  Tutoring:BookOpen,
  Housing:House,
  Massage:Hand,
  Transport:CarFront,
  'Electronics repair':Wrench,
  Plumbing:Droplets,
  'Interior design':Armchair,
  Painting:PaintRoller,
  Barbering:Scissors,
  Photography:Camera,
  'Food & Cooking':Utensils,
  Delivery:Package
};

export default function CompactCategories({categories,category,onChoose,records=[]}){
  return <section className="categories">
    <div className="section-head">
      <div>
        <h2>Browse categories</h2>
        <p>Tap any category to filter services around campus.</p>
      </div>
      {category&&<button type="button" className="text-btn" onClick={()=>onChoose('')}>Show all</button>}
    </div>
    <div className="category-grid">
      {categories.map(c=>{
        const Icon=icons[c]||Sparkles;
        const active=category===c;
        return <button
          key={c}
          type="button"
          aria-label={c}
          aria-pressed={active}
          className={active?'active':''}
          onClick={()=>onChoose(active?'':c)}
        >
          <span><Icon size={20}/></span>
          {records.find(r=>r.value===c)?.name || c}
        </button>;
      })}
    </div>
  </section>;
}
