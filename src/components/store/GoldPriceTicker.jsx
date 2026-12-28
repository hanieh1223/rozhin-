import React,{useEffect,useState} from 'react';
import {getGoldMarketPrice} from '../../services/goldPriceService.js';

export default function GoldPriceTicker(){
 const [data,setData]=useState(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  getGoldMarketPrice()
   .then(result=>{if(active){setData(result);setError('')}})
   .catch(requestError=>{if(active)setError(requestError.message)});
  return()=>{active=false};
 },[]);
 return <section className="gold-price-ticker" aria-label="نرخ بازار طلا">
  <div>
   <span>نرخ هر گرم طلای ۱۸ عیار</span>
   {data
    ?<strong><bdi>{new Intl.NumberFormat('fa-IR').format(data.price_toman)}</bdi> تومان</strong>
    :<strong>{error?'نرخ در دسترس نیست':'در حال دریافت نرخ...'}</strong>}
  </div>
  {data&&<small>به‌روزرسانی: <bdi>{new Date(data.updated_at).toLocaleString('fa-IR')}</bdi></small>}
  <a href="https://talasanj.info" target="_blank" rel="noopener noreferrer">قیمت‌ها از طلاسنج</a>
 </section>;
}
