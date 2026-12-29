import React from 'react';
import './textarea.css';

export default function Textarea({className='',invalid=false,...props}){
  return <textarea className={`ui-textarea ${invalid?'ui-textarea--invalid':''} ${className}`.trim()} aria-invalid={invalid||undefined} {...props}/>;
}
