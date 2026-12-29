import React from 'react';
import './input.css';

export default function Input({className='',invalid=false,...props}){
  return <input className={`ui-input ${invalid?'ui-input--invalid':''} ${className}`.trim()} aria-invalid={invalid||undefined} {...props}/>;
}
