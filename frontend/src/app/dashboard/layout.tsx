'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { BASE_URL } from '@/config';
import { 
  GraduationCap, LayoutDashboard, Users, BookOpen, 
  Megaphone, UserCircle, LogOut, Menu, X, Sun, Moon 
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Load and apply theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const preferDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (preferDark ? 'dark' : 'light');
    
    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="relative flex items-center justify-center">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
          <GraduationCap className="h-7 w-7 text-indigo-500 absolute" />
        </div>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mt-4 animate-pulse">
          Loading platform workspace...
        </p>
      </div>
    );
  }

  if (!user) return null; // Route protection handles redirecting

  // Sidebar Links based on Role
  const links = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Courses', href: '/dashboard/courses', icon: BookOpen },
    { name: 'Announcements', href: '/dashboard/announcements', icon: Megaphone },
  ];

  if (user.role === 'ADMIN') {
    // Admin only links inserted at correct index
    links.splice(1, 0, { name: 'Students', href: '/dashboard/students', icon: Users });
  } else {
    // Student only profile edit link
    links.push({ name: 'My Profile', href: '/dashboard/profile', icon: UserCircle });
  }

  const userAvatar = user.profilePicture 
    ? `${BASE_URL}${user.profilePicture}` 
    : null;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      
      {/* SIDEBAR FOR DESKTOP */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-slate-200/50 dark:border-slate-800/50 glass-panel shrink-0">
        {/* Brand */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200/50 dark:border-slate-800/50">
          <div className="p-2 bg-indigo-600 dark:bg-indigo-500 rounded-xl text-white">
            <GraduationCap className="h-5.5 w-5.5" />
          </div>
          <span className="font-extrabold text-lg tracking-tight">
            Nexus<span className="text-indigo-600 dark:text-indigo-400">LMS</span>
          </span>
        </div>

        {/* Links */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`flex items-center gap-3 px-4 h-11 rounded-xl text-sm font-semibold transition-all ${
                  active 
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' 
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900/50 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* User Card footer */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 flex flex-col gap-3">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/30">
            {userAvatar ? (
              <img src={userAvatar} alt="Profile" className="h-10 w-10 rounded-full object-cover ring-2 ring-indigo-500/25" />
            ) : (
              <div className="h-10 w-10 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center font-bold text-sm">
                {user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate leading-tight">{user.fullName}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize truncate mt-0.5">{user.role.toLowerCase()}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center justify-center gap-2 w-full h-10 border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-900 rounded-xl text-xs font-semibold text-slate-500 transition-all cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MOBILE DRAWER SIDEBAR */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop overlay */}
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          
          <aside className="relative flex flex-col w-64 max-w-xs bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 h-full z-10 p-5 shadow-2xl animate-slide-in">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-600 rounded-lg text-white">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="font-extrabold text-base tracking-tight">NexusLMS</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                const active = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 h-10 rounded-xl text-sm font-semibold transition-all ${
                      active 
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' 
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900/50'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-100 dark:bg-slate-900">
                {userAvatar ? (
                  <img src={userAvatar} alt="Profile" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="h-9 w-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                    {user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate leading-none">{user.fullName}</p>
                  <p className="text-[10px] text-slate-500 capitalize mt-1">{user.role.toLowerCase()}</p>
                </div>
              </div>

              <button
                onClick={logout}
                className="flex items-center justify-center gap-2 w-full h-10 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl text-xs font-semibold transition-all"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP BAR */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-200/50 dark:border-slate-800/50 glass-panel shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="font-extrabold text-lg md:text-xl tracking-tight hidden lg:block">
              {pathname === '/dashboard' ? 'Dashboard Overview' : 
               pathname.startsWith('/dashboard/students') ? 'Student Directory' :
               pathname.startsWith('/dashboard/courses') ? 'Course Catalog' :
               pathname.startsWith('/dashboard/announcements') ? 'System Announcements' : 
               pathname.startsWith('/dashboard/profile') ? 'My Profile Settings' : 'Workspace'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all text-slate-500 dark:text-slate-400 cursor-pointer"
              aria-label="Toggle Theme"
            >
              {theme === 'light' ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
            </button>

            {/* User Profile Badge (Right Side) */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase bg-indigo-55 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30">
                {user.role}
              </span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-350 hidden md:block select-none">
                {user.username}
              </span>
            </div>
          </div>
        </header>

        {/* WORKSPACE CONTENT BODY */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </main>
      </div>

    </div>
  );
}
