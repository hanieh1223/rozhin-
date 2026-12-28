import {useEffect,useState} from 'react';
import {getCategories} from '../services/categoryService.js';
export default function useCategories(){
 const [state,setState]=useState({categories:[],isLoading:true,error:''});
 useEffect(()=>{
  const controller=new AbortController();
  getCategories(controller.signal).then(categories=>setState({categories,isLoading:false,error:''}))
   .catch(error=>{if(error.name==='AbortError')return;setState({categories:[],isLoading:false,error:error.message||'خطا در دریافت دسته‌بندی‌ها.'})});
  return()=>controller.abort();
 },[]);
 return state;
}
