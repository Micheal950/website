'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { API_URL, BASE_URL } from '@/config';
import { 
  BookOpen, Plus, Edit2, Trash2, ArrowRight, 
  Upload, X, Check, AlertCircle, Play 
} from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description: string;
  image: string | null;
  createdAt: string;
  _count?: {
    lessons: number;
  };
}

interface StudentCourse {
  id: string;
  title: string;
  description: string;
  image: string | null;
  assignedAt: string;
  totalLessons: number;
  completedCount: number;
  progressPercent: number;
}

export default function CourseCatalog() {
  const { user, token } = useAuth();
  const [adminCourses, setAdminCourses] = useState<Course[]>([]);
  const [studentCourses, setStudentCourses] = useState<StudentCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  // Form states
  const [courseForm, setCourseForm] = useState({ title: '', description: '', image: '' });
  const [uploading, setUploading] = useState(false);

  const loadCourses = async () => {
    if (!token || !user) return;
    setLoading(true);
    setError('');
    try {
      if (user.role === 'ADMIN') {
        const res = await fetch(`${API_URL}/admin/courses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.status === 'success') {
          setAdminCourses(data.data || []);
        } else {
          setError(data.message || 'Failed to load courses.');
        }
      } else {
        const res = await fetch(`${API_URL}/student/courses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.status === 'success') {
          setStudentCourses(data.data || []);
        } else {
          setError(data.message || 'Failed to load assigned courses.');
        }
      }
    } catch (err) {
      console.error(err);
      setError('Connection failed. Server may be offline.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [token, user]);

  // Image Upload Handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    setUploading(true);
    setError('');
    
    const formData = new FormData();
    formData.append('course', file);

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setCourseForm(prev => ({ ...prev, image: data.url }));
        setSuccess('Course image uploaded successfully.');
      } else {
        setError(data.message || 'Image upload failed.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to image upload endpoint.');
    } finally {
      setUploading(false);
    }
  };

  // Submit Operations
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title || !courseForm.description) return;

    try {
      const res = await fetch(`${API_URL}/admin/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(courseForm)
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Course created successfully.');
        setShowAddModal(false);
        setCourseForm({ title: '', description: '', image: '' });
        loadCourses();
      } else {
        setError(data.message || 'Failed to create course.');
      }
    } catch (err) {
      console.error(err);
      setError('Server response timeout.');
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;

    try {
      const res = await fetch(`${API_URL}/admin/courses/${activeCourse.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(courseForm)
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Course updated successfully.');
        setShowEditModal(false);
        setActiveCourse(null);
        setCourseForm({ title: '', description: '', image: '' });
        loadCourses();
      } else {
        setError(data.message || 'Failed to update course.');
      }
    } catch (err) {
      console.error(err);
      setError('Server response timeout.');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course? All lessons belonging to it will also be deleted. This cannot be undone.')) return;
    try {
      const res = await fetch(`${API_URL}/admin/courses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Course deleted successfully.');
        loadCourses();
      } else {
        setError(data.message || 'Failed to delete course.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure.');
    }
  };

  const openEditModal = (course: Course) => {
    setActiveCourse(course);
    setCourseForm({
      title: course.title,
      description: course.description,
      image: course.image || ''
    });
    setShowEditModal(true);
  };

  // Autohide notifications
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(''), 4500);
      return () => clearTimeout(t);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(t);
    }
  }, [error]);

  return (
    <div className="space-y-6">

      {/* Notifications */}
      {success && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-emerald-50 dark:bg-emerald-950 border border-emerald-250 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-xl animate-fade-in text-sm font-semibold">
          <Check className="h-5 w-5" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-rose-50 dark:bg-rose-950 border border-rose-250 dark:border-rose-900 text-rose-600 dark:text-rose-400 rounded-2xl shadow-xl animate-fade-in text-sm font-semibold">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {user?.role === 'ADMIN' ? 'Course Catalog Directory' : 'My Assigned Courses'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'ADMIN' 
              ? 'Create, edit, or delete student curriculum paths and course directories.' 
              : 'Keep track of lessons watch percentages and complete lessons tracks.'}
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <button
            onClick={() => {
              setCourseForm({ title: '', description: '', image: '' });
              setShowAddModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 h-11 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold rounded-2xl shadow-md cursor-pointer transition-all"
          >
            <Plus className="h-5 w-5" />
            Create Course
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-12 text-center">
          <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-400 mt-4 animate-pulse">Synchronizing curriculum catalog...</p>
        </div>
      ) : user?.role === 'ADMIN' ? (
        // ==================== ADMIN GRID ====================
        adminCourses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-12 text-center space-y-3">
            <BookOpen className="h-12 w-12 text-slate-350 mx-auto" />
            <h4 className="text-base font-bold">No courses available</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">Create a study program by clicking the &apos;Create Course&apos; button above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {adminCourses.map((course) => {
              const image = course.image ? `${BASE_URL}${course.image}` : null;
              return (
                <div key={course.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between hover-card-trigger">
                  <div>
                    {image ? (
                      <img src={image} alt={course.title} className="h-44 w-full object-cover" />
                    ) : (
                      <div className="h-44 w-full bg-gradient-to-br from-indigo-500/10 to-sky-500/10 dark:from-indigo-950/20 dark:to-sky-950/20 flex items-center justify-center text-indigo-500/80 border-b border-slate-100 dark:border-slate-850">
                        <BookOpen className="h-14 w-14" />
                      </div>
                    )}
                    <div className="p-6">
                      <h4 className="text-base font-bold leading-snug line-clamp-1">{course.title}</h4>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2">{course.description}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-0 border-t border-slate-100 dark:border-slate-850/60 mt-4 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {course._count?.lessons || 0} Lessons
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditModal(course)}
                        title="Edit Course details"
                        className="p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        title="Delete Course"
                        className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/dashboard/courses/${course.id}`}
                        className="inline-flex items-center justify-center gap-1 px-3.5 h-8 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-xl transition"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        // ==================== STUDENT GRID ====================
        studentCourses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-12 text-center space-y-3">
            <BookOpen className="h-12 w-12 text-slate-350 mx-auto" />
            <h4 className="text-base font-bold">No assigned courses</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">You currently do not have any curriculum assigned. Reach out to the Administrator team for support.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {studentCourses.map((track) => {
              const image = track.image ? `${BASE_URL}${track.image}` : null;
              return (
                <div key={track.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between hover-card-trigger">
                  <div>
                    {image ? (
                      <img src={image} alt={track.title} className="h-44 w-full object-cover" />
                    ) : (
                      <div className="h-44 w-full bg-gradient-to-br from-indigo-500/10 to-sky-500/10 dark:from-indigo-950/20 dark:to-sky-950/20 flex items-center justify-center text-indigo-500/80 border-b border-slate-100 dark:border-slate-850">
                        <BookOpen className="h-14 w-14" />
                      </div>
                    )}
                    <div className="p-6">
                      <h4 className="text-base font-bold leading-snug line-clamp-1">{track.title}</h4>
                      <p className="text-xs text-slate-505 dark:text-slate-400 mt-2 line-clamp-2">{track.description}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-0 border-t border-slate-100 dark:border-slate-850/60 mt-4">
                    {/* Progress tracking */}
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-400 uppercase tracking-wider">Progress</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{track.progressPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-indigo-650 dark:bg-indigo-500 h-full rounded-full transition-all duration-300" style={{ width: `${track.progressPercent}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
                        <span className="flex items-center gap-1"><Play className="h-3 w-3" />{track.completedCount} / {track.totalLessons} completed</span>
                      </div>
                    </div>

                    <Link
                      href={`/dashboard/courses/${track.id}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 h-9.5 border border-indigo-600/35 hover:border-indigo-600 dark:border-indigo-500/40 dark:hover:border-indigo-400 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-xl mt-5 transition"
                    >
                      View Syllabus & Lessons
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* ==================== CREATE COURSE MODAL ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md animate-fade-in">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-lg font-bold">Create Study Course</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="Intro to Web Architecture"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Outline the goals, prerequisites, and general overview of this study program."
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition resize-none"
                />
              </div>

              {/* Course image upload */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Course Cover Image (Optional)</label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-650 hover:bg-slate-200 dark:text-slate-350 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold cursor-pointer border border-slate-200/50 dark:border-slate-800/50">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading...' : 'Choose File'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                  {courseForm.image && (
                    <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 shrink-0">
                      <Check className="h-3.5 w-3.5" /> Uploaded
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center h-11 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold rounded-2xl shadow-md cursor-pointer mt-2"
              >
                Publish Course
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT COURSE MODAL ==================== */}
      {showEditModal && activeCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md animate-fade-in">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-lg font-bold">Edit Course Details</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Course Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
                <textarea
                  required
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Course Cover Image</label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-650 hover:bg-slate-200 dark:text-slate-350 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold cursor-pointer border border-slate-200/50 dark:border-slate-800/50">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading...' : 'Choose File'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                  {courseForm.image && (
                    <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 shrink-0">
                      <Check className="h-3.5 w-3.5" /> Uploaded
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center h-11 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold rounded-2xl shadow-md cursor-pointer mt-2"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
