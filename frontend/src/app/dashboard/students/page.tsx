'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { API_URL, BASE_URL } from '@/config';
import { 
  Search, UserPlus, Edit2, Trash2, BookOpen, 
  X, Check, AlertCircle, Plus, ChevronLeft, ChevronRight 
} from 'lucide-react';

interface Course {
  id: string;
  title: string;
}

interface AssignedCourse {
  id: string;
  courseId: string;
  course: Course;
}

interface Student {
  id: string;
  fullName: string;
  email: string;
  username: string;
  phone: string | null;
  profilePicture: string | null;
  createdAt: string;
  assignedCourses: AssignedCourse[];
}

export default function StudentManagement() {
  const { token, user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Search & Pagination states
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);

  // Add Form state
  const [addForm, setAddForm] = useState({ fullName: '', email: '', username: '', password: '', phone: '' });
  // Edit Form state
  const [editForm, setEditForm] = useState({ fullName: '', email: '', phone: '' });
  // Assign Course dropdown state
  const [selectedCourseId, setSelectedCourseId] = useState('');

  // Protect client route
  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      window.location.href = '/dashboard';
    }
  }, [user]);

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Students
      const studentsRes = await fetch(
        `${API_URL}/admin/students?search=${encodeURIComponent(search)}&courseId=${filterCourse}&page=${page}&limit=10`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const studentsData = await studentsRes.json();
      if (studentsRes.ok && studentsData.status === 'success') {
        setStudents(studentsData.data.students);
        setTotalPages(studentsData.data.pagination.pages || 1);
      } else {
        setError(studentsData.message || 'Failed to fetch students.');
      }

      // 2. Fetch Courses (for filter dropdown and assignment)
      const coursesRes = await fetch(`${API_URL}/admin/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const coursesData = await coursesRes.json();
      if (coursesRes.ok && coursesData.status === 'success') {
        setCourses(coursesData.data || []);
      }
    } catch (err) {
      console.error(err);
      setError('Connection error. Server may be down.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token, search, filterCourse, page]);

  // Handle Search Input Change (Reset to Page 1)
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterCourse(e.target.value);
    setPage(1);
  };

  // CRUD Operations
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.fullName || !addForm.email || !addForm.username || !addForm.password) {
      setError('Required fields missing.');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/admin/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...addForm,
          phone: addForm.phone || null
        })
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Student account created successfully!');
        setShowAddModal(false);
        setAddForm({ fullName: '', email: '', username: '', password: '', phone: '' });
        loadData();
      } else {
        setError(data.message || 'Error creating student.');
      }
    } catch (err) {
      console.error(err);
      setError('Server response timeout.');
    }
  };

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    try {
      const res = await fetch(`${API_URL}/admin/students/${activeStudent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...editForm,
          phone: editForm.phone || null
        })
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Student account updated.');
        setShowEditModal(false);
        loadData();
      } else {
        setError(data.message || 'Error updating student.');
      }
    } catch (err) {
      console.error(err);
      setError('Server timeout.');
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this student account? This action is permanent.')) return;
    try {
      const res = await fetch(`${API_URL}/admin/students/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Student account deleted.');
        loadData();
      } else {
        setError(data.message || 'Error deleting student.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure.');
    }
  };

  // Course Assignment
  const handleAssignCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !selectedCourseId) return;

    try {
      const res = await fetch(`${API_URL}/admin/students/${activeStudent.id}/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ courseId: selectedCourseId })
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Course assigned to student.');
        setSelectedCourseId('');
        // Refresh active student's courses list in the modal
        const refreshedStudent = await fetchStudentDetail(activeStudent.id);
        if (refreshedStudent) setActiveStudent(refreshedStudent);
        loadData();
      } else {
        setError(data.message || 'Error assigning course.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection timeout.');
    }
  };

  const handleRemoveCourse = async (courseId: string) => {
    if (!activeStudent) return;
    try {
      const res = await fetch(`${API_URL}/admin/students/${activeStudent.id}/courses/${courseId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setSuccess('Course assignment removed.');
        // Refresh active student's courses in the modal
        const refreshedStudent = await fetchStudentDetail(activeStudent.id);
        if (refreshedStudent) setActiveStudent(refreshedStudent);
        loadData();
      } else {
        setError(data.message || 'Error removing assignment.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure.');
    }
  };

  const fetchStudentDetail = async (id: string): Promise<Student | null> => {
    // Helper to find the student in current list
    const found = students.find(s => s.id === id);
    if (!found) return null;
    try {
      // Re-fetch list to sync details
      const res = await fetch(`${API_URL}/admin/students?search=${encodeURIComponent(found.username)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        return data.data.students.find((s: Student) => s.id === id) || null;
      }
    } catch (err) {
      console.error(err);
    }
    return found;
  };

  const openEditModal = (student: Student) => {
    setActiveStudent(student);
    setEditForm({ fullName: student.fullName, email: student.email, phone: student.phone || '' });
    setShowEditModal(true);
  };

  const openAssignModal = (student: Student) => {
    setActiveStudent(student);
    setShowAssignModal(true);
  };

  // Close notifications
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(''), 4000);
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
      
      {/* Toast Notification */}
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

      {/* Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Student Accounts Directory</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            CRUD admin panel for managing student profiles and curriculum assignments.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-5 h-11 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold rounded-2xl shadow-md cursor-pointer transition-all"
        >
          <UserPlus className="h-5 w-5" />
          Add Student
        </button>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm">
        <div className="sm:col-span-2 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4.5 w-4.5" />
          </div>
          <input
            type="text"
            placeholder="Search students by name, email, or username..."
            value={search}
            onChange={handleSearchChange}
            className="block w-full pl-10 pr-4 h-11 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all dark:placeholder-slate-650"
          />
        </div>

        <div>
          <select
            value={filterCourse}
            onChange={handleFilterChange}
            className="block w-full px-4 h-11 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-500"
          >
            <option value="">Filter by Assigned Course...</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table view */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-3xl p-12 text-center">
          <div className="h-10 w-10 border-4 border-indigo-550 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-400 mt-4">Syncing database registers...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-3xl p-12 text-center space-y-2">
          <AlertCircle className="h-12 w-12 text-slate-350 mx-auto" />
          <h4 className="text-base font-bold">No students found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">Try revising search criteria, removing assigned course filters, or create a new student account.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-450 uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none">
                  <th className="py-4 px-6">Name / Details</th>
                  <th className="py-4 px-6">Username</th>
                  <th className="py-4 px-6">Phone</th>
                  <th className="py-4 px-6">Assigned Courses</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {students.map((student) => {
                  const avatar = student.profilePicture ? `${BASE_URL}${student.profilePicture}` : null;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/30 transition-colors">
                      <td className="py-4.5 px-6">
                        <div className="flex items-center gap-3">
                          {avatar ? (
                            <img src={avatar} alt="Profile" className="h-10 w-10 rounded-full object-cover ring-2 ring-indigo-500/10" />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                              {student.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold leading-tight">{student.fullName}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4.5 px-6 text-sm text-slate-550 font-medium dark:text-slate-350">
                        @{student.username}
                      </td>
                      <td className="py-4.5 px-6 text-sm text-slate-550 dark:text-slate-400">
                        {student.phone || <span className="text-slate-300 dark:text-slate-700">None</span>}
                      </td>
                      <td className="py-4.5 px-6">
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {student.assignedCourses.map(item => (
                            <span 
                              key={item.id} 
                              className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 border border-slate-200/20 dark:border-slate-700/25 rounded-md"
                            >
                              {item.course.title}
                            </span>
                          ))}
                          {student.assignedCourses.length === 0 && (
                            <span className="text-xs text-slate-350 italic">Unassigned</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4.5 px-6">
                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            onClick={() => openAssignModal(student)}
                            title="Manage Assigned Courses"
                            className="p-2 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40 rounded-xl transition cursor-pointer"
                          >
                            <BookOpen className="h-4.5 w-4.5" />
                          </button>
                          <button
                            onClick={() => openEditModal(student)}
                            title="Edit Student Info"
                            className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 rounded-xl transition cursor-pointer"
                          >
                            <Edit2 className="h-4.5 w-4.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.id)}
                            title="Delete Student"
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition cursor-pointer"
                          >
                            <Trash2 className="h-4.5 w-4.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between">
              <span className="text-xs text-slate-450 text-slate-500">
                Page <strong>{page}</strong> of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-55 hover:bg-slate-50 dark:hover:bg-slate-850 transition cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-55 hover:bg-slate-50 dark:hover:bg-slate-850 transition cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== ADD STUDENT MODAL ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md animate-fade-in">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-lg font-bold">Register Student Account</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Student Name"
                  value={addForm.fullName}
                  onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-505 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="student@example.com"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-505 focus:border-indigo-500 transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    placeholder="student123"
                    value={addForm.username}
                    onChange={(e) => setAddForm({ ...addForm, username: e.target.value })}
                    className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 focus:border-indigo-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    placeholder="555-0100"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                    className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Set Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-550 focus:border-indigo-500 transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center h-11 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold rounded-2xl shadow-md cursor-pointer mt-2"
              >
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT STUDENT MODAL ==================== */}
      {showEditModal && activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md animate-fade-in">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-lg font-bold">Edit Student Details</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditStudent} className="space-y-4">
              <div>
                <p className="text-xs text-slate-400 mb-4 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200/20">
                  Editing profile data for student <strong>@{activeStudent.username}</strong>
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="block w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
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

      {/* ==================== MANAGE ASSIGNMENTS MODAL ==================== */}
      {showAssignModal && activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setShowAssignModal(false)} />
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-lg animate-fade-in flex flex-col max-h-[90vh]">
            
            <div className="flex justify-between items-start mb-4 shrink-0">
              <div>
                <h3 className="text-lg font-bold">Course Assignments</h3>
                <p className="text-xs text-slate-500 mt-0.5">Manage study tracks allocated to <strong>{activeStudent.fullName}</strong> (@{activeStudent.username})</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick allocation form */}
            <form onSubmit={handleAssignCourse} className="flex gap-2 mb-6 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shrink-0">
              <select
                required
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="block flex-1 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-650"
              >
                <option value="">Choose Course to Assign...</option>
                {courses
                  // Filter out courses that are already assigned
                  .filter(c => !activeStudent.assignedCourses.some(ac => ac.courseId === c.id))
                  .map(course => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
              </select>
              <button
                type="submit"
                disabled={!selectedCourseId}
                className="inline-flex items-center justify-center gap-1.5 px-4 h-10 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-40 transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Assign
              </button>
            </form>

            {/* List of assigned courses */}
            <div className="flex-1 overflow-y-auto min-h-[150px] pr-1 space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Currently Assigned Courses ({activeStudent.assignedCourses.length})</h4>
              {activeStudent.assignedCourses.length === 0 ? (
                <p className="text-sm text-slate-400 italic py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  No courses assigned to this student yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeStudent.assignedCourses.map((item) => (
                    <div 
                      key={item.id} 
                      className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl"
                    >
                      <span className="text-sm font-semibold truncate pr-4">{item.course.title}</span>
                      <button
                        onClick={() => handleRemoveCourse(item.courseId)}
                        className="inline-flex items-center justify-center p-2 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded-xl hover:text-rose-600 transition shrink-0 cursor-pointer"
                        title="Remove Assignment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end shrink-0">
              <button
                onClick={() => setShowAssignModal(false)}
                className="px-5 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
              >
                Close Panel
              </button>
            </div>
            
          </div>
        </div>
      )}

    </div>
  );
}
