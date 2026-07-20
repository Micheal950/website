'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { GraduationCap, BookOpen, Users, CheckCircle, ArrowRight, ShieldAlert } from 'lucide-react';

export default function Home() {
  const { user, loading } = useAuth();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-indigo-500 selection:text-white transition-colors duration-300">
      {/* Navbar */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 dark:bg-indigo-500 rounded-xl shadow-md shadow-indigo-600/10 dark:shadow-indigo-500/20 text-white flex items-center justify-center">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300">
              Nexus<span className="text-indigo-600 dark:text-indigo-400">LMS</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            ) : user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-1.5 px-5 h-10 text-sm font-semibold text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 rounded-xl transition-all shadow-md shadow-indigo-600/10 dark:shadow-indigo-500/20"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-medium hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center px-4 h-9 text-sm font-semibold text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 rounded-lg transition-all"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-32 md:pb-36 flex-1 flex flex-col justify-center">
        {/* Background Gradients */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 dark:bg-indigo-500/5 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 -translate-y-1/2 w-[350px] h-[350px] bg-sky-500/10 dark:bg-sky-500/5 blur-[80px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 w-full text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/50 rounded-full text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-6 animate-fade-in">
            <span className="flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
            Empowering modern online education
          </div>
          
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-[1.1] mb-8 bg-clip-text text-transparent bg-gradient-to-b from-slate-900 to-slate-700 dark:from-white dark:to-slate-300">
            A beautiful, unified space for <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-sky-500 dark:from-indigo-400 dark:to-sky-400">learning</span> and <span className="bg-clip-text text-transparent bg-gradient-to-r from-sky-500 to-indigo-600 dark:from-sky-400 dark:to-indigo-400">management</span>
          </h1>

          <p className="text-slate-600 dark:text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Access assigned courses, watch high-definition lessons, download PDF worksheets, and track progress effortlessly, while administrators manage users and content.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 h-12 text-base font-semibold text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 rounded-xl transition-all shadow-lg shadow-indigo-600/10 dark:shadow-indigo-500/20"
            >
              Get Started Now
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 h-12 text-base font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl transition-all"
            >
              Sign Up as Student
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-slate-100/50 dark:bg-slate-900/30 border-t border-slate-200/40 dark:border-slate-800/40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight mb-4">
              Everything you need in one LMS
            </h2>
            <p className="text-slate-600 dark:text-slate-400">
              Seamlessly designed with dual environments optimized for students and system administrators alike.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm hover-card-trigger">
              <div className="p-3 w-fit bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl mb-6">
                <BookOpen className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Structured Course Paths</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Students access custom learning tracks, review lecture videos, read PDF materials, and log completion targets.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm hover-card-trigger">
              <div className="p-3 w-fit bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 rounded-xl mb-6">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Administrative Control</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Admins add/edit/delete students and courses, upload media assets, and assign courses to specific students.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm hover-card-trigger">
              <div className="p-3 w-fit bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl mb-6">
                <CheckCircle className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Progress Tracking</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Stay updated with immediate stats. See total lesson completion ratios, continue where you left off, and read system updates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-200/50 dark:border-slate-850/50">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} NexusLMS. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-slate-500">
            <span className="hover:text-indigo-500 cursor-pointer">Terms of Service</span>
            <span className="hover:text-indigo-500 cursor-pointer">Privacy Policy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
