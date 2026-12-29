import React from 'react';
import {Link} from 'react-router-dom';
import Button from '../ui/Button.jsx';
import IconButton from '../ui/IconButton.jsx';

function Heart({filled}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7"><path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 5.9l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.3 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>;
}

export default function ProductCard({product,favorite,onFavorite,onAdd}){
  const unavailable=product.available===false;
  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/product/${product.id}`} aria-label={`مشاهده ${product.name}`}><img src={product.image} alt={product.name} loading="lazy" decoding="async"/></Link>
        <IconButton variant="secondary" type="button" className={`product-card__favorite ${favorite?'is-active':''}`} aria-label={favorite?`حذف ${product.name} از علاقه‌مندی‌ها`:`افزودن ${product.name} به علاقه‌مندی‌ها`} aria-pressed={favorite} onClick={()=>onFavorite(product.id)}>
          <Heart filled={favorite}/>
        </IconButton>
      </div>
      <div className="product-card__body">
        <h3><Link to={`/product/${product.id}`}>{product.name}</Link></h3>
        <p className="product-card__price"><bdi>{product.price}</bdi> <span>تومان</span></p>
        <Button variant="secondary" className="product-card__add" type="button" disabled={unavailable} onClick={()=>onAdd(product)}>{unavailable?'ناموجود':'افزودن به سبد'}</Button>
      </div>
    </article>
  );
}
