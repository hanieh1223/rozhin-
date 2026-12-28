import React from 'react';
import './select.css';

export default function Select({className='',...props}){
 return <select className={`ui-select ${className}`.trim()} {...props}/>;
}
