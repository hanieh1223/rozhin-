import React,{useEffect,useState} from 'react';
import {getGoldMarketPrice} from '../../services/goldPriceService.js';

export default function GoldPriceTicker(){
 const [data,setData]=useState(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  let controller=null;
  const load=()=>{
   controller?.abort();
   controller=new AbortController();
   getGoldMarketPrice({signal:controller.signal})
    .then(result=>{if(active){setData(result);setError('')}})
    .catch(requestError=>{if(active&&requestError.name!=='AbortError'){setData(null);setError(requestError.message)}});
  };
  load();
  const interval=window.setInterval(load,300000);
  return()=>{active=false;window.clearInterval(interval);controller?.abort()};
 },[]);
 return <section className="gold-price-ticker" aria-label="نرخ بازار طلا">
  <div>
   <span>نرخ هر گرم طلای ۱۸ عیار</span>
   {data
    ?<strong><bdi>{new Intl.NumberFormat('fa-IR').format(data.price_toman)}</bdi> تومان</strong>
    :<strong>{error?'نرخ در دسترس نیست':'در حال دریافت نرخ...'}</strong>}
  </div>
  {data&&<small>به‌روزرسانی: <bdi>{new Date(data.updated_at).toLocaleString('fa-IR')}</bdi></small>}
  {data?.source_url
   ? <a href={data.source_url} target="_blank" rel="noopener noreferrer">{data.source_label}</a>
   : <span>{data?.source_label || 'نرخ آزمایشی'}</span>}
 </section>;
}
