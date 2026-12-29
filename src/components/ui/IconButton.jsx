import React from 'react';
import Button from './Button.jsx';
import './icon-button.css';

export default function IconButton({children,className='',...props}){
  return <Button variant="ghost" className={`ui-icon-button ${className}`.trim()} {...props}>{children}</Button>;
}
