'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { API_URL, BASE_URL } from '@/config';
import { 
  Users, BookOpen, Film, FolderOpen, 
  Megaphone, Clock, Calendar, CheckCircle2, ArrowRight, Play 
} from 'lucide-react';

interface StudentStats {
  id: string;
  title: string;
  description: string;
  image: string | null;
  assignedAt: string;
  totalLessons: number;
  completedCount: number;
  progressPercent: number;
}

interface AdminStats {
  totalStudents: number;
  totalCourses: number;
  totalLessons: number;
  totalFiles: number;
  latestStudents: Array<{
    id: string;
    fullName: string;
    email: string;
    username: string;
    createdAt: string;
    profilePicture: string | null;
  }>;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export default function Dashboard() {
  const { user, token } = useAuth();
  const [adminData, setAdminData] = useState<AdminStats | null>(null);
  const [studentCourses, setStudentCourses] = useState<StudentStats[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !token) return;

    const loadDashboardData = async () => {
      setLoading(true);
      setError('');
      try {
        if (user.role === 'ADMIN') {
          // Fetch Admin stats
          const res = await fetch(`${API_URL}/admin/stats`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok && data.status === 'success') {
            setAdminData(data.data);
          } else {
            setError(data.message || 'Failed to load stats');
          }
        } else {
          // Fetch Student assigned courses
          const coursesRes = await fetch(`${API_URL}/student/courses`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const coursesData = await coursesRes.json();
          if (coursesRes.ok && coursesData.status === 'success') {
            setStudentCourses(coursesData.data);
          } else {
            setError(coursesData.message || 'Failed to load courses');
          }

          // Fetch student announcements
          const annRes = await fetch(`${API_URL}/student/announcements`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const annData = await annRes.json();
          if (annRes.ok && annData.status === 'success') {
            setAnnouncements(annData.data);
          }
        }
      } catch (err) {
        console.error(err);
        setError('Error connecting to the API server.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user, token]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-48 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-2xl text-rose-600 dark:text-rose-400">
        <p className="font-bold">Error Loading Dashboard</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (user?.role === 'ADMIN' && adminData) {
    // ==================== ADMIN VIEW ====================
    const statCards = [
      { name: 'Total Students', value: adminData.totalStudents, icon: Users, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40' },
      { name: 'Active Courses', value: adminData.totalCourses, icon: BookOpen, color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40' },
      { name: 'Total Lessons', value: adminData.totalLessons, icon: Film, color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40' },
      { name: 'Uploaded Assets', value: adminData.totalFiles, icon: FolderOpen, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
    ];

    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">System Statistics</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            General overview of the Student LMS database models and resource folders.
          </p>
        </div>

        {/* Grid Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.name} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm hover-card-trigger">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{card.name}</p>
                    <h3 className="text-3xl font-extrabold tracking-tight mt-2">{card.value}</h3>
                  </div>
                  <div className={`p-3 rounded-xl ${card.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lower layout: Recent registers & system summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-bold tracking-tight mb-5">Latest Registered Students</h3>
            {adminData.latestStudents.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center">
                No students registered yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-850">
                {adminData.latestStudents.map((student) => {
                  const avatar = student.profilePicture 
                    ? `${BASE_URL}${student.profilePicture}` 
                    : null;
                  return (
                    <div key={student.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        {avatar ? (
                          <img src={avatar} alt="Avatar" className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                            {student.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold leading-tight">{student.fullName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">@{student.username} &bull; {student.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1.5 justify-end">
                          <Calendar className="h-3 w-3" />
                          {new Date(student.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Tasks */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold tracking-tight mb-5">Administrative Tasks</h3>
              <div className="space-y-3">
                <Link
                  href="/dashboard/students"
                  className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl hover:border-indigo-500/50 hover:bg-indigo-50/10 transition-all group"
                >
                  <span className="text-sm font-semibold">Manage Student Accounts</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-500 transition-all" />
                </Link>
                <Link
                  href="/dashboard/courses"
                  className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl hover:border-indigo-500/50 hover:bg-indigo-50/10 transition-all group"
                >
                  <span className="text-sm font-semibold">Manage Courses & Lessons</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-500 transition-all" />
                </Link>
                <Link
                  href="/dashboard/announcements"
                  className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/40 dark:border-slate-800/40 rounded-2xl hover:border-indigo-500/50 hover:bg-indigo-50/10 transition-all group"
                >
                  <span className="text-sm font-semibold">Publish System Notices</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-indigo-500 transition-all" />
                </Link>
              </div>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 leading-normal">
              Need assistance? Refer to system architecture documentation or run data maintenance logs.
            </div>
          </div>
        </div>
      </div>
    );
  } else {
    // ==================== STUDENT VIEW ====================
    return (
      <div className="space-y-8">
        {/* Welcome message */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-indigo-600 to-indigo-700 dark:from-indigo-950/40 dark:to-slate-900 border border-indigo-500/10 rounded-3xl text-white">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Welcome, {user?.fullName}!</h2>
            <p className="text-sm text-indigo-150 text-slate-200 dark:text-slate-400 mt-1 max-w-xl">
              Track your completion milestones, watch lecture tutorials, and view notifications.
            </p>
          </div>
          <Link
            href="/dashboard/courses"
            className="px-5 py-2.5 bg-white text-indigo-600 dark:bg-indigo-500 dark:text-white hover:bg-indigo-50 dark:hover:bg-indigo-650 transition rounded-2xl text-sm font-bold shadow-sm"
          >
            Explore Catalog
          </Link>
        </div>

        {/* Split grid: Assigned courses & latest announcements */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left panel: assigned courses */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-xl font-extrabold tracking-tight flex items-center gap-2.5">
              <CheckCircle2 className="h-5.5 w-5.5 text-indigo-500" />
              Assigned Course Track
            </h3>

            {studentCourses.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-250 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 text-center space-y-3">
                <BookOpen className="h-10 w-10 text-slate-350 mx-auto" />
                <p className="text-sm font-semibold text-slate-500">No courses assigned to you yet</p>
                <p className="text-xs text-slate-450 text-slate-400">Ask your Administrator to assign your courses to your student account.</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-6">
                {studentCourses.map((track) => {
                  const courseImg = track.image 
                    ? `${BASE_URL}${track.image}` 
                    : null;
                  return (
                    <div key={track.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between hover-card-trigger">
                      <div>
                        {/* Image header */}
                        {courseImg ? (
                          <img src={courseImg} alt={track.title} className="h-40 w-full object-cover" />
                        ) : (
                          <div className="h-40 w-full bg-gradient-to-br from-indigo-500/20 to-sky-500/20 dark:from-indigo-950/40 dark:to-sky-950/40 flex items-center justify-center text-indigo-500 border-b border-slate-100 dark:border-slate-850">
                            <BookOpen className="h-12 w-12" />
                          </div>
                        )}
                        {/* Metadata */}
                        <div className="p-6">
                          <h4 className="text-base font-bold leading-snug line-clamp-2">{track.title}</h4>
                          <p className="text-xs text-slate-500 mt-2 line-clamp-2">{track.description}</p>
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-0 border-t border-slate-100 dark:border-slate-850/60 mt-4">
                        {/* Progress */}
                        <div className="mt-4 space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-slate-400 uppercase tracking-wider">Progress</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">{track.progressPercent}%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full transition-all duration-300" style={{ width: `${track.progressPercent}%` }} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              <Play className="h-3 w-3" />
                              {track.completedCount} / {track.totalLessons} lessons
                            </span>
                          </div>
                        </div>

                        {/* Continue Button */}
                        <Link
                          href={`/dashboard/courses/${track.id}`}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 h-10 border border-indigo-600/35 hover:border-indigo-600 dark:border-indigo-500/40 dark:hover:border-indigo-400 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-xl mt-4 transition-all"
                        >
                          Continue Learning
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right panel: announcements */}
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Megaphone className="h-5.5 w-5.5 text-indigo-500" />
              Latest Announcements
            </h3>

            {announcements.length === 0 ? (
              <div className="p-6 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl bg-white dark:bg-slate-900 text-center text-slate-500 text-sm">
                No system announcements posted.
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.slice(0, 3).map((ann) => (
                  <div key={ann.id} className="p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold line-clamp-1">{ann.title}</h4>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {new Date(ann.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                      {ann.content}
                    </p>
                  </div>
                ))}
                
                {announcements.length > 3 && (
                  <Link
                    href="/dashboard/announcements"
                    className="flex justify-center text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    View All Announcements
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}
