import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';

const CartContext=createContext(null);

export function CartProvider({children}){
 const [items,setItems]=useState(()=>{try{const saved=JSON.parse(window.localStorage.getItem('rozhin-cart')||'[]');return Array.isArray(saved)?saved.filter(item=>item?.product?.id&&Number.isInteger(item.quantity)&&item.quantity>0).map(item=>({...item,quantity:Math.min(20,item.quantity)})):[]}catch{return []}});
 useEffect(()=>{try{window.localStorage.setItem('rozhin-cart',JSON.stringify(items))}catch{/* Storage may be unavailable; cart remains usable in memory. */}},[items]);
 const addToCart=product=>setItems(current=>{
  const existing=current.find(item=>item.product.id===product.id);
  return existing
   ?current.map(item=>item.product.id===product.id?{...item,quantity:Math.min(20,item.quantity+1)}:item)
   :[...current,{product,quantity:1}];
 });
 const removeFromCart=id=>setItems(current=>current.filter(item=>item.product.id!==id));
 const setQuantity=(id,quantity)=>{
  const next=Math.max(1,Math.min(20,Number(quantity)||1));
  setItems(current=>current.map(item=>item.product.id===id?{...item,quantity:next}:item));
 };
 const clearCart=()=>setItems([]);
 const value=useMemo(()=>({items,addToCart,removeFromCart,setQuantity,clearCart,count:items.reduce((sum,item)=>sum+item.quantity,0)}),[items]);
 return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(){
 const context=useContext(CartContext);
 if(!context)throw new Error('useCart must be used within CartProvider');
 return context;
}
