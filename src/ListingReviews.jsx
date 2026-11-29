import React,{useEffect,useState} from 'react';
import {Star} from 'lucide-react';
import {computeRatingSummary} from './listing-ratings.jsx';
export default function ListingReviews({id}){
 const [reviews,setReviews]=useState(null);
 useEffect(()=>{const abort=new AbortController();setReviews(null);fetch('/api/listings/'+id+'/reviews',{signal:abort.signal}).then(r=>r.ok?r.json():null).then(data=>{if(data)setReviews(data.reviews);}).catch(()=>{});return()=>abort.abort();},[id]);
 const summary=computeRatingSummary(reviews);
 return <section className="listing-reviews"><div className="section-head" style={{marginBottom:8}}><h3>Reviews from completed bookings</h3>{summary.count>0&&<div className="listing-rating" style={{fontSize:'14px'}}><Star size={14} fill="currentColor"/><strong>{summary.average.toFixed(1)}</strong><span className="muted">({summary.count} {summary.count===1?'review':'reviews'})</span></div>}</div>{reviews?.length?reviews.map((review,i)=><article key={review.created+'-'+i}><div className="row-actions" style={{justifyContent:'space-between'}}><strong>{review.rating}/5 ★</strong><small className="muted">{new Date(review.created).toLocaleDateString('en-NG')}</small></div>{review.comment&&<p>{review.comment}</p>}</article>):reviews&&<p className="muted">No reviews yet.</p>}</section>;
}

