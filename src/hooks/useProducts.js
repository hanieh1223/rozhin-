import {useEffect,useState} from 'react';
import {getProducts,isProductApiConfigured} from '../services/productService.js';
export default function useProducts(options={}){
 const query=options.query||'',sort=options.sort||'newest',category=options.category||'';
 const [state,setState]=useState({products:[],isLoading:isProductApiConfigured(),error:''});
 useEffect(()=>{
  const controller=new AbortController();
  setState(current=>({...current,isLoading:true,error:''}));
  getProducts({query,sort,category},controller.signal)
   .then(products=>setState({products,isLoading:false,error:''}))
   .catch(error=>{if(error.name==='AbortError')return;setState({products:[],isLoading:false,error:error.message||'خطا در دریافت محصولات.'})});
  return()=>controller.abort();
 },[query,sort,category]);
 return state;
}
