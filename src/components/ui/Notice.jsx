import React from 'react';
import './notice.css';

export default function Notice({variant='info',title,children,className=''}){
 return <div className={`ui-notice ui-notice--${variant} ${className}`.trim()} role={variant==='error'?'alert':'status'}>
  {title&&<strong>{title}</strong>}
  {children&&<div>{children}</div>}
 </div>;
}
