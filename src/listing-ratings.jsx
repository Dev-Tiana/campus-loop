import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

const cache = new Map();
const listeners = new Set();

export function computeRatingSummary(reviews) {
  if (!reviews || !reviews.length) return { average: 0, count: 0 };
  const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
  return {
    average: Math.round((sum / reviews.length) * 10) / 10,
    count: reviews.length
  };
}

export function invalidateListingRating(listingId) {
  if (listingId) {
    cache.delete(listingId);
    for (const fn of listeners) fn();
  }
}

export function useListingRatings(listings = [], enabled = true) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const trigger = () => setTick(t => t + 1);
    listeners.add(trigger);
    return () => {
      listeners.delete(trigger);
    };
  }, []);

  const [ratings, setRatings] = useState({});

  useEffect(() => {
    if (!enabled || !listings.length) return;
    let active = true;

    async function load() {
      const targets = listings.filter(l => l && l.id && !l.demo && l.category !== 'Housing' && !cache.has(l.id));
      if (!targets.length) {
        const next = {};
        for (const l of listings) {
          if (l && l.id) next[l.id] = cache.get(l.id) || { average: 0, count: 0, loaded: cache.has(l.id) };
        }
        if (active) setRatings(next);
        return;
      }

      for (let i = 0; i < targets.length; i += 4) {
        if (!active) break;
        const chunk = targets.slice(i, i + 4);
        await Promise.all(chunk.map(async l => {
          try {
            const res = await fetch('/api/listings/' + l.id + '/reviews');
            if (res.ok) {
              const data = await res.json();
              const summary = computeRatingSummary(data.reviews);
              cache.set(l.id, { ...summary, loaded: true });
            } else {
              cache.set(l.id, { average: 0, count: 0, loaded: true });
            }
          } catch {
            cache.set(l.id, { average: 0, count: 0, loaded: true });
          }
        }));
      }

      if (active) {
        const next = {};
        for (const l of listings) {
          if (l && l.id) next[l.id] = cache.get(l.id) || { average: 0, count: 0, loaded: false };
        }
        setRatings(next);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [listings, enabled, tick]);

  const result = {};
  for (const l of listings) {
    if (l && l.id) result[l.id] = cache.get(l.id) || ratings[l.id] || { average: 0, count: 0, loaded: false };
  }
  return result;
}

export function ListingRating({ listing, summary }) {
  if (!listing || listing.category === 'Housing' || listing.demo) return null;
  const data = summary || cache.get(listing.id) || { average: 0, count: 0, loaded: false };
  if (data.count > 0) {
    return (
      <div className="listing-rating" aria-label={`Rating: ${data.average} out of 5 stars from ${data.count} reviews`}>
        <Star size={12} fill="currentColor" aria-hidden="true"/>
        <strong>{data.average.toFixed(1)}</strong>
        <span className="muted">({data.count})</span>
      </div>
    );
  }
  if (data.loaded) {
    return <span className="listing-rating is-new">New</span>;
  }
  return null;
}
