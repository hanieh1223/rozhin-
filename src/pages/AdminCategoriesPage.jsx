import React,{useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import Button from '../components/ui/Button.jsx';import Input from '../components/ui/Input.jsx';import Select from '../components/ui/Select.jsx';import Textarea from '../components/ui/Textarea.jsx';import Checkbox from '../components/ui/Checkbox.jsx';
import {getAdminSession} from '../services/adminService.js';
import {archiveAdminCategory,getAdminCategories,saveAdminCategory} from '../services/adminCategoryService.js';
import './admin-products.css';
import usePageMeta from '../hooks/usePageMeta.js';

const EMPTY={name:'',slug:'',description:'',parent_id:'',sort_order:'0',is_active:true};
export default function AdminCategoriesPage(){usePageMeta('مدیریت دسته‌بندی‌ها | روژین','مدیریت دسته‌بندی‌های فروشگاه روژین.',{robots:'noindex,nofollow'});
 const [rows,setRows]=useState([]),[csrf,setCsrf]=useState(''),[form,setForm]=useState(EMPTY),[editing,setEditing]=useState(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function load(){const [session,categories]=await Promise.all([getAdminSession(),getAdminCategories()]);if(!session.authenticated)throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');setCsrf(session.csrf_token||'');setRows(categories);}
 async function retryLoad(){setLoading(true);setError('');try{await load()}catch(e){setError(e.message)}finally{setLoading(false)}}
 useEffect(()=>{let active=true;Promise.all([getAdminSession(),getAdminCategories()]).then(([session,categories])=>{if(!active)return;if(!session.authenticated)throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');setCsrf(session.csrf_token||'');setRows(categories);}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 const parents=useMemo(()=>rows.filter(row=>Number(row.is_active)&&Number(row.id)!==Number(editing)),[rows,editing]);
 function change(e){const {name,value,type,checked}=e.target;setForm(current=>({...current,[name]:type==='checkbox'?checked:value}));if(name==='name'&&!editing){const slug=value.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');setForm(current=>({...current,name:value,slug}));}}
 function edit(row){setEditing(Number(row.id));setForm({name:row.name||'',slug:row.slug||'',description:row.description||'',parent_id:row.parent_id?String(row.parent_id):'',sort_order:String(row.sort_order??0),is_active:Boolean(Number(row.is_active))});window.scrollTo({top:0,behavior:'smooth'});}
 function reset(){setEditing(null);setForm(EMPTY);}
 async function submit(e){e.preventDefault();setSaving(true);setError('');setNotice('');try{await saveAdminCategory({...form,action:editing?'update':'create',...(editing?{id:editing}:{}),parent_id:form.parent_id||null,sort_order:Number(form.sort_order)},csrf);await load();reset();setNotice('دسته‌بندی ذخیره شد.');}catch(err){setError(err.message)}finally{setSaving(false)}}
 async function archive(row){if(!window.confirm(`دسته «${row.name}» غیرفعال شود؟`))return;setError('');try{await archiveAdminCategory(Number(row.id),csrf);await load();setNotice('دسته‌بندی غیرفعال شد.')}catch(err){setError(err.message)}}
 return <main className="admin-products" dir="rtl"><header className="admin-products__header"><div><p className="admin-eyebrow">مدیریت فروشگاه</p><h1>دسته‌بندی‌ها</h1><p>ساختار دسته‌بندی محصولات روژین</p></div><div className="admin-products__actions"><Link to="/admin">بازگشت به داشبورد</Link></div></header>
 {error&&<div className="admin-form__error" role="alert"><span>{error}</span><Button variant="secondary" onClick={retryLoad} disabled={loading}>تلاش دوباره</Button></div>}{notice&&<p className="admin-products__notice" role="status">{notice}</p>}
 <section className="admin-products__panel"><h2>{editing?'ویرایش دسته‌بندی':'افزودن دسته‌بندی'}</h2><form className="admin-product-form" onSubmit={submit}>
 <label>نام دسته<Input name="name" value={form.name} onChange={change} maxLength="160" required/></label><label>Slug انگلیسی<Input name="slug" value={form.slug} onChange={change} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength="120" required/></label>
 <label>دسته والد<Select name="parent_id" value={form.parent_id} onChange={change}><option value="">بدون والد</option>{parents.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</Select></label>
 <label>ترتیب نمایش<Input name="sort_order" type="number" min="0" step="1" value={form.sort_order} onChange={change}/></label>
 <label className="admin-product-form__wide">توضیحات<Textarea name="description" rows="3" value={form.description} onChange={change}/></label>
 <label className="admin-product-form__check"><Checkbox name="is_active" checked={form.is_active} onChange={change}/> فعال باشد</label>
 <div className="admin-product-form__actions"><Button type="submit" disabled={saving||!csrf}>{saving?'در حال ذخیره...':editing?'ذخیره تغییرات':'ثبت دسته‌بندی'}</Button>{editing&&<Button variant="secondary" onClick={reset}>انصراف</Button>}</div></form></section>
 <section className="admin-products__panel"><h2>فهرست دسته‌بندی‌ها</h2>{loading?<p>در حال دریافت اطلاعات...</p>:<div className="admin-products__table-wrap"><table><thead><tr><th>نام</th><th>Slug</th><th>والد</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.name}</td><td><bdi>{row.slug}</bdi></td><td>{rows.find(parent=>Number(parent.id)===Number(row.parent_id))?.name||'—'}</td><td>{Number(row.is_active)?'فعال':'غیرفعال'}</td><td><div className="admin-products__row-actions"><Button variant="secondary" disabled={!csrf} onClick={()=>edit(row)}>ویرایش</Button>{Number(row.is_active)===1&&<Button variant="ghost" disabled={!csrf} onClick={()=>archive(row)}> غیرفعال‌سازی</Button>}</div></td></tr>)}</tbody></table>{rows.length===0&&<p className="admin-products__empty">دسته‌ای ثبت نشده است.</p>}</div>}</section></main>;
}
