import { ACADEMIC_COURSES, academicCourseOption } from './academicCourses.js';
import { requestJson, requireRecord } from './api.js';
import { passwordError, PASSWORD_HINT } from './validation.js';
import { matchesSearchFields } from './searchUtils.js';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { DEFAULT_ADMIN_AVATAR, DEFAULT_STUDENT_AVATAR } from './defaultAvatar.js';
import { INITIAL_CERTIFICATES, generateCertificateSVG } from './defaultCertificates.js';
import './styles.css';
import { CourseAdminStudio } from './CourseAdminStudio.jsx';
import { CareerAdminStudio } from './CareerAdminStudio.jsx';
import {
  Pencil,
  Trash2,
  Plus,
  X,
  Check,
  Lock,
  Search,
  ShieldCheck,
  AlertTriangle,
  UserPlus,
  ExternalLink,
  BookOpen,
  Trophy,
  Briefcase,
  Building2,
  Users,
  Calendar,
  Clock,
  Award,
  Download,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldAlert,
  FileText,
  Filter,
  Upload,
  FileSpreadsheet,
  Phone,
  Mail,
  GraduationCap,
  ArrowRight,
  User,
  Image as ImageIcon
} from 'lucide-react';

// Helper: Format date for admin views
function formatAdminDate(val) {
  if (!val) return '31 Dec 2026';
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  } catch (e) {}
  return String(val);
}

// Helper: Format date and time for admin engagement tracking
function formatAdminDateTime(val) {
  if (!val) return '—';
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
  } catch (e) {}
  return String(val);
}

// =========================================================================
// HELPER: Check if account is Root/Main Administrator
// =========================================================================
export function isMainAdminAccount(account) {
  if (!account) return false;
  const email = (account.email || '').trim().toLowerCase();
  const id = (account.id || '').trim().toLowerCase();
  return (
    email === 'jatp22316@gmail.com' ||
    email === 'admin@podar.edu' ||
    id === 'admin-jatp-main' ||
    id === 'admin-podar-root' ||
    id === 'admin-root'
  );
}

// =========================================================================
// MODULE PERMISSIONS CONFIGURATION
// =========================================================================
export const PERMISSION_MODULES = [
  { key: 'manage_students', label: 'Students' },
  { key: 'manage_courses', label: 'Courses' },
  { key: 'manage_certificates', label: 'Certificates' },
  { key: 'manage_opportunities', label: 'Opportunities' },
  { key: 'manage_internships', label: 'Internships' },
  { key: 'manage_placements', label: 'Placements' },
  { key: 'manage_admins', label: 'Admins' }
];

if (typeof window !== 'undefined') {
  window.isMainAdminAccount = isMainAdminAccount;
  window.PERMISSION_MODULES = PERMISSION_MODULES;
}
if (typeof globalThis !== 'undefined') {
  globalThis.isMainAdminAccount = isMainAdminAccount;
  globalThis.PERMISSION_MODULES = PERMISSION_MODULES;
}

// ========================================================
// 1. ADMIN MANAGE COURSES (Minimal Design with Edit & Delete)
// ========================================================
export function AdminCoursesView({ state, setState, notify, navigate }) {
  return <CourseAdminStudio state={state} setState={setState} notify={notify} navigate={navigate} />;
  const courses = state?.courses || [];
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [activeCourse, setActiveCourse] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Student clicks & engagement tracking modal state
  const [clicksModalCourse, setClicksModalCourse] = useState(null);
  const [clicksData, setClicksData] = useState({ clicks: [], notClicked: [], totalClicked: 0, totalStudents: 0 });
  const [loadingClicks, setLoadingClicks] = useState(false);
  const [clicksSearch, setClicksSearch] = useState('');
  const [clicksStatusFilter, setClicksStatusFilter] = useState('all'); // 'all' | 'clicked' | 'not_clicked'
  const [clicksDeptFilter, setClicksDeptFilter] = useState('all');

  // Form Fields
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [url, setUrl] = useState('');
  const [targetCourse, setTargetCourse] = useState('All');
  const [validTill, setValidTill] = useState('2026-12-31');
  const [description, setDescription] = useState('');
  const [bannerImg, setBannerImg] = useState('');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerInputMode, setBannerInputMode] = useState('file'); // 'file' | 'url'
  const fileInputRef = useRef(null);

  // Sync courses dynamically from MySQL/API on mount
  useEffect(() => {
    fetch('/api/programs')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (Array.isArray(data) && setState) {
          setState(prev => {
            const map = new Map();
            data.forEach(p => {
              const item = {
                id: p.id,
                title: p.title,
                provider: p.issuer || p.provider || 'Podar Pathways',
                url: p.link || p.url || '',
                targetCourse: p.targetCourse || 'All',
                validTill: p.validTill || p.deadline || '2026-12-31',
                deadline: p.deadline || p.validTill || '2026-12-31',
                description: p.description || '',
                bannerImg: p.bannerImg || '',
                image: p.bannerImg || '',
                image_url: p.bannerImg || '',
                clickCount: p.clickCount || 0,
                clickedStudentIds: p.clickedStudentIds || [],
                createdAt: p.createdAt
              };
              map.set(p.id, { ...(map.get(p.id) || {}), ...item });
            });
            return { ...prev, courses: Array.from(map.values()) };
          });
        }
      })
      .catch(() => {});
  }, []);

  const compressBannerImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const maxDim = 1200;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          resolve(compressed);
        };
        img.onerror = () => resolve(e.target.result);
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleBannerChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify?.('Please select an image file (JPEG, PNG, WebP).');
      return;
    }
    try {
      setUploadingBanner(true);
      const dataUrl = await compressBannerImage(file);
      setBannerImg(dataUrl);
      notify?.('Course banner uploaded!');
    } catch (err) {
      notify?.('Failed to process image. Please try again.');
    } finally {
      setUploadingBanner(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const openAddModal = () => {
    setActiveCourse(null);
    setTitle('');
    setProvider('');
    setUrl('');
    setTargetCourse('All');
    setValidTill('2026-12-31');
    setDescription('');
    setBannerImg('');
    setBannerInputMode('file');
    setModalMode('add');
  };

  const openEditModal = (course) => {
    setActiveCourse(course);
    setTitle(course.title || '');
    setProvider(course.provider || '');
    setUrl(course.url || '');
    setTargetCourse(course.targetCourse || 'All');

    let vt = course.validTill || course.deadline || course.valid_till || '2026-12-31';
    try {
      const d = new Date(vt);
      if (!isNaN(d.getTime())) {
        vt = d.toISOString().split('T')[0];
      }
    } catch (e) {}
    setValidTill(vt);

    setDescription(course.description || '');
    const existingBanner = course.bannerImg || course.image || course.image_url || '';
    setBannerImg(existingBanner);
    setBannerInputMode(existingBanner.startsWith('data:') ? 'file' : (existingBanner ? 'url' : 'file'));
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveCourse(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      notify?.('Please provide course title and learning link.');
      return;
    }
    const course = {
      ...(modalMode === 'edit' ? activeCourse : {}),
      title: title.trim(),
      provider: provider.trim() || 'Curated Academic Partner',
      url: url.trim(),
      targetCourse: targetCourse || 'All',
      validTill: validTill || activeCourse?.validTill || '2026-12-31',
      description: description.trim() || activeCourse?.description || 'Curated career preparation course.',
      bannerImg: bannerImg.trim(), image: bannerImg.trim(), image_url: bannerImg.trim()
    };
    const adding = modalMode === 'add';
    if (!adding && !activeCourse) return;
    try {
      const data = await requestJson(adding ? '/api/programs' : '/api/programs/' + activeCourse.id, {
        method: adding ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...course, issuer: course.provider, link: course.url, deadline: course.validTill })
      });
      const saved = { ...course, ...requireRecord(data, 'program') };
      setState(prev => ({
        ...prev,
        courses: adding ? [saved, ...(prev.courses || [])] : (prev.courses || []).map(c => c.id === activeCourse.id ? saved : c)
      }));
      notify?.('Course "' + saved.title + '" ' + (adding ? 'added' : 'updated') + ' successfully!');
      closeModal();
    } catch (error) {
      notify?.(error.message || 'Could not save course. Please try again.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, title: cTitle } = deleteTarget;
    try {
      await requestJson('/api/programs/' + id, { method: 'DELETE' });
      setState(prev => ({ ...prev, courses: (prev.courses || []).filter(c => c.id !== id) }));
      notify?.('Course "' + cTitle + '" deleted.');
      setDeleteTarget(null);
    } catch (error) {
      notify?.(error.message || 'Could not delete course. Please try again.');
    }
  };

  const filtered = useMemo(() => {
    return courses.filter(c => {
      return !search.trim() ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        (c.provider && c.provider.toLowerCase().includes(search.toLowerCase()));
    });
  }, [courses, search]);

  const openClicksModal = async (course) => {
    setClicksModalCourse(course);
    setClicksSearch('');
    setClicksStatusFilter('all');
    setClicksDeptFilter('all');
    setLoadingClicks(true);

    try {
      let res = await fetch('/api/programs/' + encodeURIComponent(course.id) + '/clicks');
      if (!res.ok) {
        res = await fetch('/api/courses/' + encodeURIComponent(course.id) + '/clicks');
      }
      if (res.ok) {
        const json = await res.json();
        const clicks = Array.isArray(json.clicks) ? json.clicks : [];
        const notClicked = Array.isArray(json.notClicked) ? json.notClicked : [];
        setClicksData({
          clicks,
          notClicked,
          totalClicked: typeof json.totalClicked === 'number' ? json.totalClicked : clicks.length,
          totalStudents: typeof json.totalStudents === 'number' ? json.totalStudents : (clicks.length + notClicked.length)
        });
        setLoadingClicks(false);
        return;
      }
    } catch (err) {
      console.warn('API clicks fetch error, using local fallback:', err);
    }

    // Local fallback using state.students & state.courseClicks
    const allStudents = state?.students || [];
    const courseClicks = (state?.courseClicks || []).filter(c => c.programId === course.id);
    const clickedIdMap = new Map();
    courseClicks.forEach(c => {
      clickedIdMap.set(c.studentId, c.clickedAt || new Date().toISOString());
    });
    (course.clickedStudentIds || []).forEach(id => {
      if (!clickedIdMap.has(id)) clickedIdMap.set(id, new Date().toISOString());
    });

    const clicks = [];
    const notClicked = [];
    allStudents.forEach(s => {
      if (clickedIdMap.has(s.id)) {
        clicks.push({
          id: s.id,
          studentId: s.id,
          name: s.name,
          studentName: s.name,
          email: s.email,
          phone: s.phone,
          course: s.course,
          semester: s.semester,
          rollNo: s.rollNo,
          avatar: s.avatar,
          clickedAt: clickedIdMap.get(s.id)
        });
      } else {
        notClicked.push({
          id: s.id,
          studentId: s.id,
          name: s.name,
          email: s.email,
          phone: s.phone,
          course: s.course,
          semester: s.semester,
          rollNo: s.rollNo,
          avatar: s.avatar
        });
      }
    });

    setClicksData({
      clicks,
      notClicked,
      totalClicked: clicks.length,
      totalStudents: allStudents.length
    });
    setLoadingClicks(false);
  };

  const closeClicksModal = () => {
    setClicksModalCourse(null);
    setClicksData({ clicks: [], notClicked: [], totalClicked: 0, totalStudents: 0 });
  };


  const modalStudentList = useMemo(() => {
    if (!clicksModalCourse) return [];
    const clickedList = (clicksData.clicks || []).map(c => ({
      id: c.studentId || c.id,
      studentId: c.studentId || c.id,
      name: c.studentName || c.name || 'Student',
      phone: c.studentPhone || c.phone || '—',
      email: c.email || '—',
      course: c.course || '—',
      semester: c.semester || '—',
      rollNo: c.rollNo || '—',
      avatar: c.avatar || DEFAULT_STUDENT_AVATAR,
      isClicked: true,
      clickedAt: c.clickedAt
    }));

    const notClickedList = (clicksData.notClicked || []).map(s => ({
      id: s.id || s.studentId,
      studentId: s.id || s.studentId,
      name: s.name || s.studentName || 'Student',
      phone: s.phone || s.studentPhone || '—',
      email: s.email || '—',
      course: s.course || '—',
      semester: s.semester || '—',
      rollNo: s.rollNo || '—',
      avatar: s.avatar || DEFAULT_STUDENT_AVATAR,
      isClicked: false,
      clickedAt: null
    }));

    let combined = [...clickedList, ...notClickedList];

    // Status Filter
    if (clicksStatusFilter === 'clicked') {
      combined = combined.filter(s => s.isClicked);
    } else if (clicksStatusFilter === 'not_clicked') {
      combined = combined.filter(s => !s.isClicked);
    }

    // Department / Academic Program Filter
    if (clicksDeptFilter !== 'all') {
      combined = combined.filter(s => {
        return academicCourseOption(s.course) === clicksDeptFilter;
      });
    }

    // Search Filter
    if (clicksSearch.trim()) {
      const q = clicksSearch.trim().toLowerCase();
      combined = combined.filter(s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.course && s.course.toLowerCase().includes(q))
      );
    }

    return combined;
  }, [clicksModalCourse, clicksData, clicksStatusFilter, clicksDeptFilter, clicksSearch]);

  const handleExportClicks = async (course, studentList) => {
    try {
      const XLSX = await import('xlsx');
      const rows = studentList.map((s, idx) => ({
        'Sr. No': idx + 1,
        'Roll No': s.rollNo || 'N/A',
        'Student Name': s.name || s.studentName || 'Student',
        'Academic Program': s.course || 'N/A',
        'Semester': s.semester || 'N/A',
        'Email Address': s.email || 'N/A',
        'Mobile Number': s.phone || s.studentPhone || 'N/A',
        'Course Status': s.isClicked ? 'Selected / Clicked' : 'Not Clicked',
        'Engagement Date & Time': s.isClicked ? formatAdminDateTime(s.clickedAt) : 'Not Yet Clicked'
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [
        { wch: 8 },  // Sr No
        { wch: 14 }, // Roll No
        { wch: 26 }, // Name
        { wch: 22 }, // Program
        { wch: 10 }, // Semester
        { wch: 28 }, // Email
        { wch: 16 }, // Mobile
        { wch: 20 }, // Status
        { wch: 25 }  // Date & Time
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Course Engagement');
      const safeTitle = (course.title || 'Course').replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 30);
      XLSX.writeFile(wb, safeTitle + '_Engagement_List_' + new Date().toISOString().split('T')[0] + '.xlsx');
      notify?.('Course engagement report exported successfully!');
    } catch (err) {
      console.error('Export error:', err);
      notify?.('Failed to export. Please try again.');
    }
  };

  return (
    <div className="minimal-admin-container">
      {/* Minimal Header */}
      <div className="minimal-admin-header">
        <div>
          <h2 className="minimal-admin-title">Courses</h2>
          <p className="minimal-admin-subtitle">Publish and curate student courses.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="minimal-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search courses..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')}><X size={12} /></button>}
          </div>
          <button onClick={openAddModal} className="minimal-admin-btn-primary">
            <Plus size={15} /> Add Course
          </button>
        </div>
      </div>

      {/* Minimal Items List */}
      <div className="minimal-items-list">
        {filtered.length > 0 ? (
          filtered.map(course => {
            const courseBanner = course.bannerImg || course.image || course.image_url;
            return (
              <div key={course.id} className="minimal-item-row">
                <div className="minimal-item-thumb">
                  {courseBanner ? (
                    <img
                      src={courseBanner}
                      alt={course.title}
                      onError={e => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="minimal-item-thumb-fallback">
                      <BookOpen size={20} />
                    </div>
                  )}
                </div>

                <div className="minimal-item-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 className="minimal-item-title" style={{ margin: 0 }}>{course.title}</h4>
                    <span
                      className="minimal-item-clicks-badge"
                      onClick={() => openClicksModal(course)}
                      style={{ cursor: 'pointer' }}
                      title="Click to view student engagement list"
                    >
                      <Users size={12} />
                      <strong>{course.clickCount || 0}</strong> {course.clickCount === 1 ? 'Student Clicked' : 'Students Clicked'}
                    </span>
                  </div>
                  <div className="minimal-item-meta" style={{ marginTop: '4px' }}>
                    <span>{course.provider || 'Academic Partner'}</span>
                    <span>•</span>
                    <span>{course.targetCourse || 'All Programs'}</span>
                    <span>•</span>
                    <span className="minimal-item-validity-tag">
                      <Calendar size={12} />
                      Valid till: {formatAdminDate(course.validTill || course.deadline || course.valid_till || '2026-12-31')}
                    </span>
                    <span>•</span>
                    <a href={course.url} target="_blank" rel="noreferrer" className="minimal-link">
                      {course.url}
                    </a>
                  </div>
                </div>

                {/* Actions: Students Engagement / Edit / Delete */}
                <div className="minimal-item-actions">
                  <button
                    onClick={() => openClicksModal(course)}
                    className="minimal-btn-action engagement"
                    title="View students who clicked/selected this course"
                  >
                    <Users size={14} />
                    <span>Students ({course.clickCount || 0})</span>
                  </button>
                  <button
                    onClick={() => openEditModal(course)}
                    className="minimal-btn-action edit"
                    title="Edit Course"
                  >
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => setDeleteTarget(course)}
                    className="minimal-btn-action delete"
                    title="Delete Course"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="minimal-empty-state">No courses found.</div>
        )}
      </div>

      {/* Modal: Add or Edit Course */}
      {modalMode && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{modalMode === 'add' ? 'Add Course' : 'Edit Course'}</h3>
              <button className="minimal-close-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="minimal-modal-body">
                <div className="minimal-form-group">
                  <label>Course Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. React & TypeScript Masterclass"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Partner / Provider</label>
                  <input
                    type="text"
                    placeholder="e.g. Coursera / IBM / IIT Bombay NPTEL"
                    value={provider}
                    onChange={e => setProvider(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Target Academic Program</label>
                  <select value={targetCourse === 'All' ? 'All' : academicCourseOption(targetCourse)} onChange={e => setTargetCourse(e.target.value)}>
                    <option value="All">All Programs</option>
                    {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
                  </select>
                </div>
                <div className="minimal-form-group">
                  <label>Valid Till / Expiration Date *</label>
                  <input
                    type="date"
                    value={validTill}
                    onChange={e => setValidTill(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Course Learning URL *</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    required
                  />
                </div>

                {/* Course Banner Image (Upload / URL) */}
                <div className="minimal-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label style={{ margin: 0, fontWeight: 600 }}>Course Banner Image</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => setBannerInputMode('file')}
                        style={{
                          fontSize: 11,
                          padding: '3px 9px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: '1px solid #cbd5e1',
                          background: bannerInputMode === 'file' ? '#0d9488' : '#f8fafc',
                          color: bannerInputMode === 'file' ? '#fff' : '#475569',
                          fontWeight: 500
                        }}
                      >
                        Upload Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setBannerInputMode('url')}
                        style={{
                          fontSize: 11,
                          padding: '3px 9px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: '1px solid #cbd5e1',
                          background: bannerInputMode === 'url' ? '#0d9488' : '#f8fafc',
                          color: bannerInputMode === 'url' ? '#fff' : '#475569',
                          fontWeight: 500
                        }}
                      >
                        Image URL
                      </button>
                    </div>
                  </div>

                  {bannerImg ? (
                    <div className="admin-banner-preview-box">
                      <img
                        src={bannerImg}
                        alt="Course banner preview"
                        className="admin-banner-preview-img"
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                      <div className="admin-banner-preview-overlay">
                        <button
                          type="button"
                          className="admin-banner-overlay-btn"
                          onClick={() => fileInputRef.current?.click()}
                          title="Change banner image"
                        >
                          <Upload size={13} />
                          <span>Change</span>
                        </button>
                        <button
                          type="button"
                          className="admin-banner-overlay-btn danger"
                          onClick={() => setBannerImg('')}
                          title="Remove banner image"
                        >
                          <X size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : bannerInputMode === 'file' ? (
                    <div
                      className="admin-banner-dropzone"
                      onClick={() => fileInputRef.current?.click()}
                      title="Click to upload banner"
                    >
                      <div className="admin-banner-dropzone-icon">
                        <ImageIcon size={30} />
                      </div>
                      <div className="admin-banner-dropzone-title">
                        {uploadingBanner ? 'Processing image...' : 'Click to upload course banner'}
                      </div>
                      <div className="admin-banner-dropzone-hint">
                        Supports JPEG, PNG, WebP (auto-optimized for 16:9 banner)
                      </div>
                    </div>
                  ) : (
                    <div className="admin-banner-url-input">
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/... or image URL"
                        value={bannerImg}
                        onChange={e => setBannerImg(e.target.value)}
                      />
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleBannerChange}
                    style={{ display: 'none' }}
                  />
                </div>

                <div className="minimal-form-group">
                  <label>Summary</label>
                  <textarea
                    rows={3}
                    placeholder="Brief description of the course..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  {modalMode === 'add' ? 'Add Course' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Course</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>Are you sure you want to delete <strong>"{deleteTarget.title}"</strong>?</p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Course Engagement Analytics Modal */}
      {clicksModalCourse && (
        <div className="minimal-modal-backdrop">
          <div
            className="minimal-modal-dialog course-engagement-modal-dialog"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '960px', width: '95%', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}
          >
            {/* Modal Header */}
            <div className="minimal-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', background: '#f8fafc' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#0369a1', background: '#e0f2fe', padding: '2px 8px', borderRadius: '4px' }}>
                    Course Engagement & Student Selection
                  </span>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    • Program: <strong>{clicksModalCourse.targetCourse || 'All Programs'}</strong>
                  </span>
                </div>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  {clicksModalCourse.title}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                  Partner: <strong>{clicksModalCourse.provider || 'Podar Pathways'}</strong> • Link:{' '}
                  <a href={clicksModalCourse.url} target="_blank" rel="noreferrer" style={{ color: '#0284c7', textDecoration: 'underline' }}>
                    {clicksModalCourse.url}
                  </a>
                </p>
              </div>
              <button className="minimal-close-btn" onClick={closeClicksModal} title="Close Modal">
                <X size={18} />
              </button>
            </div>

            {/* Stats Cards Grid */}
            <div className="course-engagement-stats-grid">
              <div className="course-stat-card">
                <div className="course-stat-icon total">
                  <Users size={18} />
                </div>
                <div className="course-stat-info">
                  <h5>Total Enrolled Students</h5>
                  <div className="course-stat-val">{clicksData.totalStudents}</div>
                </div>
              </div>

              <div className="course-stat-card">
                <div className="course-stat-icon clicked">
                  <CheckCircle2 size={18} />
                </div>
                <div className="course-stat-info">
                  <h5>Selected / Clicked</h5>
                  <div style={{ display: 'flex', alignItems: 'baseline' }}>
                    <span className="course-stat-val" style={{ color: '#15803d' }}>{clicksData.totalClicked}</span>
                    <span className="course-stat-pct">
                      ({clicksData.totalStudents > 0 ? Math.round((clicksData.totalClicked / clicksData.totalStudents) * 100) : 0}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="course-stat-card">
                <div className="course-stat-icon pending">
                  <Clock size={18} />
                </div>
                <div className="course-stat-info">
                  <h5>Not Yet Clicked</h5>
                  <div className="course-stat-val" style={{ color: '#b45309' }}>
                    {Math.max(0, clicksData.totalStudents - clicksData.totalClicked)}
                  </div>
                </div>
              </div>
            </div>

            {/* Toolbar: Filter Tabs, Search, Department Dropdown & Excel Export */}
            <div className="course-engagement-toolbar">
              <div className="course-engagement-tabs">
                <button
                  type="button"
                  className={`course-tab-btn ${clicksStatusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setClicksStatusFilter('all')}
                >
                  All Students ({clicksData.totalStudents})
                </button>
                <button
                  type="button"
                  className={`course-tab-btn ${clicksStatusFilter === 'clicked' ? 'active' : ''}`}
                  onClick={() => setClicksStatusFilter('clicked')}
                >
                  <CheckCircle2 size={13} color="#15803d" /> Clicked ({clicksData.totalClicked})
                </button>
                <button
                  type="button"
                  className={`course-tab-btn ${clicksStatusFilter === 'not_clicked' ? 'active' : ''}`}
                  onClick={() => setClicksStatusFilter('not_clicked')}
                >
                  <Clock size={13} color="#b45309" /> Not Clicked ({Math.max(0, clicksData.totalStudents - clicksData.totalClicked)})
                </button>
              </div>

              <div className="course-engagement-filters">
                {/* Academic course filter */}
                  <select
                    value={clicksDeptFilter}
                    onChange={e => setClicksDeptFilter(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      fontSize: '12.5px',
                      color: '#374151',
                      background: '#fff'
                    }}
                  >
                    <option value="all">All Courses</option>
                    {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
                  </select>

                {/* Search box */}
                <div className="minimal-search-box" style={{ maxWidth: '220px' }}>
                  <Search size={13} />
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={clicksSearch}
                    onChange={e => setClicksSearch(e.target.value)}
                  />
                  {clicksSearch && <button onClick={() => setClicksSearch('')}><X size={11} /></button>}
                </div>

                {/* Export Button */}
                <button
                  type="button"
                  onClick={() => handleExportClicks(clicksModalCourse, modalStudentList)}
                  className="minimal-btn-action"
                  style={{ background: '#059669', color: '#fff', border: 'none', padding: '6px 12px' }}
                  title="Export current view to Excel (.xlsx)"
                >
                  <Download size={13} />
                  <span>Export Excel</span>
                </button>
              </div>
            </div>

            {/* Table of Students */}
            <div className="course-engagement-table-container">
              {loadingClicks ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontSize: '13.5px' }}>
                  Loading student course engagement data...
                </div>
              ) : modalStudentList.length > 0 ? (
                <table className="course-engagement-table">
                  <thead>
                    <tr>
                      <th style={{ width: '35%' }}>Student</th>
                      <th style={{ width: '20%' }}>Program / Semester</th>
                      <th style={{ width: '25%' }}>Contact</th>
                      <th style={{ width: '20%' }}>Engagement Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modalStudentList.map(s => (
                      <tr key={s.id}>
                        <td>
                          <div className="engagement-student-cell">
                            <ProfileAvatar
                              src={s.avatar || DEFAULT_STUDENT_AVATAR}
                              name={s.name}
                              alt={s.name}
                              className="engagement-student-avatar"
                              style={{ width: '36px', height: '36px' }}
                            />
                            <div>
                              <div className="engagement-student-name">{s.name}</div>
                              <div className="engagement-student-roll">{s.rollNo || 'No Roll No'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#334155' }}>{s.course || '—'}</div>
                          <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                            {s.semester ? `Semester ${s.semester}` : '—'}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Mail size={12} color="#64748b" />
                            <span style={{ color: '#334155' }}>{s.email || '—'}</span>
                          </div>
                          {s.phone && (
                            <div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                              <Phone size={12} color="#64748b" />
                              <span style={{ color: '#64748b' }}>{s.phone}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          {s.isClicked ? (
                            <div>
                              <span className="engagement-badge-clicked">
                                <CheckCircle2 size={12} />
                                Selected / Clicked
                              </span>
                              <div className="engagement-timestamp">
                                <Clock size={11} />
                                {formatAdminDateTime(s.clickedAt)}
                              </div>
                            </div>
                          ) : (
                            <span className="engagement-badge-unclicked">
                              <Clock size={12} />
                              Not Clicked
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: '50px 20px', textAlign: 'center', color: '#64748b' }}>
                  <Users size={32} style={{ margin: '0 auto 8px', color: '#94a3b8', display: 'block' }} />
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '14px', color: '#475569' }}>
                    No students match the current filter
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#94a3b8' }}>
                    Try clearing your search or switching filter tabs.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="minimal-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Showing <strong>{modalStudentList.length}</strong> of <strong>{clicksData.totalStudents}</strong> students
              </div>
              <button type="button" className="minimal-btn-secondary" onClick={closeClicksModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
export function AdminOpportunitiesView({ state, setState, notify, navigate }) {
  return <CareerAdminStudio kind="opportunities" state={state} setState={setState} notify={notify} />;
  const opps = state?.opportunities || [];
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [activeOpp, setActiveOpp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [category, setCategory] = useState('hackathon');
  const [prize, setPrize] = useState('');
  const [deadline, setDeadline] = useState('');
  const [mode, setMode] = useState('Campus (Hybrid)');
  const [team, setTeam] = useState('1–4 Members');
  const [summary, setSummary] = useState('');
  const [image, setImage] = useState('');

  const openAddModal = () => {
    setActiveOpp(null);
    setTitle('');
    setOrganizer('');
    setCategory('hackathon');
    setPrize('');
    setDeadline('');
    setMode('Campus (Hybrid)');
    setTeam('1–4 Members');
    setSummary('');
    setImage('');
    setModalMode('add');
  };

  const openEditModal = (opp) => {
    setActiveOpp(opp);
    setTitle(opp.title || '');
    setOrganizer(opp.organizer || '');
    setCategory(opp.category || 'hackathon');
    setPrize(opp.prize || '');
    setDeadline(opp.deadline || '');
    setMode(opp.mode || 'Campus (Hybrid)');
    setTeam(opp.team || '1–4 Members');
    setSummary(opp.summary || '');
    setImage(opp.image || '');
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveOpp(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim() || !organizer.trim()) {
      notify?.('Please provide title and organizer.');
      return;
    }

    if (modalMode === 'add') {
      const newOpp = {
        id: `opp-${Date.now()}`,
        title: title.trim(),
        organizer: organizer.trim(),
        category,
        prize: prize.trim() || 'Merit Certificate & Awards',
        deadline: deadline.trim() || 'TBA',
        mode: mode.trim(),
        team: team.trim(),
        summary: summary.trim() || 'Competitive student opportunity.',
        image: image.trim(),
        createdAt: new Date().toISOString()
      };

      setState(prev => ({
        ...prev,
        opportunities: [newOpp, ...(prev.opportunities || [])]
      }));
      notify?.(`Opportunity "${newOpp.title}" added!`);
    } else if (modalMode === 'edit' && activeOpp) {
      const updated = {
        ...activeOpp,
        title: title.trim(),
        organizer: organizer.trim(),
        category,
        prize: prize.trim() || activeOpp.prize,
        deadline: deadline.trim() || activeOpp.deadline,
        mode: mode.trim(),
        team: team.trim(),
        summary: summary.trim() || activeOpp.summary,
        image: image.trim()
      };

      setState(prev => ({
        ...prev,
        opportunities: (prev.opportunities || []).map(o => o.id === activeOpp.id ? updated : o)
      }));
      notify?.(`Opportunity "${updated.title}" updated!`);
    }

    closeModal();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const { id, title: oTitle } = deleteTarget;

    setState(prev => ({
      ...prev,
      opportunities: (prev.opportunities || []).filter(o => o.id !== id)
    }));
    notify?.(`Opportunity "${oTitle}" deleted.`);
    setDeleteTarget(null);
  };

  const filtered = useMemo(() => {
    return opps.filter(item => matchesSearchFields(item, search, ['title', 'organizer', 'category', 'prize', 'deadline', 'mode', 'team', 'summary', 'image']));
  }, [opps, search]);

  return (
    <div className="minimal-admin-container career-admin-hub career-admin-opportunities">
      <div className="minimal-admin-header">
        <div>
          <h2 className="minimal-admin-title">Opportunities</h2>
          <p className="minimal-admin-subtitle">Manage hackathons, competitions and fellowships.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="minimal-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search opportunities..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')}><X size={12} /></button>}
          </div>
          <button onClick={openAddModal} className="minimal-admin-btn-primary">
            <Plus size={15} /> Add Opportunity
          </button>
        </div>
      </div>

      <div className="minimal-items-list">
        {filtered.length > 0 ? (
          filtered.map(opp => (
            <div key={opp.id} className="minimal-item-row">
              {opp.image && <img className="career-admin-list-image" src={opp.image} alt="" loading="lazy" />}
              <div className="minimal-item-info">
                <h4 className="minimal-item-title">{opp.title}</h4>
                <div className="minimal-item-meta">
                  <span>{opp.organizer}</span>
                  <span>•</span>
                  <span>{opp.prize}</span>
                  <span>•</span>
                  <span>Closes {opp.deadline}</span>
                  <span>•</span>
                  <span>{opp.mode}</span>
                </div>
              </div>

              {/* ONLY Edit and Delete Buttons */}
              <div className="minimal-item-actions">
                <button
                  onClick={() => openEditModal(opp)}
                  className="minimal-btn-action edit"
                  title="Edit Opportunity"
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(opp)}
                  className="minimal-btn-action delete"
                  title="Delete Opportunity"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="minimal-empty-state">No opportunities found.</div>
        )}
      </div>

      {modalMode && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{modalMode === 'add' ? 'Add Opportunity' : 'Edit Opportunity'}</h3>
              <button className="minimal-close-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="minimal-modal-body">
                <div className="minimal-form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Smart India Hackathon 2026"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Organizer *</label>
                  <input
                    type="text"
                    placeholder="e.g. Ministry of Education & AICTE"
                    value={organizer}
                    onChange={e => setOrganizer(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Category</label>
                  <select value={category} onChange={e => setCategory(e.target.value)}>
                    <option value="hackathon">Hackathon</option>
                    <option value="competition">Competition</option>
                    <option value="fellowship">Fellowship</option>
                  </select>
                </div>
                <div className="minimal-form-group">
                  <label>Prize / Grant</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹1,00,000 Cash Prize"
                    value={prize}
                    onChange={e => setPrize(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Deadline</label>
                  <input
                    type="text"
                    placeholder="e.g. 15 Dec 2026"
                    value={deadline}
                    onChange={e => setDeadline(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Venue / Mode</label>
                  <input
                    type="text"
                    placeholder="e.g. Campus (Hybrid)"
                    value={mode}
                    onChange={e => setMode(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Team Size</label>
                  <input
                    type="text"
                    placeholder="e.g. 1–4 Members"
                    value={team}
                    onChange={e => setTeam(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Additional Information</label>
                  <textarea
                    rows={3}
                    placeholder="Eligibility, application steps, or other useful details..."
                    value={summary}
                    onChange={e => setSummary(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Image URL (optional)</label>
                  <input type="url" placeholder="https://example.com/image.jpg" value={image} onChange={e => setImage(e.target.value)} />
                  {image && <img className="career-admin-image-preview" src={image} alt="Opportunity preview" />}
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  {modalMode === 'add' ? 'Add Opportunity' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Opportunity</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>Are you sure you want to delete <strong>"{deleteTarget.title}"</strong>?</p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
export function AdminInternshipsView({ state, setState, notify, navigate }) {
  return <CareerAdminStudio kind="internships" state={state} setState={setState} notify={notify} />;
  const interns = state?.internships || [];
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [activeIntern, setActiveIntern] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form Fields
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [stipend, setStipend] = useState('');
  const [duration, setDuration] = useState('3 Months');
  const [location, setLocation] = useState('Remote');
  const [skills, setSkills] = useState('');
  const [about, setAbout] = useState('');
  const [image, setImage] = useState('');

  const openAddModal = () => {
    setActiveIntern(null);
    setCompany('');
    setRole('');
    setStipend('');
    setDuration('3 Months');
    setLocation('Remote');
    setSkills('');
    setAbout('');
    setImage('');
    setModalMode('add');
  };

  const openEditModal = (item) => {
    setActiveIntern(item);
    setCompany(item.company || '');
    setRole(item.role || '');
    setStipend(item.stipend || '');
    setDuration(item.duration || '3 Months');
    setLocation(item.location || 'Remote');
    setSkills(Array.isArray(item.skills) ? item.skills.join(', ') : (item.skills || ''));
    setAbout(item.about || '');
    setImage(item.image || '');
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveIntern(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      notify?.('Please provide company name and job role.');
      return;
    }

    const parsedSkills = skills ? skills.split(',').map(s => s.trim()).filter(Boolean) : ['Software Development'];

    if (modalMode === 'add') {
      const newIntern = {
        id: `int-${Date.now()}`,
        company: company.trim(),
        role: role.trim(),
        stipend: stipend.trim() || '₹20,000 / month',
        duration: duration.trim(),
        location: location.trim(),
        skills: parsedSkills,
        about: about.trim() || 'Corporate internship opportunity.',
        image: image.trim(),
        createdAt: new Date().toISOString()
      };

      setState(prev => ({
        ...prev,
        internships: [newIntern, ...(prev.internships || [])]
      }));
      notify?.(`Internship "${newIntern.role}" at ${newIntern.company} added!`);
    } else if (modalMode === 'edit' && activeIntern) {
      const updated = {
        ...activeIntern,
        company: company.trim(),
        role: role.trim(),
        stipend: stipend.trim() || activeIntern.stipend,
        duration: duration.trim(),
        location: location.trim(),
        skills: parsedSkills,
        about: about.trim() || activeIntern.about,
        image: image.trim()
      };

      setState(prev => ({
        ...prev,
        internships: (prev.internships || []).map(i => i.id === activeIntern.id ? updated : i)
      }));
      notify?.(`Internship at ${updated.company} updated!`);
    }

    closeModal();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const { id, company: cName, role: rName } = deleteTarget;

    setState(prev => ({
      ...prev,
      internships: (prev.internships || []).filter(i => i.id !== id)
    }));
    notify?.(`Internship "${rName}" at ${cName} deleted.`);
    setDeleteTarget(null);
  };

  const filtered = useMemo(() => {
    return interns.filter(item => matchesSearchFields(item, search, ['company', 'role', 'stipend', 'duration', 'location', 'skills', 'about', 'image']));
  }, [interns, search]);

  return (
    <div className="minimal-admin-container career-admin-hub career-admin-internships">
      <div className="minimal-admin-header">
        <div>
          <h2 className="minimal-admin-title">Internships</h2>
          <p className="minimal-admin-subtitle">Post and manage verified student internships.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="minimal-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search internships..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')}><X size={12} /></button>}
          </div>
          <button onClick={openAddModal} className="minimal-admin-btn-primary">
            <Plus size={15} /> Add Internship
          </button>
        </div>
      </div>

      <div className="minimal-items-list">
        {filtered.length > 0 ? (
          filtered.map(item => (
            <div key={item.id} className="minimal-item-row">
              {item.image && <img className="career-admin-list-image" src={item.image} alt="" loading="lazy" />}
              <div className="minimal-item-info">
                <h4 className="minimal-item-title">{item.role}</h4>
                <div className="minimal-item-meta">
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{item.company}</span>
                  <span>•</span>
                  <span>{item.stipend}</span>
                  <span>•</span>
                  <span>{item.duration}</span>
                  <span>•</span>
                  <span>{item.location}</span>
                </div>
              </div>

              {/* ONLY Edit and Delete Buttons */}
              <div className="minimal-item-actions">
                <button
                  onClick={() => openEditModal(item)}
                  className="minimal-btn-action edit"
                  title="Edit Internship"
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(item)}
                  className="minimal-btn-action delete"
                  title="Delete Internship"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="minimal-empty-state">No internships found.</div>
        )}
      </div>

      {modalMode && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{modalMode === 'add' ? 'Add Internship' : 'Edit Internship'}</h3>
              <button className="minimal-close-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="minimal-modal-body">
                <div className="minimal-form-group">
                  <label>Company Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Razorpay Software"
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Job Role *</label>
                  <input
                    type="text"
                    placeholder="e.g. Frontend Engineering Intern"
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Monthly Stipend</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹25,000 / month"
                    value={stipend}
                    onChange={e => setStipend(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 3 Months"
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Location / Mode</label>
                  <input
                    type="text"
                    placeholder="e.g. Remote or Mumbai (BKC)"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Required Skills (Comma-separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. React, TypeScript, Tailwind"
                    value={skills}
                    onChange={e => setSkills(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Additional Information</label>
                  <textarea
                    rows={3}
                    placeholder="Role responsibilities, requirements, or application steps..."
                    value={about}
                    onChange={e => setAbout(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Image URL (optional)</label>
                  <input type="url" placeholder="https://example.com/image.jpg" value={image} onChange={e => setImage(e.target.value)} />
                  {image && <img className="career-admin-image-preview" src={image} alt="Internship preview" />}
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  {modalMode === 'add' ? 'Add Internship' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Internship</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>Are you sure you want to delete <strong>"{deleteTarget.role}"</strong> at <strong>{deleteTarget.company}</strong>?</p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
export function AdminPlacementsView({ state, setState, notify, navigate }) {
  return <CareerAdminStudio kind="placements" state={state} setState={setState} notify={notify} />;
  const placements = state?.placements || [];
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [activePlacement, setActivePlacement] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form Fields
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [pkg, setPkg] = useState('');
  const [date, setDate] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [location, setLocation] = useState('On-Campus');
  const [status, setStatus] = useState('Registration Active');
  const [about, setAbout] = useState('');
  const [image, setImage] = useState('');

  const openAddModal = () => {
    setActivePlacement(null);
    setCompany('');
    setRole('');
    setPkg('');
    setDate('');
    setEligibility('');
    setLocation('On-Campus');
    setStatus('Registration Active');
    setAbout('');
    setImage('');
    setModalMode('add');
  };

  const openEditModal = (item) => {
    setActivePlacement(item);
    setCompany(item.company || '');
    setRole(item.role || '');
    setPkg(item.package || '');
    setDate(item.date || '');
    setEligibility(item.eligibility || '');
    setLocation(item.location || 'On-Campus');
    setStatus(item.status || 'Registration Active');
    setAbout(item.about || '');
    setImage(item.image || '');
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setActivePlacement(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim() || !pkg.trim()) {
      notify?.('Please provide company name, role, and package.');
      return;
    }

    if (modalMode === 'add') {
      const newDrive = {
        id: `dr-${Date.now()}`,
        company: company.trim(),
        role: role.trim(),
        package: pkg.trim(),
        date: date.trim() || 'TBA',
        eligibility: eligibility.trim() || 'All eligible students',
        location: location.trim(),
        status,
        about: about.trim(),
        image: image.trim(),
        createdAt: new Date().toISOString()
      };

      setState(prev => ({
        ...prev,
        placements: [newDrive, ...(prev.placements || [])]
      }));
      notify?.(`Drive for ${newDrive.company} added!`);
    } else if (modalMode === 'edit' && activePlacement) {
      const updated = {
        ...activePlacement,
        company: company.trim(),
        role: role.trim(),
        package: pkg.trim(),
        date: date.trim() || activePlacement.date,
        eligibility: eligibility.trim() || activePlacement.eligibility,
        location: location.trim(),
        status,
        about: about.trim(),
        image: image.trim()
      };

      setState(prev => ({
        ...prev,
        placements: (prev.placements || []).map(p => p.id === activePlacement.id ? updated : p)
      }));
      notify?.(`Drive for ${updated.company} updated!`);
    }

    closeModal();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const { id, company: cName } = deleteTarget;

    setState(prev => ({
      ...prev,
      placements: (prev.placements || []).filter(p => p.id !== id)
    }));
    notify?.(`Drive for ${cName} deleted.`);
    setDeleteTarget(null);
  };

  const filtered = useMemo(() => {
    return placements.filter(item => matchesSearchFields(item, search, ['company', 'role', 'package', 'date', 'eligibility', 'location', 'status', 'about', 'image']));
  }, [placements, search]);

  return (
    <div className="minimal-admin-container career-admin-hub career-admin-placements">
      <div className="minimal-admin-header">
        <div>
          <h2 className="minimal-admin-title">Placements</h2>
          <p className="minimal-admin-subtitle">Schedule and coordinate campus placement drives.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="minimal-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search drives..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button onClick={() => setSearch('')}><X size={12} /></button>}
          </div>
          <button onClick={openAddModal} className="minimal-admin-btn-primary">
            <Plus size={15} /> Add Placement Drive
          </button>
        </div>
      </div>

      <div className="minimal-items-list">
        {filtered.length > 0 ? (
          filtered.map(drive => (
            <div key={drive.id} className="minimal-item-row">
              {drive.image && <img className="career-admin-list-image" src={drive.image} alt="" loading="lazy" />}
              <div className="minimal-item-info">
                <h4 className="minimal-item-title">{drive.company}</h4>
                <div className="minimal-item-meta">
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{drive.role}</span>
                  <span>•</span>
                  <span style={{ color: '#0f766e', fontWeight: 600 }}>{drive.package}</span>
                  <span>•</span>
                  <span>Drive: {drive.date}</span>
                  <span>•</span>
                  <span>{drive.location}</span>
                </div>
              </div>

              {/* ONLY Edit and Delete Buttons */}
              <div className="minimal-item-actions">
                <button
                  onClick={() => openEditModal(drive)}
                  className="minimal-btn-action edit"
                  title="Edit Drive"
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(drive)}
                  className="minimal-btn-action delete"
                  title="Delete Drive"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="minimal-empty-state">No placement drives found.</div>
        )}
      </div>

      {modalMode && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{modalMode === 'add' ? 'Add Placement Drive' : 'Edit Placement Drive'}</h3>
              <button className="minimal-close-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="minimal-modal-body">
                <div className="minimal-form-group">
                  <label>Company *</label>
                  <input
                    type="text"
                    placeholder="e.g. Tata Consultancy Services"
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Role *</label>
                  <input
                    type="text"
                    placeholder="e.g. Systems Engineer"
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Package (CTC) *</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹4.50 – ₹9.00 LPA"
                    value={pkg}
                    onChange={e => setPkg(e.target.value)}
                    required
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Drive Date</label>
                  <input
                    type="text"
                    placeholder="e.g. 15 Nov 2026"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Venue / Mode</label>
                  <input
                    type="text"
                    placeholder="e.g. Podar Campus Auditorium (On-Campus)"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value)}>
                    <option value="Registration Active">Registration Active</option>
                    <option value="Upcoming Drive">Upcoming Drive</option>
                    <option value="Shortlisting Underway">Shortlisting Underway</option>
                  </select>
                </div>
                <div className="minimal-form-group">
                  <label>Eligibility Criteria</label>
                  <input
                    type="text"
                    placeholder="e.g. BCA / BSc IT / MCA (Min 60% with no backlogs)"
                    value={eligibility}
                    onChange={e => setEligibility(e.target.value)}
                  />
                </div>
                <div className="minimal-form-group">
                  <label>Additional Information</label>
                  <textarea rows={3} placeholder="Application steps, required documents, or other details..." value={about} onChange={e => setAbout(e.target.value)} />
                </div>
                <div className="minimal-form-group">
                  <label>Image URL (optional)</label>
                  <input type="url" placeholder="https://example.com/image.jpg" value={image} onChange={e => setImage(e.target.value)} />
                  {image && <img className="career-admin-image-preview" src={image} alt="Placement drive preview" />}
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  {modalMode === 'add' ? 'Add Drive' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Placement Drive</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>Are you sure you want to delete drive for <strong>"{deleteTarget.company}"</strong>?</p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
export function AdminUserManagementView({ state, setState, session, notify, navigate }) {
  const currentEmail = (session?.email || '').trim().toLowerCase();
  const isCurrentUserMainAdmin = isMainAdminAccount(session?.admin || session);

  const defaultAdmins = [
    {
      id: 'admin-jatp-main',
      name: 'Main Administrator',
      email: 'jatp22316@gmail.com',
      phone: '9000000000',
      role: 'Super Admin',
      department: 'Executive Governance Desk',
      avatar: DEFAULT_ADMIN_AVATAR,
      permissions: ['all', 'manage_students', 'manage_courses', 'manage_certificates', 'manage_opportunities', 'manage_internships', 'manage_placements', 'manage_admins'],
      isMain: true
    },
    {
      id: 'admin-podar-root',
      name: 'Podar Administrator',
      email: 'admin@podar.edu',
      phone: '9999988888',
      role: 'Super Admin',
      department: 'Career & Placement Cell',
      avatar: DEFAULT_ADMIN_AVATAR,
      permissions: ['all', 'manage_students', 'manage_courses', 'manage_certificates', 'manage_opportunities', 'manage_internships', 'manage_placements', 'manage_admins'],
      isMain: true
    }
  ];

  // Keep only active configured admins, removing dummy placeholders
  const admins = (state?.admins && state.admins.length > 0)
    ? state.admins.filter(a => !a.email?.includes('neha.kulkarni') && !a.email?.includes('rajesh.mehra') && a.id !== 'admin-super' && a.id !== 'admin-podar-com')
    : defaultAdmins;

  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'add' | 'edit' | null
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'main' | 'staff'
  const [activeAdmin, setActiveAdmin] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Career & Placement Cell');
  const [role, setRole] = useState('Placement Officer');
  const [status, setStatus] = useState('active');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState(['manage_students', 'manage_internships', 'manage_placements']);

  useEffect(() => {
    fetch('/api/admins', { credentials: 'same-origin' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map(a => ({
            ...a,
            isMain: isMainAdminAccount(a),
            permissions: Array.isArray(a.permissions) ? a.permissions : []
          }));
          setState(prev => ({ ...prev, admins: mapped }));
        }
      })
      .catch(() => {});
  }, []);

  const openAddModal = () => {
    setActiveAdmin(null);
    setName('');
    setEmail('');
    setPhone('');
    setDepartment('Career & Placement Cell');
    setRole('Placement Officer');
    setStatus('active');
    setPassword('');
    setShowPassword(false);
    setFormError('');
    setPermissions(['manage_students', 'manage_internships', 'manage_placements']);
    setModalMode('add');
  };

  const openEditModal = (admin) => {
    setFormError('');
    setShowPassword(false);
    setActiveAdmin(admin);
    setName(admin.name || '');
    setEmail(admin.email || '');
    setPhone(admin.phone || '');
    setDepartment(admin.department || 'Career & Placement Cell');
    setRole(admin.role || 'Placement Officer');
    setStatus(admin.status || 'active');
    setPassword('');
    setPermissions(Array.isArray(admin.permissions) ? admin.permissions : []);
    setModalMode('edit');
  };

  const closeModal = () => {
    if (savingRef.current) return;
    setFormError('');
    setShowPassword(false);
    setModalMode(null);
    setActiveAdmin(null);
  };

  const togglePermission = async (adminId, permKey) => {
    const target = admins.find(a => a.id === adminId);
    if (!target) return;

    if (isMainAdminAccount(target)) {
      notify?.('Main Root Admin holds full permissions.');
      return;
    }

    const cur = Array.isArray(target.permissions) ? target.permissions : [];
    const updated = cur.includes(permKey) ? cur.filter(p => p !== permKey) : [...cur, permKey];


    try {
      const data = await requestJson(`/api/admins/${adminId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: updated })
      });
      const saved = requireRecord(data, 'admin');
      setState(prev => ({ ...prev, admins: (prev.admins || []).map(a => a.id === adminId ? { ...a, ...saved } : a) }));
      notify?.('Permission updated.');
    } catch (error) {
      notify?.(error.message || 'Could not update permission.');
    }
  };

  const toggleModalPerm = (permKey) => {
    setPermissions(prev =>
      prev.includes(permKey) ? prev.filter(p => p !== permKey) : [...prev, permKey]
    );
  };

  const saveAdmin = async (e) => {
    setFormError('');
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      const msg = 'Name and email are required.';
      setFormError(msg);
      notify?.(msg);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = 'Enter a valid email address.';
      setFormError(msg);
      notify?.(msg);
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^[0-9]{10}$/.test(cleanPhone)) {
      const msg = 'Enter a valid 10-digit mobile number.';
      setFormError(msg);
      notify?.(msg);
      return;
    }

    if (modalMode === 'add' && passwordError(password)) {
      setFormError(PASSWORD_HINT);
      notify?.(PASSWORD_HINT);
      return;
    }

    if (modalMode === 'edit' && password.trim() && passwordError(password)) {
      setFormError(PASSWORD_HINT);
      notify?.(PASSWORD_HINT);
      return;
    }

    if (modalMode === 'add') {
      try {
        const data = await requestJson('/api/admins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: cleanPhone,
            department: department.trim(),
            role: role.trim(),
            password,
            permissions
          })
        });

        const saved = requireRecord(data, 'admin');
        setState(prev => ({
          ...prev,
          admins: [...(prev.admins || []).filter(a => a.id !== saved.id), { ...saved, isMain: false }]
        }));
        notify?.(`Administrator "${name.trim()}" added successfully!`);
      } catch (error) {
        const errorMsg = error.message || 'Could not create administrator.';
        setFormError(errorMsg);
        notify?.(errorMsg);
        return;
      }
    } else if (modalMode === 'edit' && activeAdmin) {
      const isMain = isMainAdminAccount(activeAdmin);
      const updated = {
        ...activeAdmin,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: cleanPhone || activeAdmin.phone,
        department: department.trim(),
        role: role.trim(),
        status: isMain ? 'active' : status,
        permissions: isMain ? activeAdmin.permissions : permissions,
        ...(password.trim() ? { password } : {})
      };

      try {
        const data = await requestJson('/api/admins/' + activeAdmin.id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated)
        });
        const saved = requireRecord(data, 'admin');
        setState(prev => ({
          ...prev,
          admins: (prev.admins || []).map(a => a.id === activeAdmin.id ? { ...a, ...saved } : a)
        }));
        notify?.(`Administrator "${updated.name}" updated!`);
      } catch (error) {
        const errorMsg = error.message || 'Could not update administrator.';
        setFormError(errorMsg);
        notify?.(errorMsg);
        return;
      }
    }

    setModalMode(null);
    setActiveAdmin(null);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true; setIsSaving(true);
    try { await saveAdmin(event); } finally { savingRef.current = false; setIsSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;

    // RULE 1: Main Admin can never be deleted
    if (isMainAdminAccount(target)) {
      notify?.('The Main Administrator cannot be deleted.');
      setDeleteTarget(null);
      return;
    }

    // RULE 2: Only Main Admin can delete other admins
    if (!isCurrentUserMainAdmin) {
      notify?.('Only the Main Administrator can delete administrators.');
      setDeleteTarget(null);
      return;
    }

    try {
      await requestJson(`/api/admins/${target.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-email': currentEmail || 'admin@podar.edu'
        }
      });
    } catch (error) {
      notify?.(error.message || 'Could not delete administrator.');
      return;
    }

    setState(prev => ({ ...prev, admins: (prev.admins || []).filter(a => a.id !== target.id) }));
    notify?.(`Administrator "${target.name}" deleted.`);
    setDeleteTarget(null);
  };

  const mainAdminCount = useMemo(() => admins.filter(a => isMainAdminAccount(a)).length, [admins]);
  const staffAdminCount = admins.length - mainAdminCount;

  const filtered = useMemo(() => {
    return admins.filter(a => {
      const isMain = isMainAdminAccount(a);
      if (roleFilter === 'main' && !isMain) return false;
      if (roleFilter === 'staff' && isMain) return false;
      return !search.trim() ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        (a.email && a.email.toLowerCase().includes(search.toLowerCase())) ||
        (a.department && a.department.toLowerCase().includes(search.toLowerCase())) ||
        (a.role && a.role.toLowerCase().includes(search.toLowerCase()));
    });
  }, [admins, search, roleFilter]);

  return (
    <div className="minimal-admin-container" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div className="minimal-admin-header" style={{ marginBottom: 18 }}>
        <div>
          <span className="pp-eyebrow">ACCESS CONTROL</span>
          <h2 className="minimal-admin-title">Administrators</h2>
          <p className="minimal-admin-subtitle">Manage staff administrators and module permissions.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="minimal-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search administrators..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && <button type="button" onClick={() => setSearch('')}><X size={12} /></button>}
          </div>
          {isCurrentUserMainAdmin && (
            <button type="button" onClick={openAddModal} className="minimal-admin-btn-primary">
              <UserPlus size={15} /> Add Administrator
            </button>
          )}
        </div>
      </div>

      {/* Minimal Summary KPI Tiles */}
      <div className="admin-kpi-grid">
        <button
          type="button"
          onClick={() => setRoleFilter('all')}
          className={`admin-kpi-tile ${roleFilter === 'all' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Total Admins</span>
          <strong className="admin-kpi-val">{admins.length}</strong>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(prev => prev === 'main' ? 'all' : 'main')}
          className={`admin-kpi-tile ${roleFilter === 'main' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Main Admins</span>
          <strong className="admin-kpi-val">{mainAdminCount}</strong>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(prev => prev === 'staff' ? 'all' : 'staff')}
          className={`admin-kpi-tile ${roleFilter === 'staff' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Staff Admins</span>
          <strong className="admin-kpi-val">{staffAdminCount}</strong>
        </button>

        <div className="admin-kpi-tile">
          <span className="admin-kpi-label">Permission Modules</span>
          <strong className="admin-kpi-val">{PERMISSION_MODULES.length}</strong>
        </div>
      </div>

      {/* Administrator Tiles Grid */}
      {filtered.length > 0 ? (
        <div className="admin-tiles-grid">
          {filtered.map(admin => {
            const isMain = isMainAdminAccount(admin);
            const adminPerms = Array.isArray(admin.permissions) ? admin.permissions : [];
            const activePermCount = isMain
              ? PERMISSION_MODULES.length
              : PERMISSION_MODULES.filter(pm => adminPerms.includes(pm.key)).length;

            return (
              <div key={admin.id} className="admin-tile-card">
                {/* Tile Top: Avatar + Name + Role & Status */}
                <div className="admin-tile-head">
                  <div className="admin-tile-identity">
                    <ProfileAvatar
                      src={admin.avatar || DEFAULT_ADMIN_AVATAR}
                      name={admin.name}
                      alt={admin.name}
                      className="admin-avatar"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '1px solid #dfe8ea',
                        flexShrink: 0
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <h4 className="admin-tile-name">{admin.name}</h4>
                      <span className="admin-tile-dept">{admin.department || 'Placement Cell'}</span>
                    </div>
                  </div>
                  <div className="admin-tile-badges">
                    {isMain ? (
                      <span className="minimal-badge-root">Main Admin</span>
                    ) : (
                      <span className="minimal-badge-role">{admin.role || 'Admin'}</span>
                    )}
                    <span className={`admin-tile-status ${admin.status === 'suspended' ? 'is-suspended' : ''}`}>
                      <span className="admin-tile-status-dot" />
                      <span>{admin.status === 'suspended' ? 'Suspended' : 'Active'}</span>
                    </span>
                  </div>
                </div>

                {/* Compact Contact Strip */}
                <div className="admin-tile-contact">
                  <span title={admin.email}>{admin.email}</span>
                  <span style={{ color: '#6b7d8f', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {admin.phone || '—'}
                  </span>
                </div>

                {/* Permissions Chips */}
                <div style={{ flex: 1 }}>
                  <div className="admin-tile-perms-head">
                    <span className="admin-tile-perms-label">Permissions</span>
                    <span className="admin-tile-perms-count">{activePermCount}/{PERMISSION_MODULES.length}</span>
                  </div>
                  <div className="minimal-perm-strip" style={{ marginTop: 0 }}>
                    {PERMISSION_MODULES.map(pm => {
                      const isOn = isMain ? true : adminPerms.includes(pm.key);
                      return (
                        <button
                          key={pm.key}
                          type="button"
                          className={`minimal-perm-chip ${isOn ? 'is-active' : ''}`}
                          onClick={() => togglePermission(admin.id, pm.key)}
                          disabled={isMain || !isCurrentUserMainAdmin}
                          title={isMain || !isCurrentUserMainAdmin ? pm.label : `Toggle ${pm.label}`}
                        >
                          <span className="minimal-perm-dot" />
                          <span>{pm.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tile Footer Actions */}
                {isCurrentUserMainAdmin && (
                  <div className="admin-tile-footer">
                    <button
                      type="button"
                      onClick={() => openEditModal(admin)}
                      className="minimal-btn-action edit"
                      title="Edit Administrator"
                    >
                      <Pencil size={14} />
                      <span>Edit</span>
                    </button>

                    {isMain ? (
                      <span className="minimal-btn-locked" title="The Main Administrator cannot be deleted">
                        <Lock size={13} />
                        <span>Protected</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(admin)}
                        className="minimal-btn-action delete"
                        title="Delete Administrator"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="minimal-empty-state">No administrators found.</div>
      )}

      {/* Modal: Add / Edit Administrator */}
      {modalMode && (
        <div className="minimal-modal-backdrop" onClick={closeModal}>
          <div className="minimal-modal-dialog admin-minimal-modal" role="dialog" aria-modal="true" aria-label="Administrator details" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #dfe8ea' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#17324d' }}>
                  {modalMode === 'add' ? 'Add Administrator' : 'Edit Administrator'}
                </h3>
                <span style={{ display: 'block', fontSize: '12px', color: '#6b7d8f', marginTop: '2px' }}>
                  {modalMode === 'add' ? 'Create a staff account and assign module permissions.' : 'Update administrator profile, status, or permissions.'}
                </span>
              </div>
              <button type="button" className="minimal-close-btn" onClick={closeModal}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave}>
              {formError && <p role="alert" className="admin-form-error" style={{ margin: '12px 20px 0' }}>{formError}</p>}
              <div className="minimal-modal-body" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="admin-modal-grid">
                  <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                    <label>Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Prof. Vikram Joshi"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                    <label>Role</label>
                    <input
                      type="text"
                      placeholder="e.g. Placement Officer"
                      value={role}
                      onChange={e => setRole(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-modal-grid">
                  <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                    <label>Email *</label>
                    <input
                      type="email"
                      placeholder="e.g. vikram.joshi@podar.edu"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                    <label>Mobile (10 Digits) *</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9812345678"
                      value={phone}
                      maxLength={10}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>

                <div className="admin-modal-grid">
                  <div className="minimal-form-group" style={{ marginBottom: 0, gridColumn: modalMode === 'edit' && !(activeAdmin && isMainAdminAccount(activeAdmin)) ? 'auto' : '1 / -1' }}>
                    <label>Department</label>
                    <select value={department} onChange={e => setDepartment(e.target.value)}>
                      <option value="Career & Placement Cell">Career & Placement Cell</option>
                      <option value="Academics & Curriculum">Academics & Curriculum</option>
                      <option value="Student Affairs">Student Affairs</option>
                      <option value="Dean Office">Dean Office</option>
                    </select>
                  </div>
                  {modalMode === 'edit' && !(activeAdmin && isMainAdminAccount(activeAdmin)) && (
                    <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                      <label>Account Status</label>
                      <select value={status} onChange={e => setStatus(e.target.value)}>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </div>
                  )}
                </div>

                {(modalMode === 'add' || modalMode === 'edit') && (
                  <div className="minimal-form-group" style={{ marginBottom: 0 }}>
                    <label>{modalMode === 'add' ? 'Password *' : 'New Password (optional)'}</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={modalMode === 'add'}
                        autoComplete="new-password"
                        placeholder={modalMode === 'add' ? 'Create a strong password' : 'Leave blank to keep current password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        style={{ paddingRight: '40px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(p => !p)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          background: 'none',
                          border: 'none',
                          color: '#6b7d8f',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '4px'
                        }}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <small style={{ display: 'block', fontSize: '11px', color: '#6b7d8f', marginTop: '4px', lineHeight: 1.4 }}>
                      {PASSWORD_HINT}
                    </small>
                  </div>
                )}

                {/* Permissions Toggles in Modal */}
                {!(activeAdmin && isMainAdminAccount(activeAdmin)) && (
                  <div className="minimal-form-group" style={{ marginBottom: 0, paddingTop: '6px', borderTop: '1px solid #eef3f5' }}>
                    <label>Module Permissions</label>
                    <div className="minimal-perm-strip" style={{ marginTop: '6px' }}>
                      {PERMISSION_MODULES.map(pm => {
                        const isChecked = permissions.includes(pm.key);
                        return (
                          <button
                            key={pm.key}
                            type="button"
                            className={`minimal-perm-chip ${isChecked ? 'is-active' : ''}`}
                            onClick={() => toggleModalPerm(pm.key)}
                          >
                            <span className="minimal-perm-dot" />
                            <span>{pm.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="minimal-modal-footer" style={{ padding: '14px 20px', borderTop: '1px solid #dfe8ea', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="minimal-btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" disabled={isSaving} className="minimal-btn-primary">
                  {isSaving ? 'Saving…' : modalMode === 'add' ? 'Add Administrator' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Admin Confirmation Modal */}
      {deleteTarget && (
        <div className="minimal-modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Administrator</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>Are you sure you want to delete administrator <strong>"{deleteTarget.name}"</strong> ({deleteTarget.email})?</p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 6. ADMIN CERTIFICATES MANAGEMENT VIEW
// =========================================================================
const CERT_STORAGE_KEY = 'podar-pathways-certificates';

export function AdminCertificatesView({ state, setState, session, notify, navigate }) {
  const [certificates, setCertificates] = useState(() => {
    try {
      const saved = localStorage.getItem(CERT_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_CERTIFICATES;
  });

  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'pending' | 'verified' | 'rejected'
  const [courseFilter, setCourseFilter] = useState('all'); // 'all' | 'BCA' | 'MCA' | etc.
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest' | 'student-az' | 'course-az'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCert, setSelectedCert] = useState(null); // for inspect lightbox modal
  const [deleteTarget, setDeleteTarget] = useState(null); // for delete confirmation modal
  const [rejectModalCert, setRejectModalCert] = useState(null); // for reject remarks modal
  const [rejectRemarks, setRejectRemarks] = useState('');

  // Sync with API on mount
  useEffect(() => {
    fetch('/api/certificates', { credentials: 'same-origin' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setCertificates(data);
          try {
            localStorage.setItem(CERT_STORAGE_KEY, JSON.stringify(data));
          } catch (e) {}
        }
      })
      .catch(() => {});
  }, []);

  const saveCertificates = (newList) => {
    setCertificates(newList);
    try {
      localStorage.setItem(CERT_STORAGE_KEY, JSON.stringify(newList));
    } catch (e) {}
  };

  // Metrics
  const totalCount = certificates.length;
  const pendingCount = certificates.filter(c => c.status === 'pending').length;
  const verifiedCount = certificates.filter(c => c.status === 'verified').length;
  const rejectedCount = certificates.filter(c => c.status === 'rejected').length;
  const uniqueStudentsCertified = new Set(
    certificates.filter(c => c.status === 'verified').map(c => c.studentId || c.studentName)
  ).size;

  // Filtered & Sorted List
  const filteredCertificates = useMemo(() => {
    const list = certificates.filter(cert => {
      // Status filter
      if (activeFilter !== 'all' && cert.status !== activeFilter) return false;

      // Course filter
      if (courseFilter !== 'all') {
        const certCourse = academicCourseOption(cert.course || cert.studentCourse || cert.studentDepartment);
        if (certCourse !== courseFilter) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const sName = (cert.studentName || '').toLowerCase();
        const pTitle = (cert.programTitle || '').toLowerCase();
        const credId = (cert.credentialId || '').toLowerCase();
        const vCode = (cert.verificationCode || '').toLowerCase();
        const issuer = (cert.issuer || '').toLowerCase();
        const dept = (cert.studentDepartment || cert.course || cert.studentCourse || '').toLowerCase();
        return sName.includes(q) || pTitle.includes(q) || credId.includes(q) || vCode.includes(q) || issuer.includes(q) || dept.includes(q);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'newest') {
        const dateA = new Date(a.submittedAt || a.issueDate || a.createdAt || 0).getTime();
        const dateB = new Date(b.submittedAt || b.issueDate || b.createdAt || 0).getTime();
        return dateB - dateA;
      }
      if (sortOrder === 'oldest') {
        const dateA = new Date(a.submittedAt || a.issueDate || a.createdAt || 0).getTime();
        const dateB = new Date(b.submittedAt || b.issueDate || b.createdAt || 0).getTime();
        return dateA - dateB;
      }
      if (sortOrder === 'student-az') {
        return (a.studentName || '').localeCompare(b.studentName || '');
      }
      if (sortOrder === 'course-az') {
        const crsA = a.course || a.studentCourse || a.studentDepartment || '';
        const crsB = b.course || b.studentCourse || b.studentDepartment || '';
        return crsA.localeCompare(crsB);
      }
      return 0;
    });
  }, [certificates, activeFilter, courseFilter, searchQuery, sortOrder]);

  // Action: Approve & Verify Certificate
  const handleApprove = async (cert) => {
    const verifiedCode = cert.verificationCode || `PODAR-VERIF-${Math.floor(100000 + Math.random() * 900000)}`;
    const verifiedCert = {
      ...cert,
      status: 'verified',
      verificationCode: verifiedCode,
      verifiedBy: session?.name || 'Podar Academic Board',
      verifiedAt: new Date().toISOString(),
      adminRemarks: 'Verified and approved by college administrator.'
    };

    try {
      await requestJson(`/api/certificates/${cert.id}/verify`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'verified',
          verificationCode: verifiedCode,
          verifiedBy: session?.name || 'Podar Academic Board',
          adminRemarks: 'Verified and approved by college administrator.'
        })
      });
    } catch (error) {
      notify?.(error.message || 'Could not update certificate. Please try again.');
      return;
    }

    const updated = certificates.map(c => c.id === cert.id ? verifiedCert : c);
    saveCertificates(updated);

    // Update student score & cert count in state
    if (setState && cert.studentId) {
      setState(prev => {
        const studs = (prev.students || []).map(s => {
          if (s.id === cert.studentId) {
            const curCerts = typeof s.certificates === 'number' ? s.certificates : 0;
            return {
              ...s,
              certificates: curCerts + 1,
              score: Math.min(100, (Number(s.score) || 70) + 8)
            };
          }
          return s;
        });
        return { ...prev, students: studs };
      });
    }

    notify?.(`Certificate for "${cert.programTitle}" has been verified! Code: ${verifiedCode}`);
  };

  // Action: Open Reject Modal
  const openRejectModal = (cert) => {
    setRejectModalCert(cert);
    setRejectRemarks('');
  };

  // Action: Confirm Rejection
  const handleConfirmReject = async () => {
    if (!rejectModalCert) return;
    const remarks = rejectRemarks.trim() || 'Submission does not meet credential criteria. Please re-upload a clear copy.';
    const rejectedCert = {
      ...rejectModalCert,
      status: 'rejected',
      adminRemarks: remarks
    };

    try {
      await requestJson(`/api/certificates/${rejectModalCert.id}/verify`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'rejected',
          adminRemarks: remarks
        })
      });
    } catch (error) {
      notify?.(error.message || 'Could not update certificate. Please try again.');
      return;
    }

    const updated = certificates.map(c => c.id === rejectModalCert.id ? rejectedCert : c);
    saveCertificates(updated);
    setRejectModalCert(null);
    setRejectRemarks('');
    notify?.('Submission declined.');
  };

  // Action: Confirm Delete
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await requestJson(`/api/certificates/${deleteTarget.id}`, { method: 'DELETE' });
    } catch (error) {
      notify?.(error.message || 'Could not update certificate. Please try again.');
      return;
    }

    const updated = certificates.filter(c => c.id !== deleteTarget.id);
    saveCertificates(updated);

    if (setState && deleteTarget.status === 'verified' && deleteTarget.studentId) {
      setState(prev => {
        const studs = (prev.students || []).map(s => {
          if (s.id === deleteTarget.studentId) {
            return {
              ...s,
              certificates: Math.max(0, (Number(s.certificates) || 1) - 1)
            };
          }
          return s;
        });
        return { ...prev, students: studs };
      });
    }

    notify?.(`Certificate "${deleteTarget.programTitle}" deleted successfully.`);
    if (selectedCert?.id === deleteTarget.id) setSelectedCert(null);
    setDeleteTarget(null);
  };

  return (
    <div className="minimal-admin-container" style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* 1. Header */}
      <div className="minimal-admin-header" style={{ marginBottom: 18 }}>
        <div>
          <span className="pp-eyebrow">CREDENTIAL GOVERNANCE</span>
          <h2 className="minimal-admin-title">Certificates</h2>
          <p className="minimal-admin-subtitle">Review, verify, and manage student-submitted credentials.</p>
        </div>
      </div>

      {/* 2. 4 Clickable Minimal KPI Tiles */}
      <div className="admin-kpi-grid">
        <button
          type="button"
          onClick={() => setActiveFilter('all')}
          className={`admin-kpi-tile ${activeFilter === 'all' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Total Submissions</span>
          <strong className="admin-kpi-val">{totalCount}</strong>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('pending')}
          className={`admin-kpi-tile ${activeFilter === 'pending' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Pending Review</span>
          <strong className="admin-kpi-val" style={{ color: pendingCount > 0 ? '#d97706' : '#17324d' }}>{pendingCount}</strong>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('verified')}
          className={`admin-kpi-tile ${activeFilter === 'verified' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Verified Credentials</span>
          <strong className="admin-kpi-val" style={{ color: '#059669' }}>{verifiedCount}</strong>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('rejected')}
          className={`admin-kpi-tile ${activeFilter === 'rejected' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Rejected</span>
          <strong className="admin-kpi-val" style={{ color: rejectedCount > 0 ? '#b91c1c' : '#17324d' }}>{rejectedCount}</strong>
        </button>
      </div>

      {/* 3. Filter & Search Bar */}
      <div className="cas-filter-bar" style={{ marginBottom: 16 }}>
        <div className="cas-search-wrap" style={{ maxWidth: 280 }}>
          <Search size={14} strokeWidth={1.5} />
          <input
            type="text"
            className="cas-input"
            placeholder="Search student, title, code..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <select
            className="cas-select"
            style={{ width: 'auto', minWidth: 130 }}
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            aria-label="Filter by student course"
          >
            <option value="all">All Courses</option>
            {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
          </select>

          <select
            className="cas-select"
            style={{ width: 'auto', minWidth: 140 }}
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value)}
            aria-label="Sort certificates"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="student-az">Student (A-Z)</option>
            <option value="course-az">Course (A-Z)</option>
          </select>
        </div>
      </div>

      {/* 4. Minimal Certificates Table */}
      <div className="cas-table-card">
        {filteredCertificates.length > 0 ? (
          <table className="cas-table cas-tabular">
            <thead>
              <tr>
                <th>Certificate</th>
                <th>Student</th>
                <th>Credential / Code</th>
                <th>Issue Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCertificates.map(cert => {
                const isVerified = cert.status === 'verified';
                const isPending = cert.status === 'pending';
                const isRejected = cert.status === 'rejected';
                const dotClass = isVerified ? 'cas-dot-emerald' : isPending ? 'cas-dot-amber' : 'cas-dot-zinc';
                const statusLabel = isVerified ? 'Verified' : isPending ? 'Pending' : 'Rejected';

                return (
                  <tr key={cert.id}>
                    <td>
                      <div className="cas-course-cell" style={{ cursor: 'pointer' }} onClick={() => setSelectedCert(cert)}>
                        {(cert.certificateImg || cert.fileData) ? (
                          <img className="cas-thumb" src={cert.certificateImg || cert.fileData} alt="" />
                        ) : (
                          <div className="cas-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cas-muted)' }}>
                            <Award size={16} strokeWidth={1.5} />
                          </div>
                        )}
                        <div>
                          <span className="cas-course-title">{cert.programTitle}</span>
                          <span className="cas-course-sub">{cert.issuer || 'Academic Partner'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="cas-course-title">{cert.studentName}</span>
                      {(cert.course || cert.studentCourse || cert.studentDepartment) && (
                        <span className="cas-course-sub">{cert.course || cert.studentCourse || cert.studentDepartment}</span>
                      )}
                    </td>
                    <td>
                      <span className="cas-course-title" style={{ fontFamily: 'monospace', fontSize: 12 }}>
                        {cert.credentialId || '—'}
                      </span>
                      {cert.verificationCode && (
                        <span className="cas-course-sub" style={{ color: '#059669' }}>{cert.verificationCode}</span>
                      )}
                    </td>
                    <td>{formatAdminDate(cert.issueDate)}</td>
                    <td>
                      <span className="cas-status-pill">
                        <span className={`cas-dot ${dotClass}`} />
                        <span>{statusLabel}</span>
                      </span>
                    </td>
                    <td>
                      <div className="cas-row-actions">
                        {!isVerified && (
                          <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => handleApprove(cert)} title="Approve & Verify">
                            <Check size={13} strokeWidth={1.5} />
                            <span>Approve</span>
                          </button>
                        )}
                        {!isRejected && (
                          <button type="button" className="cas-btn cas-btn-sm" onClick={() => openRejectModal(cert)} title="Reject">
                            Reject
                          </button>
                        )}
                        <button type="button" className="cas-btn cas-btn-sm" onClick={() => setSelectedCert(cert)} title="Inspect">
                          <Eye size={13} strokeWidth={1.5} />
                        </button>
                        {cert.fileData && (
                          <a href={cert.fileData} download={cert.fileName || 'certificate.svg'} className="cas-btn cas-btn-sm" title="Download" style={{ textDecoration: 'none' }}>
                            <Download size={13} strokeWidth={1.5} />
                          </a>
                        )}
                        <button type="button" className="cas-btn cas-btn-sm cas-btn-danger" onClick={() => setDeleteTarget(cert)} title="Delete">
                          <Trash2 size={13} strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--cas-muted)' }}>
            <Award size={32} strokeWidth={1.5} style={{ marginBottom: 8, opacity: 0.6 }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cas-ink)', marginBottom: 4 }}>No certificates found</div>
            <div style={{ fontSize: 12.5 }}>
              {searchQuery
                ? `No certificates matched "${searchQuery}".`
                : activeFilter !== 'all'
                ? `No certificates in "${activeFilter}" status.`
                : 'No certificates submitted by students yet.'}
            </div>
          </div>
        )}
      </div>

      {/* 5. Full Certificate Lightbox & Inspect Modal */}
      {selectedCert && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog large admin-cert-inspect-modal" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <div>
                <span className="minimal-admin-eyebrow">CREDENTIAL INSPECTOR</span>
                <h3>{selectedCert.programTitle}</h3>
                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                  Student: <strong>{selectedCert.studentName}</strong> • {selectedCert.studentDepartment || 'Academic details not added'}
                </p>
              </div>
              <button className="minimal-close-btn" onClick={() => setSelectedCert(null)}><X size={18} /></button>
            </div>

            <div className="minimal-modal-body admin-cert-modal-body">
              {/* Document Canvas Area */}
              <div className="admin-cert-modal-canvas">
                {(selectedCert.certificateImg || selectedCert.fileData) ? (
                  <img
                    src={selectedCert.certificateImg || selectedCert.fileData}
                    alt={selectedCert.programTitle}
                    className="admin-cert-modal-img"
                  />
                ) : (
                  <div className="admin-cert-fallback-canvas">
                    <Award size={64} color="#0d9488" />
                    <h4>{selectedCert.programTitle}</h4>
                    <p>Awarded to {selectedCert.studentName}</p>
                  </div>
                )}
              </div>

              {/* Side Metadata Card */}
              <div className="admin-cert-modal-sidebar">
                <div className="admin-cert-inspect-card">
                  <h4>Verification Status</h4>
                  {selectedCert.status === 'verified' ? (
                    <div className="admin-cert-status-callout verified">
                      <ShieldCheck size={20} color="#16a34a" />
                      <div>
                        <strong>Verified Credential</strong>
                        <span>Validated by {selectedCert.verifiedBy || 'Podar Academic Board'}</span>
                      </div>
                    </div>
                  ) : selectedCert.status === 'pending' ? (
                    <div className="admin-cert-status-callout pending">
                      <Clock size={20} color="#d97706" />
                      <div>
                        <strong>Awaiting Verification</strong>
                        <span>Submitted by student and pending review.</span>
                      </div>
                    </div>
                  ) : (
                    <div className="admin-cert-status-callout rejected">
                      <AlertTriangle size={20} color="#dc2626" />
                      <div>
                        <strong>Rejected Credential</strong>
                        <span>{selectedCert.adminRemarks || 'Declined by administration.'}</span>
                      </div>
                    </div>
                  )}

                  <div className="admin-inspect-fields">
                    <div className="inspect-field">
                      <span className="lbl">Official Verification Code</span>
                      <code className="val highlight">{selectedCert.verificationCode || 'Not yet issued'}</code>
                    </div>

                    <div className="inspect-field">
                      <span className="lbl">Credential ID</span>
                      <code className="val">{selectedCert.credentialId || 'N/A'}</code>
                    </div>

                    <div className="inspect-field">
                      <span className="lbl">Partner / Issuer</span>
                      <span className="val">{selectedCert.issuer || 'Podar Academic Board'}</span>
                    </div>

                    <div className="inspect-field">
                      <span className="lbl">Issue Date</span>
                      <span className="val">{formatAdminDate(selectedCert.issueDate)}</span>
                    </div>

                    <div className="inspect-field">
                      <span className="lbl">Submitted On</span>
                      <span className="val">{formatAdminDate(selectedCert.submittedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="admin-cert-modal-actions-side">
                  {selectedCert.status !== 'verified' && (
                    <button
                      type="button"
                      className="minimal-btn-primary"
                      onClick={() => {
                        handleApprove(selectedCert);
                        setSelectedCert(prev => ({
                          ...prev,
                          status: 'verified',
                          verificationCode: prev.verificationCode || `PODAR-VERIF-${Math.floor(100000 + Math.random() * 900000)}`
                        }));
                      }}
                    >
                      <Check size={16} />
                      <span>Approve & Verify</span>
                    </button>
                  )}

                  {selectedCert.fileData && (
                    <a
                      href={selectedCert.fileData}
                      download={selectedCert.fileName || 'certificate.svg'}
                      className="minimal-btn-secondary"
                      style={{ textAlign: 'center', textDecoration: 'none' }}
                    >
                      <Download size={16} />
                      <span>Download Document</span>
                    </a>
                  )}

                  <button
                    type="button"
                    className="minimal-btn-danger"
                    onClick={() => {
                      setDeleteTarget(selectedCert);
                    }}
                  >
                    <Trash2 size={16} />
                    <span>Delete Certificate</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Reject Remarks Modal */}
      {rejectModalCert && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Decline Certificate</h3>
              <button className="minimal-close-btn" onClick={() => setRejectModalCert(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p style={{ margin: '0 0 10px 0', fontSize: '13.5px', color: '#4b5563' }}>
                Please provide feedback for <strong>{rejectModalCert.studentName}</strong> regarding why their certificate for <em>"{rejectModalCert.programTitle}"</em> was declined:
              </p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {[
                  'Certificate image is blurry or unreadable.',
                  'Student name does not match enrollment record.',
                  'Missing official institution seal or verification QR/URL.',
                  'Course credential does not match syllabus requirements.'
                ].map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectRemarks(preset)}
                    style={{
                      fontSize: '11px',
                      padding: '4px 8px',
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      color: '#334155',
                      cursor: 'pointer'
                    }}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
              <div className="minimal-form-field">
                <textarea
                  rows={4}
                  placeholder="e.g. Scanned certificate is blurry. Please re-upload high-resolution PDF or SVG credential with visible verification URL."
                  value={rejectRemarks}
                  onChange={e => setRejectRemarks(e.target.value)}
                />
              </div>
              <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                💡 An official rejection notice with these remarks will be emailed directly to the student.
              </p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setRejectModalCert(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={handleConfirmReject}>
                Decline Submission
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Certificate</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p>
                Are you sure you want to permanently delete certificate <strong>"{deleteTarget.programTitle}"</strong> belonging to <strong>{deleteTarget.studentName}</strong>?
              </p>
              <p style={{ fontSize: '12px', color: '#dc2626', margin: '8px 0 0 0' }}>
                This action is permanent and cannot be undone.
              </p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDelete}>
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ========================================================
// 7. ADMIN MANAGE STUDENT DIRECTORY & ROSTER (Minimal & Professional)
// ========================================================
export function AdminStudentDirectoryView({ state, setState, session, notify, navigate }) {
  const students = state?.students || [];
  const roster = students.filter(student => Number(student.addedByAdmin) === 1 && student.email);

  const [activeTab, setActiveTab] = useState('students'); // 'students' | 'roster'
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [importing, setImporting] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Sync live students from MySQL on component mount
  useEffect(() => {
    fetch('/api/students', { credentials: 'same-origin' })
      .then(res => res.ok ? res.json() : null)
      .then(list => {
        if (Array.isArray(list)) {
          setState?.(prev => ({
            ...prev,
            students: list
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Form states for Add Student
  const [newStudent, setNewStudent] = useState({
    name: '',
    fathersName: '',
    phone: '',
    email: '',
    course: 'BCA',
    semester: 'Semester V',
    goal: 'Software Engineer',
    score: 0
  });

  const fileInputRef = useRef(null);

  // 1. Download .CSV Template
  const handleDownloadCsvTemplate = () => {
    const csvContent = "Student Name,Email\nAarav Sharma,aarav.sharma@example.com\nPriya Verma,priya.verma@example.com\n";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'student_roster_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify?.('Downloaded student_roster_template.csv');
  };

  // 2. Export Enrolled Students to CSV
  const handleExportStudentsCsv = () => {
    if (students.length === 0) {
      notify?.('No students to export.');
      return;
    }
    const headers = "Student Name,Father Name,Mobile Number,Course,Semester,Email,Career Goal,P-CARE Score,Completion %\n";
    const rows = students.map(s => {
      const escape = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      return [
        escape(s.name),
        escape(s.fathersName || ''),
        escape(s.phone),
        escape(s.course || 'BCA'),
        escape(s.semester || 'V'),
        escape(s.email || ''),
        escape(s.goal || ''),
        s.score || 0,
        s.completion || 0
      ].join(',');
    }).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `enrolled_students_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify?.('Exported student directory to CSV.');
  };

  // 3. Upload CSV / Excel Roster
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!jsonRows || jsonRows.length === 0) {
        throw new Error('The uploaded spreadsheet contains no data rows.');
      }

      const parsedStudents = jsonRows
        .map(row => {
          const fields = Object.fromEntries(Object.entries(row).map(([key, value]) => [
            key.toLowerCase().replace(/[^a-z]/g, ''), String(value ?? '').trim()
          ]));
          return {
            name: fields.studentname || fields.fullname || fields.name || fields.student || '',
            email: fields.email || fields.emailaddress || fields.studentemail || fields.emailid || fields.mail || ''
          };
        })
        .filter(row => row.name || row.email);

      // Send to server
      const resData = await requestJson('/api/students/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: parsedStudents })
      });


      if (Array.isArray(resData.students) && resData.students.length) {
        setState?.(prev => ({ ...prev, students: [...resData.students, ...(prev.students || [])] }));
      }
      const skipped = resData.skippedCount ? ` Skipped ${resData.skippedCount} row(s).` : '';
      const reason = resData.skipped?.[0]?.reason;
      notify?.(`Imported ${resData.importedCount} student(s).${skipped}${reason ? ' ' + reason + '.' : ''}`);
    } catch (err) {
      notify?.(err.message || 'Could not parse uploaded file.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  // 4. Create Single Student
  const handleCreateStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newStudent.email.trim())) {
      notify?.('Student name and a valid email address are required.');
      return;
    }
    const cleanPhone = newStudent.phone.replace(/\D/g, '').slice(-10);
    if (newStudent.phone.trim() && cleanPhone.length !== 10) {
      notify?.('Please enter a valid 10-digit mobile number.');
      return;
    }

    const studentRecord = {
      id: `student-${Date.now()}`,
      name: newStudent.name.trim(),
      fathersName: newStudent.fathersName.trim(),
      phone: cleanPhone || null,
      email: newStudent.email.trim(),
      course: newStudent.course,
      semester: newStudent.semester,
      goal: newStudent.goal.trim(),
      score: Number.isFinite(Number(newStudent.score)) ? Math.max(0, Number(newStudent.score)) : 0,
      completion: 0,
      applications: 0,
      projects: 0,
      certificates: 0,
      avatar: null
    };

    try {
      const data = await requestJson('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentRecord)
      });

      const finalRecord = { ...studentRecord, ...requireRecord(data, 'student') };

      setState?.(prev => ({
        ...prev,
        students: [finalRecord, ...(prev.students || []).filter(s => s.id !== finalRecord.id)]
      }));

      setShowAddModal(false);
      setNewStudent({
        name: '',
        fathersName: '',
        phone: '',
        email: '',
        course: 'BCA',
        semester: 'Semester V',
        goal: 'Software Engineer',
        score: 0
      });
      notify?.(`Student "${finalRecord.name}" enrolled successfully in database.`);
    } catch (err) {
      notify?.(err.message || 'Error saving student to database.');
    }
  };

  // 5. Update Student
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editStudent) return;

    try {
      const data = await requestJson(`/api/students/${editStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editStudent)
      });


      setState?.(prev => ({
        ...prev,
        students: (prev.students || []).map(s => s.id === editStudent.id ? { ...s, ...editStudent } : s)
      }));

      setEditStudent(null);
      notify?.(`Updated profile for ${editStudent.name}.`);
    } catch (err) {
      notify?.(err.message || 'Error updating student in database.');
    }
  };

  // 6. Delete Student
  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;

    try {
      const data = await requestJson(`/api/students/${deleteTarget.id}`, { method: 'DELETE' });


      setState?.(prev => ({
        ...prev,
        students: (prev.students || []).filter(s => s.id !== deleteTarget.id)
      }));

      setDeleteTarget(null);
      notify?.(`Deleted student account "${deleteTarget.name}".`);
    } catch (err) {
      notify?.(err.message || 'Error deleting student from database.');
    }
  };

  // Filtering
  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(s => {
      const matchSearch =
        !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.course && s.course.toLowerCase().includes(q)) ||
        (s.goal && s.goal.toLowerCase().includes(q));

      const matchCourse = courseFilter === 'all' || academicCourseOption(s.course) === courseFilter;
      return matchSearch && matchCourse;
    });
  }, [students, search, courseFilter]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter(r => {
      return (
        !q ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.email && r.email.toLowerCase().includes(q))
      );
    });
  }, [roster, search]);

  const avgScore = students.length > 0
    ? Math.round(students.reduce((acc, s) => acc + (Number(s.score) || 0), 0) / students.length)
    : 0;

  return (
    <div className="minimal-admin-container student-directory" style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Hidden file input for CSV/Excel upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
        style={{ display: 'none' }}
      />

      {/* 1. Header Section */}
      <div className="minimal-admin-header" style={{ marginBottom: 18 }}>
        <div>
          <span className="pp-eyebrow">ACADEMIC GOVERNANCE</span>
          <h2 className="minimal-admin-title">Student Directory</h2>
          <p className="minimal-admin-subtitle">Manage enrolled student accounts and CSV signup rosters.</p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="cas-btn cas-btn-sm"
            onClick={handleDownloadCsvTemplate}
            title="Download CSV template format with Student Name and Email columns"
            type="button"
          >
            <Download size={14} strokeWidth={1.5} />
            <span>CSV Template</span>
          </button>

          <button
            className="cas-btn cas-btn-sm"
            onClick={handleExportStudentsCsv}
            title="Export all student records to CSV"
            type="button"
          >
            <FileSpreadsheet size={14} strokeWidth={1.5} />
            <span>Export CSV</span>
          </button>

          <button
            className="cas-btn cas-btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            type="button"
          >
            <Upload size={14} strokeWidth={1.5} />
            <span>{importing ? 'Importing...' : 'Upload Roster'}</span>
          </button>

          <button
            className="cas-btn cas-btn-sm cas-btn-primary"
            onClick={() => setShowAddModal(true)}
            type="button"
          >
            <Plus size={14} strokeWidth={1.5} />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Minimal KPI Tiles */}
      <div className="admin-kpi-grid">
        <button
          type="button"
          onClick={() => setActiveTab('students')}
          className={`admin-kpi-tile ${activeTab === 'students' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Enrolled Students</span>
          <strong className="admin-kpi-val">{students.length}</strong>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          className={`admin-kpi-tile ${activeTab === 'roster' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Signup Roster</span>
          <strong className="admin-kpi-val">{roster.length}</strong>
        </button>

        <div className="admin-kpi-tile">
          <span className="admin-kpi-label">Avg P-CARE Score</span>
          <strong className="admin-kpi-val">{avgScore}%</strong>
        </div>

        <div className="admin-kpi-tile">
          <span className="admin-kpi-label">Active Applications</span>
          <strong className="admin-kpi-val">
            {students.reduce((acc, s) => acc + (Number(s.applications) || 0), 0)}
          </strong>
        </div>
      </div>

      {/* 3. Filter & Search Bar */}
      <div className="cas-filter-bar" style={{ marginBottom: 16 }}>
        <div className="cas-search-wrap" style={{ maxWidth: 320 }}>
          <Search size={14} strokeWidth={1.5} />
          <input
            type="text"
            className="cas-input"
            placeholder={activeTab === 'students' ? 'Search student, mobile, course...' : 'Search roster...'}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {activeTab === 'students' && (
          <select
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            className="cas-select"
            style={{ width: 'auto', minWidth: 140 }}
            aria-label="Filter students by course"
          >
            <option value="all">All Courses</option>
            {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
          </select>
        )}
      </div>

      {/* 4. CONTENT TAB 1: ENROLLED STUDENT ACCOUNTS */}
      {activeTab === 'students' && (
        <div className="cas-table-card" role="region" aria-label="Enrolled student accounts" tabIndex={0}>
          {filteredStudents.length > 0 ? (
            <table className="cas-table cas-tabular" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader">Student</th>
                  <th role="columnheader">Contact</th>
                  <th role="columnheader">Course &amp; Sem</th>
                  <th role="columnheader">Readiness</th>
                  <th role="columnheader" style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {filteredStudents.map((st) => {
                  const scorePct = Math.min(100, Math.max(0, Number(st.score || 0)));
                  return (
                    <tr role="row" key={st.id}>
                      <td role="cell" data-label="Student">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <ProfileAvatar
                            src={st?.avatar && typeof st.avatar === 'string' ? st.avatar : DEFAULT_STUDENT_AVATAR}
                            name={st.name}
                            alt={st.name}
                            className="avatar-img"
                            style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--cas-border)', flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <button
                              type="button"
                              className="link-button"
                              style={{ fontWeight: 600, color: 'var(--cas-ink)', textAlign: 'left', display: 'block', fontSize: 13.5 }}
                              onClick={() => navigate?.(`admin-student:${st.id}`)}
                            >
                              {st.name}
                            </button>
                            <span className="cas-course-sub">{st.goal || 'General Pathway'}</span>
                          </div>
                        </div>
                      </td>

                      <td role="cell" data-label="Contact">
                        <span className="cas-course-title">{st.phone || '—'}</span>
                        <span className="cas-course-sub">{st.email || 'No email'}</span>
                      </td>

                      <td role="cell" data-label="Course & semester">
                        <span className="cas-status-pill">
                          {st.course || 'BCA'} · {st.semester || 'V'}
                        </span>
                      </td>

                      <td role="cell" data-label="Readiness">
                        <div className="cas-retention-wrap" style={{ minWidth: 120 }}>
                          <div className="cas-retention-bar"><span style={{ width: `${scorePct}%` }} /></div>
                          <span>{scorePct}/100</span>
                        </div>
                      </td>

                      <td role="cell" data-label="Actions" style={{ textAlign: 'right' }}>
                        <div className="cas-row-actions" style={{ justifyContent: 'flex-end' }}>
                          <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate?.(`admin-student:${st.id}`)} title="Open student profile">
                            <Eye size={13} strokeWidth={1.5} />
                            <span>View</span>
                          </button>
                          <button type="button" className="cas-btn cas-btn-sm" onClick={() => setEditStudent(st)} title="Edit details">
                            <Pencil size={13} strokeWidth={1.5} />
                            <span>Edit</span>
                          </button>
                          <button type="button" className="cas-btn cas-btn-sm cas-btn-danger" onClick={() => setDeleteTarget(st)} title="Delete student">
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--cas-muted)' }}>
              <Users size={32} strokeWidth={1.5} style={{ marginBottom: 8, opacity: 0.6 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cas-ink)', marginBottom: 4 }}>No student accounts found</div>
              <div style={{ fontSize: 12.5 }}>Upload a CSV roster, click "Add Student", or adjust your search filter.</div>
            </div>
          )}
        </div>
      )}

      {/* 5. CONTENT TAB 2: COLLEGE SIGNUP ROSTER */}
      {activeTab === 'roster' && (
        <div className="cas-table-card" role="region" aria-label="College signup roster" tabIndex={0}>
          {filteredRoster.length > 0 ? (
            <table className="cas-table cas-tabular" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" style={{ width: '40%' }}>Student Name</th>
                  <th role="columnheader" style={{ width: '40%' }}>Eligible Email</th>
                  <th role="columnheader" style={{ width: '20%', textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {filteredRoster.map(item => {
                  const isRegistered = Number(item.isRegistered) === 1;
                  return (
                    <tr role="row" key={item.id}>
                      <td role="cell" data-label="Student">
                        <strong>{item.name}</strong>
                      </td>
                      <td role="cell" data-label="Eligible email" style={{ color: 'var(--cas-muted)' }}>
                        {item.email}
                      </td>
                      <td role="cell" data-label="Status" style={{ textAlign: 'right' }}>
                        <span className="cas-status-pill">
                          <span className={`cas-dot ${isRegistered ? 'cas-dot-emerald' : 'cas-dot-amber'}`} />
                          <span>{isRegistered ? 'Account Activated' : 'Pending Signup'}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--cas-muted)' }}>
              <FileSpreadsheet size={32} strokeWidth={1.5} style={{ marginBottom: 8, opacity: 0.6 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cas-ink)', marginBottom: 4 }}>No roster entries found</div>
              <div style={{ fontSize: 12.5 }}>Upload your college intake spreadsheet using the "Upload Roster" button above.</div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: ADD STUDENT                                     */}
      {/* ======================================================== */}
      {showAddModal && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog student-directory-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Enroll New Student</h3>
              <button className="minimal-close-btn" onClick={() => setShowAddModal(false)} type="button">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateStudent}>
              <div className="minimal-modal-body">
                <div className="student-form-grid">
                  <div className="minimal-form-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={newStudent.name}
                      onChange={e => setNewStudent({ ...newStudent, name: e.target.value })}
                    />
                  </div>
                  <div className="minimal-form-group">
                    <label>Father's Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Rajesh Sharma"
                      value={newStudent.fathersName}
                      onChange={e => setNewStudent({ ...newStudent, fathersName: e.target.value })}
                    />
                  </div>
                </div>

                <div className="student-form-grid">
                  <div className="minimal-form-group">
                    <label>10-Digit Mobile</label>
                    <input
                      type="tel"
                      pattern="[0-9]{10}"
                      placeholder="e.g. 9876543210"
                      maxLength={10}
                      value={newStudent.phone}
                      onChange={e => setNewStudent({ ...newStudent, phone: e.target.value.replace(/\D/g, '') })}
                    />
                  </div>
                  <div className="minimal-form-group">
                    <label>Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="student@example.com"
                      value={newStudent.email}
                      onChange={e => setNewStudent({ ...newStudent, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="student-form-grid">
                  <div className="minimal-form-group">
                    <label>Course</label>
                    <select
                      value={academicCourseOption(newStudent.course)}
                      onChange={e => setNewStudent({ ...newStudent, course: e.target.value })}
                    >
                      {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
                    </select>
                  </div>
                  <div className="minimal-form-group">
                    <label>Semester</label>
                    <select
                      value={newStudent.semester}
                      onChange={e => setNewStudent({ ...newStudent, semester: e.target.value })}
                    >
                      <option value="Semester I">Semester I</option>
                      <option value="Semester II">Semester II</option>
                      <option value="Semester III">Semester III</option>
                      <option value="Semester IV">Semester IV</option>
                      <option value="Semester V">Semester V</option>
                      <option value="Semester VI">Semester VI</option>
                    </select>
                  </div>
                </div>

                <div className="minimal-form-group" style={{ marginTop: '10px' }}>
                  <label>Career Ambition / Target Track</label>
                  <input
                    type="text"
                    placeholder="e.g. Full-Stack Web Developer, Cloud Engineer"
                    value={newStudent.goal}
                    onChange={e => setNewStudent({ ...newStudent, goal: e.target.value })}
                  />
                </div>
              </div>

              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  <Check size={14} />
                  <span>Enroll Student</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: EDIT STUDENT                                    */}
      {/* ======================================================== */}
      {editStudent && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog student-directory-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Edit Student Profile</h3>
              <button className="minimal-close-btn" onClick={() => setEditStudent(null)} type="button">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="minimal-modal-body">
                <div className="student-form-grid">
                  <div className="minimal-form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      required
                      value={editStudent.name}
                      onChange={e => setEditStudent({ ...editStudent, name: e.target.value })}
                    />
                  </div>
                  <div className="minimal-form-group">
                    <label>Mobile Number</label>
                    <input
                      type="tel"
                      pattern="[0-9]{10}"
                      value={editStudent.phone || ''}
                      onChange={e => setEditStudent({ ...editStudent, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="student-form-grid">
                  <div className="minimal-form-group">
                    <label>Course</label>
                    <select
                      value={academicCourseOption(editStudent.course)}
                      onChange={e => setEditStudent({ ...editStudent, course: e.target.value })}
                    >
                      {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
                    </select>
                  </div>
                  <div className="minimal-form-group">
                    <label>Semester</label>
                    <input
                      type="text"
                      value={editStudent.semester || ''}
                      placeholder="Enter semester"
                      onChange={e => setEditStudent({ ...editStudent, semester: e.target.value })}
                    />
                  </div>
                </div>

                <div className="minimal-form-group" style={{ marginTop: '10px' }}>
                  <label>Career Goal</label>
                  <input
                    type="text"
                    value={editStudent.goal || ''}
                    onChange={e => setEditStudent({ ...editStudent, goal: e.target.value })}
                  />
                </div>

                <div className="minimal-form-group" style={{ marginTop: '10px' }}>
                  <label>P-CARE Employability Score (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editStudent.score || 0}
                    onChange={e => setEditStudent({ ...editStudent, score: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={() => setEditStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  <Check size={14} />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: DELETE CONFIRMATION                             */}
      {/* ======================================================== */}
      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Student Account</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)} type="button">
                <X size={16} />
              </button>
            </div>
            <div className="minimal-modal-body">
              <p>
                Are you sure you want to delete student account <strong>"{deleteTarget.name}"</strong> ({deleteTarget.phone})?
              </p>
              <p style={{ fontSize: '12px', color: '#dc2626', margin: '8px 0 0 0' }}>
                This will remove their profile record from the active directory.
              </p>
            </div>
            <div className="minimal-modal-footer">
              <button type="button" className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button type="button" className="minimal-btn-danger" onClick={handleDeleteStudent}>
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
