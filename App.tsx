import React from 'react';
import { HashRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { GuestFeedback } from './pages/GuestFeedback';
import { AdminDashboard } from './pages/AdminDashboard';
import { GuestQueries } from './pages/GuestQueries';
import { Navbar } from './components/Navbar';

const Home = () => (
  <div className="min-h-[calc(100vh-64px)] bg-blue-500 flex flex-col items-center justify-center p-4 text-center text-white relative overflow-hidden">
    <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center" />
    
    <div className="relative z-10 max-w-2xl">
      <h1 className="text-5xl font-serif font-bold mb-6 leading-tight">Luxury Defined by<br/>The Ocean Breeze</h1>
      <p className="text-blue-50 text-lg mb-10 max-w-lg mx-auto">Welcome to the internal portal for Blue Beach Resort. Seamlessly manage guest experiences and collect valuable feedback.</p>
      
      <div className="flex flex-col sm:flex-row gap-6 justify-center">
        <Link to="/feedback" className="group px-8 py-4 bg-white text-blue-600 font-bold rounded-xl shadow-xl hover:bg-blue-50 transition-all transform hover:-translate-y-1">
          <span className="flex items-center gap-2">
             Give Feedback
          </span>
        </Link>
        <Link to="/admin" className="px-8 py-4 bg-blue-800/80 backdrop-blur-sm text-white font-bold rounded-xl border border-blue-400/30 hover:bg-blue-700 transition-all">
          Admin Dashboard
        </Link>
      </div>
    </div>
    
    <p className="absolute bottom-6 text-xs text-blue-200 opacity-75">Demo Version • Powered by Gemini AI & React</p>
  </div>
);

const App = () => {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/feedback" element={<GuestFeedback />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/queries" element={<GuestQueries />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
};

export default App;