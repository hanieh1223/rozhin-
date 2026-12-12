import React,{useState} from 'react';
import {AboutHeader} from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Button from '../components/ui/Button.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './about.css';
const initialForm={name:'',family:'',nationalId:'',mobile:'',email:'',password:''};
export default function AboutPage(){
 const [formData,setFormData]=useState(initialForm),[showInfo,setShowInfo]=useState(false),[notice,setNotice]=useState(''),[pageColor,setPageColor]=useState('#0000ff');
 usePageMeta('درباره ما | جواهرات روژین','آشنایی با مجموعه جواهرات روژین و فرم نمایشی ثبت‌نام.');
 const update=field=>event=>{setFormData(v=>({...v,[field]:event.target.value}));setShowInfo(false);setNotice('')};
 const submit=event=>{event.preventDefault();setNotice('اعتبارسنجی فرم با موفقیت انجام شد. برای ذخیره امن اطلاعات، اتصال به بک‌اند و پایگاه داده ضروری است.')};
 return <div className="about-page" dir="rtl" style={{backgroundColor:pageColor}}><AboutHeader/><div className="about-page-tools"><label htmlFor="page-color">رنگ پس‌زمینه</label><input id="page-color" type="color" value={pageColor} onChange={e=>setPageColor(e.target.value)} aria-label="انتخاب رنگ پس‌زمینه صفحه"/></div>
 <main id="main-content"><section className="darbare" aria-labelledby="about-title"><h1 id="about-title" className="darbare_h1">درباره ما</h1></section>
 <section className="Information" aria-labelledby="company-title"><div className="tex"><h2 id="company-title">جواهرات روژین</h2><p>مفتخریم که از سال ۱۳۸۸ در عرصه طراحی و تولید طلا و جواهر فعال بوده و به صورت پخش عمده بین بنکداران و مغازه‌داران تهران و شهرستان فعالیت داشتیم. در سال ۱۳۹۴ تصمیم گرفتیم با حذف واسطه و ارتباط مستقیم بین تولیدکننده و مصرف‌کننده، تولیدات خود را با قیمت بسیار مناسب به دست مصرف‌کننده برسانیم. با افتخار در سال ۱۳۹۷ موفق به دریافت گواهینامه تأیید کیفیت (ISO 9001) از کشور آلمان شدیم. خداوند را شاکریم که با کسب جواز تولید سالیانه ۱۰۰ کیلوگرم مصنوعات زینتی از طلا از وزارت صنعت و معدن کشور و با برند ثبت‌شده روژین، با نام تجاری روژین آریا و کد ثبت ۲۹۲۵۴۷ خدمتگزار مردم عزیز هستیم. تلاش ما بر این است که با همراهی شما، خواسته‌های هموطنان را از نظر تنوع مدل، کیفیت بالا و قیمت مناسب برآورده کنیم. از اینکه با همراهی، نظرات و پیشنهادات خود ما را در این مسیر یاری می‌کنید، صمیمانه تشکر می‌کنیم.</p></div><div className="about-video-wrap"><video controls loop className="video" preload="metadata" playsInline><source src="/form/form3.mp4" type="video/mp4"/>مرورگر شما از پخش ویدئو پشتیبانی نمی‌کند.</video></div></section>
 <section id="register" className="register-card" aria-labelledby="register-title"><div className="form"><div className="container"><h2 id="register-title" className="article_txt">ثبت نام</h2><p>* لطفاً برای ایجاد حساب کاربری فرم را پر کنید.</p>
 <form className="form_label" id="registration-form" onSubmit={submit}>
 <div className="lable_asli"><label htmlFor="flname">نام</label><input id="flname" name="name" autoComplete="given-name" className="input_form" placeholder="نام را وارد کنید" value={formData.name} onChange={update('name')} required/></div>
 <div className="lable_asli"><label htmlFor="family">نام خانوادگی</label><input id="family" name="family" autoComplete="family-name" className="input_form" placeholder="نام خانوادگی را وارد کنید" value={formData.family} onChange={update('family')} required/></div>
 <div className="lable_asli"><label htmlFor="code">کد ملی</label><input id="code" name="nationalId" className="input_form" placeholder="کد ملی را وارد کنید" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} minLength={10} value={formData.nationalId} onChange={update('nationalId')} required/></div>
 <div className="lable_asli"><label htmlFor="mobile">شماره موبایل</label><input id="mobile" name="mobile" autoComplete="tel" className="input_form" placeholder="شماره موبایل را وارد کنید" inputMode="tel" pattern="09[0-9]{9}" maxLength={11} minLength={11} value={formData.mobile} onChange={update('mobile')} required/></div>
 <div className="lable_asli"><label htmlFor="email">ایمیل</label><input id="email" name="email" type="email" autoComplete="email" className="input_form" placeholder="me@example.com" value={formData.email} onChange={update('email')} required/></div>
 <div className="lable_asli"><label htmlFor="pwd">رمز عبور</label><input id="pwd" name="password" type="password" autoComplete="new-password" className="input_form" placeholder="حداقل ۸ کاراکتر" minLength={8} value={formData.password} onChange={update('password')} required/></div>
 <div className="btn_box"><Button type="submit">ارسال</Button><Button variant="secondary" onClick={()=>setShowInfo(true)}>اطلاعات واردشده</Button></div></form>
 {showInfo&&<div className="registration-preview" aria-live="polite"><p>نام: {formData.name} {formData.family}</p><p>کد ملی: {formData.nationalId}</p><p>ایمیل: {formData.email}</p><p>شماره موبایل: {formData.mobile}</p><p>رمز عبور: برای حفظ امنیت نمایش داده نمی‌شود.</p></div>}
 {notice&&<p className="form-notice" role="status">{notice}</p>}</div></div><div className="bac_img" aria-hidden="true"/></section></main><SiteFooter/></div>;
}