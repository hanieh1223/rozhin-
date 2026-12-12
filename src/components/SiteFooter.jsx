import React from 'react';
import {Link} from 'react-router-dom';
export default function SiteFooter(){return <><footer className="site-footer" id="contact">
<div className="foter_box"><h3 className="footer_tex">جواهرات روژین</h3><Link to="/"><img src="/img/logo3.png" alt="لوگوی جواهرات روژین" className="footer_img"/></Link></div>
<div className="foter_box_tex"><h4>آدرس:</h4><p>بازار بزرگ، خیابان ناصر خسرو، پاساژ نگین ناصر خسرو، طبقه زیر همکف، پلاک ۱۲</p></div>
<div className="footer_img2"><img src="/img/foter1.png" alt="اطلاعات و نمادهای روژین"/></div></footer>
<div className="marquee_box"><p className="marquee">آدرس: بازار بزرگ، خیابان ناصر خسرو، پاساژ نگین ناصر خسرو، طبقه زیر همکف، پلاک ۱۲ — با سپاس از همراهی شما.</p></div></>}