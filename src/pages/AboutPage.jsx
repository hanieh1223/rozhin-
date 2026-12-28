import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {AboutHeader} from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import FormField from '../components/ui/FormField.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './about.css';

const initialForm={name:'',family:'',nationalId:'',mobile:'',email:'',password:''};

export default function AboutPage(){
 const [formData,setFormData]=useState(initialForm);
 const [notice,setNotice]=useState('');
 usePageMeta('درباره روژین | جواهرات روژین','با تاریخچه، ارزش‌ها و مسیر فعالیت مجموعه جواهرات روژین آشنا شوید.');
 const update=field=>event=>{setFormData(v=>({...v,[field]:event.target.value}));setNotice('')};
 const submit=event=>{
  event.preventDefault();
  setNotice('فرم از نظر ظاهری و اولیه بررسی شد؛ ثبت‌نام واقعی پس از راه‌اندازی سرویس امن حساب کاربری فعال می‌شود.');
 };
 return <div className="about-page" dir="rtl">
  <AboutHeader/>
  <main id="main-content">
   <section className="about-hero" aria-labelledby="about-title">
    <div className="about-hero__content">
     <span className="about-eyebrow">داستان روژین</span>
     <h1 id="about-title">زیبایی ماندگار، با ظرافتی از جنس هنر</h1>
     <p>از سال ۱۳۸۸ در مسیر طراحی و تولید طلا و جواهر؛ همراه شما برای انتخاب‌هایی ارزشمند و ماندگار.</p>
     <Link className="about-primary-link" to="/#products">مشاهده مجموعه</Link>
    </div>
   </section>
   <section className="about-story page-container" aria-labelledby="company-title">
    <div className="about-story__copy">
     <span className="about-eyebrow">از آغاز تا امروز</span>
     <h2 id="company-title">جواهرات روژین</h2>
     <p>مفتخریم که از سال ۱۳۸۸ در عرصه طراحی و تولید طلا و جواهر فعال بوده و به صورت پخش عمده بین بنکداران و مغازه‌داران تهران و شهرستان فعالیت داشتیم. در سال ۱۳۹۴ تصمیم گرفتیم با حذف واسطه و ارتباط مستقیم بین تولیدکننده و مصرف‌کننده، تولیدات خود را با قیمت بسیار مناسب به دست مصرف‌کننده برسانیم.</p>
     <p>در سال ۱۳۹۷ موفق به دریافت گواهینامه تأیید کیفیت (ISO 9001) شدیم. با برند ثبت‌شده روژین و نام تجاری روژین آریا، تلاش می‌کنیم با تنوع مدل، کیفیت و قیمت مناسب پاسخ‌گوی سلیقه همراهانمان باشیم.</p>
    </div>
    <div className="about-story__media">
     <video controls loop preload="metadata" playsInline poster="/form/form1.png" aria-label="ویدئوی معرفی مجموعه روژین">
      <source src="/form/form3.mp4" type="video/mp4"/>
      مرورگر شما از پخش ویدئو پشتیبانی نمی‌کند.
     </video>
    </div>
   </section>
   <section className="about-values" aria-labelledby="values-title">
    <div className="page-container">
     <div className="about-section-heading"><span className="about-eyebrow">آنچه برای ما مهم است</span><h2 id="values-title">نگاه روژین به جواهرات</h2></div>
     <div className="about-values__grid">
      <article><span aria-hidden="true">◇</span><h3>ظرافت در طراحی</h3><p>توجه به جزئیات و انتخاب طرح‌هایی متناسب با سلیقه‌های گوناگون.</p></article>
      <article><span aria-hidden="true">✧</span><h3>کیفیت در ساخت</h3><p>اهمیت‌دادن به کیفیت محصولات و تجربه‌ای مطمئن در انتخاب.</p></article>
      <article><span aria-hidden="true">○</span><h3>ارتباط مستقیم</h3><p>تلاش برای ارتباط نزدیک‌تر با مشتریان و پاسخ‌گویی به نیازهایشان.</p></article>
     </div>
    </div>
   </section>
   <section id="register" className="about-register page-container" aria-labelledby="register-title">
    <div className="about-register__intro"><span className="about-eyebrow">همراه روژین باشید</span><h2 id="register-title">ایجاد حساب کاربری</h2><p>این فرم در حال حاضر صرفاً نمایشی است. ثبت‌نام و ذخیره اطلاعات پس از راه‌اندازی بک‌اند امن فعال خواهد شد.</p></div>
    <form className="about-register__form" onSubmit={submit}>
     <FormField id="flname" label="نام" required><Input id="flname" name="name" autoComplete="given-name" placeholder="نام" value={formData.name} onChange={update('name')} required/></FormField>
     <FormField id="family" label="نام خانوادگی" required><Input id="family" name="family" autoComplete="family-name" placeholder="نام خانوادگی" value={formData.family} onChange={update('family')} required/></FormField>
     <FormField id="code" label="کد ملی" required><Input id="code" name="nationalId" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} placeholder="۱۰ رقم" value={formData.nationalId} onChange={update('nationalId')} required/></FormField>
     <FormField id="mobile" label="شماره موبایل" required><Input id="mobile" name="mobile" autoComplete="tel" inputMode="tel" pattern="09[0-9]{9}" maxLength={11} placeholder="09xxxxxxxxx" value={formData.mobile} onChange={update('mobile')} required/></FormField>
     <FormField id="email" label="ایمیل" required><Input id="email" name="email" type="email" autoComplete="email" placeholder="name@example.com" value={formData.email} onChange={update('email')} required/></FormField>
     <FormField id="pwd" label="رمز عبور" required><Input id="pwd" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="حداقل ۸ کاراکتر" value={formData.password} onChange={update('password')} required/></FormField>
     <div className="about-register__actions"><Button type="submit">بررسی فرم</Button></div>
     {notice&&<p className="about-register__notice" role="status">{notice}</p>}
    </form>
   </section>
  </main>
  <SiteFooter/>
 </div>;
}
