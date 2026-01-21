
import React from 'react';

export const Header: React.FC = () => (
  <header className="py-8 px-6 flex justify-between items-center max-w-7xl mx-auto w-full">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold tracking-tight">EchoStudio<span className="text-indigo-400">.</span></h1>
    </div>
    <nav className="hidden md:flex gap-8 text-sm font-medium text-zinc-400">
      <a href="#" className="hover:text-white transition-colors">我的作品</a>
      <a href="#" className="hover:text-white transition-colors">音色库</a>
      <a href="#" className="hover:text-white transition-colors">定价</a>
    </nav>
    <button className="bg-white/5 hover:bg-white/10 text-white px-5 py-2 rounded-full text-sm font-medium transition-all border border-white/10">
      登录
    </button>
  </header>
);

export const Footer: React.FC = () => (
  <footer className="py-12 px-6 border-t border-white/5 mt-auto">
    <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
      <p className="text-zinc-500 text-sm">© 2024 EchoStudio AI. 保留所有权利.</p>
      <div className="flex gap-6 text-zinc-500 text-sm">
        <a href="#" className="hover:text-zinc-300">服务条款</a>
        <a href="#" className="hover:text-zinc-300">隐私政策</a>
        <a href="#" className="hover:text-zinc-300">帮助中心</a>
      </div>
    </div>
  </footer>
);
