import {useEffect} from 'react';

function upsertMeta(attribute,value,content){
 let tag=document.head.querySelector(`meta[${attribute}="${value}"]`);
 if(!tag){tag=document.createElement('meta');tag.setAttribute(attribute,value);document.head.appendChild(tag)}
 tag.setAttribute('content',content);
}

export default function usePageMeta(title,description,{robots='index,follow'}={}){
 useEffect(()=>{
  document.title=title;
  upsertMeta('name','description',description);
  upsertMeta('name','robots',robots);
  upsertMeta('property','og:title',title);
  upsertMeta('property','og:description',description);
  upsertMeta('property','og:type','website');
  const canonicalUrl=`${window.location.origin}${window.location.pathname}`;
  upsertMeta('property','og:url',canonicalUrl);
  let canonical=document.head.querySelector('link[rel="canonical"]');
  if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical)}
  canonical.href=canonicalUrl;
 },[title,description,robots]);
}
