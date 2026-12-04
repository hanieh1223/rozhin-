import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';

export default function App(){
 return <BrowserRouter><Routes><Route path="/" element={<HomePage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/about.html" element={<Navigate to="/about" replace/>}/><Route path="/form.html" element={<Navigate to="/about" replace/>}/><Route path="/rozhin.html" element={<Navigate to="/" replace/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>;
}
