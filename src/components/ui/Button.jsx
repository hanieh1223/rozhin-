import React from 'react';
import './button.css';
export default function Button({children,variant='primary',type='button',className='',disabled=false,...props}){
 return <button className={`ui-button ui-button--${variant} ${className}`.trim()} type={type} disabled={disabled} {...props}>{children}</button>;
}