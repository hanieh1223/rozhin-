import {useCallback,useEffect,useState} from 'react';

const STORAGE_KEY='rozhin-favorites';

function readFavorites(){
 try{
  const saved=JSON.parse(window.localStorage.getItem(STORAGE_KEY)||'[]');
  return new Set(Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[]);
 }catch{return new Set()}
}

export default function useFavorites(){
 const [favorites,setFavorites]=useState(readFavorites);
 useEffect(()=>{
  try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify([...favorites]))}
  catch{/* Favorites remain available in memory when storage is blocked. */}
 },[favorites]);
 const toggleFavorite=useCallback(id=>{
  const key=String(id);
  setFavorites(current=>{
   const next=new Set(current);
   next.has(key)?next.delete(key):next.add(key);
   return next;
  });
 },[]);
 return {favorites,toggleFavorite};
}
