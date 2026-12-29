import React from 'react';
import './form-field.css';

export default function FormField({id,label,required=false,hint,error,children,className=''}){
  return (
    <div className={`form-field ${className}`.trim()}>
      <label className="form-field__label" htmlFor={id}>{label}{required&&<span className="form-field__required" aria-hidden="true"> *</span>}</label>
      {children}
      {hint&&<small className="form-field__hint">{hint}</small>}
      {error&&<small className="form-field__error" role="alert">{error}</small>}
    </div>
  );
}
