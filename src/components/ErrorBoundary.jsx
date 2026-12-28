import React from 'react';
import Button from './ui/Button.jsx';
export default class ErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={hasError:false}}
 static getDerivedStateFromError(){return {hasError:true}}
 componentDidCatch(error,info){if(import.meta.env.DEV)console.error('Application render error:',error,info)}
 render(){if(this.state.hasError)return <main className="app-error" dir="rtl"><h1>مشکلی در نمایش صفحه پیش آمده است.</h1><p>لطفاً صفحه را دوباره بارگذاری کنید.</p><Button type="button" onClick={()=>window.location.reload()}>بارگذاری دوباره</Button></main>;return this.props.children}
}