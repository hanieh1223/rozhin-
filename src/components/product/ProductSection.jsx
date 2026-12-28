import React from 'react';
import SectionHeading from '../SectionHeading.jsx';
import ProductCard from './ProductCard.jsx';

export default function ProductSection({id,title,description,products,favorites,onFavorite,onAdd}){
  return (
    <section className="product-section page-container" id={id} aria-labelledby={`${id}-heading`}>
      <SectionHeading id={`${id}-heading`} title={title} description={description}/>
      {products.length ? (
        <div className="product-grid">
          {products.map(product=>(
            <ProductCard key={product.id} product={product} favorite={favorites.has(product.id)} onFavorite={onFavorite} onAdd={onAdd}/>
          ))}
        </div>
      ) : <p className="empty-state">محصولی با این مشخصات پیدا نشد.</p>}
    </section>
  );
}
