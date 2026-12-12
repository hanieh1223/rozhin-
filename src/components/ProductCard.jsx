import React from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../data/products.js';

export default function ProductCard({ product, onAdd }) {
  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-card__image"><img src={product.image} alt={product.title} loading="lazy" /></Link>
      <div className="product-card__body">
        <span className="product-card__category">{product.categoryTitle}</span>
        <h3><Link to={`/products/${product.id}`}>{product.title}</Link></h3>
        <div className="product-card__bottom"><strong>{formatPrice(product.price)}</strong><button type="button" onClick={() => onAdd(product)}>{product.price ? 'افزودن به سبد' : 'مشاهده محصول'}</button></div>
      </div>
    </article>
  );
}
