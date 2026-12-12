import React from 'react';
import {BrowserRouter,Navigate,Route,Routes} from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import LoadingPage from './pages/LoadingPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
export default function App(){return <BrowserRouter><ErrorBoundary><Routes>
 <Route path="/" element={<HomePage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/loading" element={<LoadingPage/>}/>
 <Route path="/index.html" element={<Navigate to="/" replace/>}/><Route path="/rozhin.html" element={<Navigate to="/" replace/>}/><Route path="/form.html" element={<Navigate to="/about" replace/>}/><Route path="/about.html" element={<Navigate to="/about" replace/>}/><Route path="/lod/load.html" element={<Navigate to="/loading" replace/>}/>
 <Route path="*" element={<NotFoundPage/>}/>
 </Routes></ErrorBoundary></BrowserRouter>}