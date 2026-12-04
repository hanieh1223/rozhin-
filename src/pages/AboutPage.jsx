import React, { useState } from 'react';
import { AboutHeader } from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import './about.css';

export default function AboutPage(){
 const [formData,setFormData]=useState({name:'',family:'',nationalId:'',mobile:'',email:'',password:''});
 const [showInfo,setShowInfo]=useState(false);
 const [notice,setNotice]=useState('');
 const update=(key)=>(event)=>setFormData(prev=>({...prev,[key]:event.target.value}));
 const handleSubmit=(event)=>{event.preventDefault(); setNotice('اطلاعات فرم در این نسخه نمایشی ثبت نشده است؛ برای ثبت واقعی به بک‌اند نیاز داریم.');};
 const showFormData=()=>setShowInfo(true);
 return <div className="about-page" dir="rtl"><AboutHeader/>
<div className="darbare"><h1 className="darbare_h1">درباره ما</h1></div>
<div className="Information"><div className="tex"><h1>جواهرات روژین </h1><p>
    مفتخریم که از سال ۱۳۸۸ در عرصه طراحی و تولید طلا و جواهر فعال بوده و به صورت پخش عمده بین بنکداران و مغازه داران تهران و شهرستان فعالیت داشتیم.
    در سال ۱۳۹۴ تصمیم گرفتیم که با حذف واسطه و ارتباط مستقیم بین تولیدکننده و مصرف کننده که به طبع باعث حذف سود واسطه ها می شود، تولیدات خود را با قیمت بسیار مناسب به دست مصرف‌کننده برسانیم .
    با افتخار در سال 1397 موفق به دریافت گواهینامه تایید کیفیت ( iso 9001 ) از کشور آلمان شدیم
    خداوند را شاکریم که با کسب جواز تولید سالیانه ۱۰۰ کیلوگرم مصنوعات زینتی از طلا (از وزارت صنعت و معدن کشور) و با برند ثبت شده روژین با نام تجاری روژین آریا و با کد ثبت 292547 خدمتگزار مردم عزیز هستیم .
    تلاش ما بر این است که با عنایت و لطف پروردگار و همراهی شما دوستان بتوانیم در راه برآورده کردن تمام خواسته های عزیزان هموطن از نظر: تنوع مدل، کیفیت بالا و قیمت مناسب گام برداریم.
    از اینکه با همراهی ، نظرات و پیشنهادات خود ما را در این مسیر یاری میکنید صمیمانه تشکر میکنیم
    
    </p></div><div><video controls="" loop="" className="video"><source src="/form/form3.mp4" type="video/mp4" /></video></div></div>
<article><div className="form" id="register"><div className="container"><h1 className="article_txt">ثبت نام</h1><p>* لطفا برای ایجاد حساب کاربری فرم را پر کنید.</p><div className="form_label"><form action="#" method="post" id="MyForm" onSubmit={handleSubmit}><div className="lable_asli"><label htmlFor="name"><b>نام</b></label><input placeholder="نام را وارد کنید" id="flname" name="user" className="input_form" value={formData.name} onChange={update("name")} required /></div><div className="lable_asli"><label htmlFor="family"><b>نام خانوادگی</b></label><input placeholder="نام خانوادگی را وارد کنید" name="User_Family" className="input_form" value={formData.family} onChange={update("family")} required /></div><div className="lable_asli"><label htmlFor="code"><b>کد ملی</b></label><input placeholder="کد ملی وارد کنید" name="National_number" id="code" pattern="[0-9]{10}" className="input_form" value={formData.nationalId} onChange={update("nationalId")} required /></div><div className="lable_asli"><label htmlFor="mobile"><b>شماره موبایل</b></label><input placeholder="شماره موبایل را وارد کنید" id="mobile" pattern="[0-9]{11}" className="input_form" value={formData.mobile} onChange={update("mobile")} required /></div><div className="lable_asli"><label htmlFor="email"><b>ایمیل</b></label><input type="email" placeholder="me@example.com" id="email" value={formData.email} onChange={update("email")} className="input_form" pattern="^([^\\x00-\\x20\\x22\\x28\\x29\\x2c\\x2e\\x3a-\\x3c\\x3e\\x40\\x5b-\\x5d\\x7f-\\xff]+|\\x22([^\\x0d\\x22\\x5c\\x80-\\xff]|\\x5c[\\x00-\\x7f])*\\x22)(\\x2e([^\\x00-\\x20\\x22\\x28\\x29\\x2c\\x2e\\x3a-\\x3c\\x3e\\x40\\x5b-\\x5d\\x7f-\\xff]+|\\x22([^\\x0d\\x22\\x5c\\x80-\\xff]|\\x5c[\\x00-\\x7f])*\\x22))*\\x40([^\\x00-\\x20\\x22\\x28\\x29\\x2c\\x2e\\x3a-\\x3c\\x3e\\x40\\x5b-\\x5d\\x7f-\\xff]+|\\x5b([^\\x0d\\x5b-\\x5d\\x80-\\xff]|\\x5c[\\x00-\\x7f])*\\x5d)(\\x2e([^\\x00-\\x20\\x22\\x28\\x29\\x2c\\x2e\\x3a-\\x3c\\x3e\\x40\\x5b-\\x5d\\x7f-\\xff]+|\\x5b([^\\x0d\\x5b-\\x5d\\x80-\\xff]|\\x5c[\\x00-\\x7f])*\\x5d))*$" required="" /></div><div className="lable_asli"><label htmlFor="psw"><b>پسورد</b></label><input type="password" placeholder=" پسورد باید بیشتر 8 رقم باشد" id="pwd" className="input_form" value={formData.password} onChange={update("password")} minLength={8} required /></div></form></div><div><div className="btn_box"><input type="submit" id="submit" className="btn" form="MyForm" value="ارسال" /><button type="button" id="btn" className="btn" onClick={showFormData}>اطلاعات</button></div></div></div><p id="RName">{showInfo ? `نام: ${formData.name} ${formData.family}` : ""}</p><p id="RCode">{showInfo ? `کد ملی: ${formData.nationalId}` : ""}</p><p id="RMail">{showInfo ? `ایمیل: ${formData.email}` : ""}</p><p id="RUser">{showInfo ? `شماره موبایل: ${formData.mobile}` : ""}</p><p id="RPwd">{showInfo ? "رمز عبور وارد شده است." : ""}</p></div><div className="bac_img"></div></article>
{notice && <p className="form-notice" role="status">{notice}</p>}<SiteFooter/></div>;
}
