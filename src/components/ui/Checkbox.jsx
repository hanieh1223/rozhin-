import React from 'react';
import './checkbox.css';

export default function Checkbox({className='',...props}){
  return <input type="checkbox" className={`ui-checkbox ${className}`.trim()} {...props}/>;
}
