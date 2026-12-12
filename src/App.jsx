import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import LoadingPage from './pages/LoadingPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/loading" element={<LoadingPage />} />
        {/* Keep bookmarks and links from the original HTML site working. */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/rozhin.html" element={<Navigate to="/" replace />} />
        <Route path="/form.html" element={<Navigate to="/about" replace />} />
        <Route path="/about.html" element={<Navigate to="/about" replace />} />
        <Route path="/lod/load.html" element={<Navigate to="/loading" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
