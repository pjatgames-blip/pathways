import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  ArrowLeft,
  BookOpen,
  FileEdit,
  Calendar,
  BarChart3,
  Globe,
  Layers,
  Search,
  Trash2,
  ExternalLink,
  Upload,
  Check,
  ChevronUp,
  ChevronDown,
  Download,
  Clock,
  Eye
} from 'lucide-react';
import './course-admin-studio.css';

const SEO_STORAGE_KEY = 'podar-course-studio-seo';
const DEFAULT_THUMB = '/images/campus/podar-college.webp';

const STATUS_DOT = {
  Public: 'cas-dot-emerald',
  Scheduled: 'cas-dot-amber',
  Draft: 'cas-dot-zinc',
  Unlisted: 'cas-dot-blue'
};

function createEmptyCourse() {
  return {
    id: '',
    title: '',
    issuer: 'Podar Pathways',
    targetCourse: 'All',
    targetSemester: 'All',
    link: '',
    bannerImg: '',
    description: '',
    visibility: 'Public',
    restrictions: 'None',
    scheduledAt: '',
    deadline: '2026-12-31',
    tags: [],
    lessons: [],
    viewsCount: 0,
    avgCompletion: 0
  };
}

export function CourseAdminStudio({ state, setState, notify, navigate }) {
  const [activeModule, setActiveModule] = useState(null); // null = Home Tiles Hub
  const [courses, setCourses] = useState(() => state?.courses || []);
  const [clicks, setClicks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filters & Subviews
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState('All');
  const [analyticsTab, setAnalyticsTab] = useState('overview'); // overview | engagement | log
  const [selectedAnalyticsCourseId, setSelectedAnalyticsCourseId] = useState('all');
  const [analyticsFromLibrary, setAnalyticsFromLibrary] = useState(false);
  const [timeframe, setTimeframe] = useState('28d');
  const [auditSearch, setAuditSearch] = useState('');

  // Studio Editor State
  const [editorCourse, setEditorCourse] = useState(createEmptyCourse);
  const [tagInput, setTagInput] = useState('');
  const [scheduleInput, setScheduleInput] = useState('');
  const coverRef = useRef(null);

  // Inline schedule inputs per draft/scheduled row
  const [inlineDates, setInlineDates] = useState({});

  // SEO Metadata State
  const [seo, setSeo] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SEO_STORAGE_KEY) || 'null');
      if (saved) return saved;
    } catch {}
    return {
      siteTitle: 'Podar Pathways — Official Course & Career Catalog',
      metaDescription: 'Explore verified college courses, skill pathways, and industry certifications at Seth G.B. Podar College.',
      canonicalUrl: 'https://podarpathways.com/courses',
      schemaEnabled: true
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(SEO_STORAGE_KEY, JSON.stringify(seo));
    } catch {}
  }, [seo]);

  // Load live courses & click telemetry from backend SQL
  const refreshStudioData = async () => {
    setLoading(true);
    try {
      const [progRes, clicksRes] = await Promise.all([
        fetch('/api/programs?studio=1', { credentials: 'same-origin' }),
        fetch('/api/programs/all-clicks', { credentials: 'same-origin' })
      ]);
      if (progRes.ok) {
        const list = await progRes.json();
        if (Array.isArray(list)) {
          setCourses(list);
          setState?.(prev => ({ ...prev, courses: list.filter(c => (c.visibility || 'Public') === 'Public') }));
        }
      }
      if (clicksRes.ok) {
        const cData = await clicksRes.json();
        setClicks(Array.isArray(cData?.clicks) ? cData.clicks : []);
      }
    } catch {
      notify?.('Could not sync studio data from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshStudioData();
  }, []);

  // Escape key returns to Home Tiles Hub
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && activeModule) {
        setActiveModule(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModule]);

  // Derived KPI metrics
  const kpis = useMemo(() => {
    const total = courses.length;
    const published = courses.filter(c => (c.visibility || 'Public') === 'Public').length;
    const drafts = courses.filter(c => c.visibility === 'Draft').length;
    const scheduled = courses.filter(c => c.visibility === 'Scheduled').length;
    const totalEnrollments = courses.reduce((sum, c) => sum + Number(c.clickCount || 0), 0) || clicks.length;
    return { total, published, drafts, scheduled, totalEnrollments };
  }, [courses, clicks]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter(c => {
      const vis = c.visibility || 'Public';
      const matchVis = visFilter === 'All' || vis === visFilter;
      const matchSearch = !q || (c.title || '').toLowerCase().includes(q) || (c.issuer || '').toLowerCase().includes(q) || (c.targetCourse || '').toLowerCase().includes(q);
      return matchVis && matchSearch;
    });
  }, [courses, search, visFilter]);

  const draftCourses = useMemo(() => courses.filter(c => c.visibility === 'Draft'), [courses]);
  const scheduledCourses = useMemo(() => courses.filter(c => c.visibility === 'Scheduled'), [courses]);
  const publicCourses = useMemo(() => courses.filter(c => (c.visibility || 'Public') === 'Public'), [courses]);

  const openEditor = (course = null) => {
    if (course) {
      setEditorCourse({
        ...createEmptyCourse(),
        ...course,
        visibility: course.visibility || 'Public',
        restrictions: course.restrictions || 'None',
        tags: Array.isArray(course.tags) ? course.tags : [],
        lessons: Array.isArray(course.lessons) ? course.lessons : []
      });
      setScheduleInput(course.scheduledAt || '');
    } else {
      setEditorCourse(createEmptyCourse());
      setScheduleInput('');
    }
    setActiveModule('editor');
  };

  // Persist course create/update to MariaDB SQL
  const saveCourseToBackend = async (courseData, overrideVis = null, overrideScheduled = null) => {
    const visibility = overrideVis || courseData.visibility || 'Public';
    if (!courseData.title.trim()) {
      notify?.('Course title is required.');
      return;
    }
    if (visibility !== 'Draft' && !courseData.link.trim()) {
      notify?.('Course link is required to publish or schedule.');
      return;
    }
    if (visibility === 'Scheduled' && !(overrideScheduled || courseData.scheduledAt || scheduleInput)) {
      notify?.('Please choose a scheduled release date and time.');
      return;
    }

    setSaving(true);
    const payload = {
      ...courseData,
      visibility,
      scheduledAt: visibility === 'Scheduled' ? (overrideScheduled || scheduleInput || courseData.scheduledAt) : null,
      link: courseData.link.trim() || (visibility === 'Draft' ? '#' : '')
    };

    try {
      const isEdit = !!courseData.id;
      const res = await fetch(isEdit ? `/api/programs/${encodeURIComponent(courseData.id)}` : '/api/programs', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const saved = await res.json();
      if (!res.ok) throw new Error(saved?.error || 'Could not save course.');

      await refreshStudioData();
      notify?.(`Course saved as ${visibility}.`);
      setActiveModule(visibility === 'Draft' ? 'drafts' : visibility === 'Scheduled' ? 'scheduled' : 'library');
    } catch (err) {
      notify?.(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course) => {
    if (!window.confirm(`Delete "${course.title}" permanently?`)) return;
    try {
      const res = await fetch(`/api/programs/${encodeURIComponent(course.id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await refreshStudioData();
      notify?.('Course deleted.');
    } catch {
      notify?.('Could not delete course.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Student Name', 'Phone', 'Course', 'Department', 'Timestamp'];
    const rows = activeAnalyticsClicks.map(c => [
      `"${(c.studentName || '').replace(/"/g, '""')}"`,
      `"${c.studentPhone || ''}"`,
      `"${(c.programTitle || '').replace(/"/g, '""')}"`,
      `"${c.studentCourse || 'N/A'}"`,
      `"${c.clickedAt || ''}"`
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `course-clicks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Draft readiness check
  const getDraftReadiness = (c) => {
    const checks = [
      { label: 'Thumbnail', ok: !!c.bannerImg },
      { label: 'Description', ok: !!(c.description && c.description.trim().length > 10) },
      { label: 'Tags', ok: Array.isArray(c.tags) && c.tags.length > 0 },
      { label: 'Lessons', ok: Array.isArray(c.lessons) && c.lessons.length > 0 }
    ];
    const done = checks.filter(x => x.ok).length;
    return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(x => !x.ok).map(x => x.label) };
  };

  // Cover upload handler
  const handleCoverFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setEditorCourse(prev => ({ ...prev, bannerImg: ev.target.result }));
    reader.readAsDataURL(file);
  };

  // Lesson Playlist helpers
  const addLesson = () => {
    setEditorCourse(prev => ({
      ...prev,
      lessons: [
        ...(prev.lessons || []),
        { id: 'les-' + Date.now(), title: `Lesson ${(prev.lessons?.length || 0) + 1}`, duration: '15m', type: 'Video', freePreview: false }
      ]
    }));
  };

  const moveLesson = (idx, dir) => {
    setEditorCourse(prev => {
      const list = [...(prev.lessons || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, lessons: list };
    });
  };

  const courseClicksMap = useMemo(() => {
    const map = {};
    for (const ck of clicks) {
      const key = String(ck.programId || '');
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(ck);
    }
    return map;
  }, [clicks]);

  const selectedAnalyticsCourse = useMemo(
    () => (selectedAnalyticsCourseId === 'all' ? null : courses.find(c => String(c.id) === String(selectedAnalyticsCourseId)) || null),
    [courses, selectedAnalyticsCourseId]
  );

  const activeAnalyticsClicks = useMemo(
    () => (selectedAnalyticsCourseId === 'all' ? clicks : clicks.filter(ck => String(ck.programId) === String(selectedAnalyticsCourseId))),
    [clicks, selectedAnalyticsCourseId]
  );

  const filteredClicks = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return activeAnalyticsClicks.filter(
      c => !q || (c.studentName || '').toLowerCase().includes(q) || (c.programTitle || '').toLowerCase().includes(q) || (c.studentPhone || '').includes(q) || (c.rollNo || '').toLowerCase().includes(q)
    );
  }, [activeAnalyticsClicks, auditSearch]);

  // SVG Trend Data (real daily click counts from SQL)
  const trendPoints = useMemo(() => {
    const days = timeframe === '7d' ? 7 : timeframe === '28d' ? 14 : 20;
    const byDate = {};
    for (const ck of activeAnalyticsClicks) {
      const d = (ck.clickedAt || '').slice(0, 10);
      if (d) byDate[d] = (byDate[d] || 0) + 1;
    }
    const today = new Date();
    return Array.from({ length: days }, (_, idx) => {
      const dt = new Date(today);
      dt.setDate(today.getDate() - (days - 1 - idx));
      const key = dt.toISOString().slice(0, 10);
      return byDate[key] || 0;
    });
  }, [activeAnalyticsClicks, timeframe]);

  // =========================================================================
  // VIEW 1: HOME TILES HUB (NO navbar, NO sidebar, NO tabs)
  // =========================================================================
  if (!activeModule) {
    const modules = [
      { id: 'library', title: 'Uploaded Courses', desc: 'Manage published, unlisted, and archived courses in a content library.', count: courses.length, icon: Layers },
      { id: 'drafts', title: 'Drafts', desc: 'Review unpublished drafts with readiness checks and quick publishing.', count: kpis.drafts, icon: FileEdit },
      { id: 'editor', title: 'Create / Edit Course', desc: 'Split-pane upload studio with live 16:9 student card preview & lessons.', count: 'Studio', icon: Plus },
      { id: 'scheduled', title: 'Scheduled Courses', desc: 'Manage queued course premieres, reschedule dates, or publish now.', count: kpis.scheduled, icon: Calendar },
      { id: 'analytics', title: 'Student Clicks & Analytics', desc: 'Track daily trends, engagement, and full student click audit logs.', count: clicks.length, icon: BarChart3 },
      { id: 'seo', title: 'Google Search & Explore Preview', desc: 'Configure SEO metadata, SERP preview, and public catalog directory.', count: kpis.published, icon: Globe }
    ];

    return (
      <div className="cas-root">
        <div className="cas-hub">
          <header className="cas-hub-header">
            <div className="cas-hub-title-wrap" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
              <span className="pp-eyebrow">COURSE MANAGEMENT</span>
              <h1 className="cas-hub-title">Course Studio</h1>
              <p className="pp-subtitle">Create, schedule, and track student course engagement.</p>
            </div>
            <button type="button" className="cas-btn cas-btn-primary" onClick={() => openEditor(null)}>
              <Plus size={15} strokeWidth={1.5} />
              <span>New Course</span>
            </button>
          </header>

          {/* 4 Clickable KPI Summary Tiles */}
          <section className="cas-kpi-grid" aria-label="Course KPIs">
            <button type="button" className="cas-kpi-tile" onClick={() => { setVisFilter('All'); setActiveModule('library'); }}>
              <span className="cas-kpi-label">Total Courses</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.total}</span>
                <span className="cas-kpi-delta">Catalog</span>
              </div>
            </button>

            <button type="button" className="cas-kpi-tile" onClick={() => { setVisFilter('Public'); setActiveModule('library'); }}>
              <span className="cas-kpi-label">Published Live</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.published}</span>
                <span className="cas-kpi-delta">Public</span>
              </div>
            </button>

            <button type="button" className="cas-kpi-tile" onClick={() => setActiveModule('analytics')}>
              <span className="cas-kpi-label">Total Enrollments</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.totalEnrollments}</span>
                <span className="cas-kpi-delta">{clicks.length > 0 ? 'Live' : '0 clicks'}</span>
              </div>
            </button>

            <button type="button" className="cas-kpi-tile" onClick={() => setActiveModule('drafts')}>
              <span className="cas-kpi-label">Drafts Pending Review</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.drafts}</span>
                <span className="cas-kpi-delta" style={{ color: '#71717A' }}>Queue</span>
              </div>
            </button>
          </section>

          {/* 6 Interactive Module Tiles (3x2) */}
          <section className="cas-module-grid" aria-label="Studio modules">
            {modules.map(({ id, title, desc, count, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className="cas-module-tile"
                onClick={() => id === 'editor' ? openEditor(null) : setActiveModule(id)}
              >
                <div className="cas-module-tile-top">
                  <Icon size={18} strokeWidth={1.5} />
                  <span className="cas-module-count">{count}</span>
                </div>
                <h2 className="cas-module-title">{title}</h2>
                <p className="cas-module-desc">{desc}</p>
              </button>
            ))}
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: FULL-SCREEN MODULE WORKSPACE
  // =========================================================================
  const moduleTitles = {
    library: ['Uploaded Courses', filteredLibrary.length],
    drafts: ['Drafts', draftCourses.length],
    editor: [editorCourse.id ? 'Edit Course' : 'Create Course', `${editorCourse.lessons?.length || 0} lessons`],
    scheduled: ['Scheduled Courses', scheduledCourses.length],
    analytics: [selectedAnalyticsCourse ? `${selectedAnalyticsCourse.title} — Analytics` : 'Student Clicks & Analytics', activeAnalyticsClicks.length],
    seo: ['Google Search & Explore Preview', publicCourses.length]
  };
  const [wsTitle, wsCount] = moduleTitles[activeModule] || ['Studio', 0];

  return (
    <div className="cas-root">
      <div className="cas-workspace">
        {/* Sticky 56px Top Bar */}
        <header className="cas-topbar">
          <div className="cas-topbar-left">
            <button
              type="button"
              className="cas-btn cas-btn-sm"
              onClick={() => {
                if (activeModule === 'analytics' && analyticsFromLibrary) {
                  setAnalyticsFromLibrary(false);
                  setSelectedAnalyticsCourseId('all');
                  setActiveModule('library');
                } else {
                  setAnalyticsFromLibrary(false);
                  setSelectedAnalyticsCourseId('all');
                  setActiveModule(null);
                }
              }}
            >
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>{activeModule === 'analytics' && analyticsFromLibrary ? 'Back to Courses' : 'Back'}</span>
            </button>
            <h1 className="cas-topbar-title">{wsTitle}</h1>
            <span className="cas-topbar-badge">{wsCount}</span>
          </div>

          <div className="cas-topbar-actions">
            {activeModule === 'analytics' && (
              <button type="button" className="cas-btn cas-btn-sm" onClick={handleExportCsv}>
                <Download size={14} strokeWidth={1.5} />
                <span>Export CSV</span>
              </button>
            )}
            {activeModule !== 'editor' && (
              <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => openEditor(null)}>
                <Plus size={14} strokeWidth={1.5} />
                <span>New Course</span>
              </button>
            )}
          </div>
        </header>

        <main className="cas-workspace-body">
          {/* MODULE 1: UPLOADED COURSES (CONTENT LIBRARY) */}
          {activeModule === 'library' && (
            <>
              <div className="cas-filter-bar">
                <div className="cas-search-wrap">
                  <Search size={14} strokeWidth={1.5} />
                  <input
                    className="cas-input"
                    placeholder="Search courses, instructors, departments..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <div className="cas-filter-pills">
                  {['All', 'Public', 'Unlisted', 'Draft', 'Scheduled'].map(v => (
                    <button key={v} type="button" className={`cas-pill ${visFilter === v ? 'active' : ''}`} onClick={() => setVisFilter(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cas-table-card">
                <table className="cas-table cas-tabular">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Visibility</th>
                      <th>Restrictions</th>
                      <th>Date</th>
                      <th>Views</th>
                      <th>Enrollments</th>
                      <th>Avg Completion</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLibrary.length > 0 ? filteredLibrary.map(c => {
                      const vis = c.visibility || 'Public';
                      const retention = Math.min(100, Math.max(0, Number(c.avgCompletion || 0)));
                      return (
                        <tr key={c.id}>
                          <td>
                            <div className="cas-course-cell">
                              <img className="cas-thumb" src={c.bannerImg || DEFAULT_THUMB} alt="" onError={e => { e.currentTarget.src = DEFAULT_THUMB; }} />
                              <div>
                                <span className="cas-course-title">{c.title}</span>
                                <span className="cas-course-sub">{c.issuer || 'Podar Pathways'} · {(c.lessons?.length || 0)} lessons</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="cas-status-pill">
                              <span className={`cas-dot ${STATUS_DOT[vis] || 'cas-dot-zinc'}`} />
                              {vis}
                            </span>
                          </td>
                          <td>{c.restrictions || 'None'}</td>
                          <td>{(c.createdAt || '').slice(0, 10) || c.deadline}</td>
                          <td>{c.viewsCount || c.clickCount || 0}</td>
                          <td>{c.clickCount || 0}</td>
                          <td>
                            <div className="cas-retention-wrap">
                              <div className="cas-retention-bar"><span style={{ width: `${retention}%` }} /></div>
                              <span>{retention}%</span>
                            </div>
                          </td>
                          <td>
                            <div className="cas-row-actions">
                              <button type="button" className="cas-btn cas-btn-sm" onClick={() => openEditor(c)}>Edit</button>
                              <button type="button" className="cas-btn cas-btn-sm" onClick={() => { setSelectedAnalyticsCourseId(c.id); setAnalyticsFromLibrary(true); setAnalyticsTab('overview'); setActiveModule('analytics'); }}>Analytics</button>
                              <button type="button" className="cas-btn cas-btn-sm" onClick={() => setActiveModule('seo')} title="View on Explore"><ExternalLink size={13} strokeWidth={1.5} /></button>
                              <button type="button" className="cas-btn cas-btn-sm cas-btn-danger" onClick={() => handleDeleteCourse(c)} title="Delete"><Trash2 size={13} strokeWidth={1.5} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#71717A' }}>No courses match the current filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* MODULE 2: DRAFTS (UNPUBLISHED STUDIO) */}
          {activeModule === 'drafts' && (
            <div className="cas-table-card">
              <table className="cas-table cas-tabular">
                <thead>
                  <tr>
                    <th>Draft Course</th>
                    <th>Readiness</th>
                    <th>Missing Items</th>
                    <th>Schedule Release</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {draftCourses.length > 0 ? draftCourses.map(c => {
                    const ready = getDraftReadiness(c);
                    return (
                      <tr key={c.id}>
                        <td>
                          <div className="cas-course-cell">
                            <img className="cas-thumb" src={c.bannerImg || DEFAULT_THUMB} alt="" />
                            <div>
                              <span className="cas-course-title">{c.title}</span>
                              <span className="cas-course-sub">{c.targetCourse || 'All'} · {c.issuer}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="cas-retention-wrap">
                            <div className="cas-retention-bar"><span style={{ width: `${ready.pct}%` }} /></div>
                            <span>{ready.pct}%</span>
                          </div>
                        </td>
                        <td style={{ color: '#71717A' }}>{ready.missing.length ? ready.missing.join(', ') : 'Ready'}</td>
                        <td>
                          <div className="cas-row-actions">
                            <input
                              type="datetime-local"
                              className="cas-input"
                              style={{ width: 175 }}
                              value={inlineDates[c.id] || ''}
                              onChange={e => setInlineDates(prev => ({ ...prev, [c.id]: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="cas-btn cas-btn-sm"
                              onClick={() => saveCourseToBackend(c, 'Scheduled', inlineDates[c.id])}
                            >
                              Schedule
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="cas-row-actions">
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => openEditor(c)}>Resume Editor</button>
                            <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => saveCourseToBackend(c, 'Public')}>Publish Public</button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#71717A' }}>No draft courses pending review.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MODULE 3: CREATE / EDIT COURSE (SPLIT-PANE UPLOAD WIZARD) */}
          {activeModule === 'editor' && (
            <div className="cas-wizard-grid">
              <div className="cas-card">
                <div className="cas-field">
                  <label>Course Title *</label>
                  <input className="cas-input" placeholder="e.g. Applied Full-Stack Engineering" value={editorCourse.title} onChange={e => setEditorCourse(p => ({ ...p, title: e.target.value }))} />
                </div>

                <div className="cas-field-row">
                  <div className="cas-field">
                    <label>Department / Target Course</label>
                    <select className="cas-select" value={editorCourse.targetCourse} onChange={e => setEditorCourse(p => ({ ...p, targetCourse: e.target.value }))}>
                      {['All', 'BCA', 'MCA', 'BBA', 'MBA'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="cas-field">
                    <label>Instructor / Provider *</label>
                    <input className="cas-input" value={editorCourse.issuer} onChange={e => setEditorCourse(p => ({ ...p, issuer: e.target.value }))} />
                  </div>
                </div>

                <div className="cas-field-row">
                  <div className="cas-field">
                    <label>Official Course URL</label>
                    <input className="cas-input" placeholder="https://..." value={editorCourse.link} onChange={e => setEditorCourse(p => ({ ...p, link: e.target.value }))} />
                  </div>
                  <div className="cas-field">
                    <label>Restrictions</label>
                    <select className="cas-select" value={editorCourse.restrictions} onChange={e => setEditorCourse(p => ({ ...p, restrictions: e.target.value }))}>
                      <option value="None">None</option>
                      <option value="Prerequisites Required">Prerequisites Required</option>
                      <option value="Department Approval">Department Approval</option>
                    </select>
                  </div>
                </div>

                <div className="cas-field">
                  <label>Description</label>
                  <textarea className="cas-textarea" rows={3} value={editorCourse.description} onChange={e => setEditorCourse(p => ({ ...p, description: e.target.value }))} placeholder="Concise overview of course outcomes..." />
                </div>

                <div className="cas-field">
                  <label>Discoverability Tags</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="cas-input"
                      placeholder="Add tag & press Enter"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const t = tagInput.trim();
                          if (t && !editorCourse.tags.includes(t)) {
                            setEditorCourse(p => ({ ...p, tags: [...p.tags, t] }));
                          }
                          setTagInput('');
                        }
                      }}
                    />
                    <button type="button" className="cas-btn" onClick={() => {
                      const t = tagInput.trim();
                      if (t && !editorCourse.tags.includes(t)) setEditorCourse(p => ({ ...p, tags: [...p.tags, t] }));
                      setTagInput('');
                    }}>Add</button>
                  </div>
                  {editorCourse.tags.length > 0 && (
                    <div className="cas-filter-pills" style={{ marginTop: 8 }}>
                      {editorCourse.tags.map(t => (
                        <button key={t} type="button" className="cas-pill" onClick={() => setEditorCourse(p => ({ ...p, tags: p.tags.filter(x => x !== t) }))}>
                          #{t} ×
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Lesson Playlist Builder */}
                <div className="cas-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Course Modules & Lesson Playlist ({editorCourse.lessons?.length || 0})</label>
                    <button type="button" className="cas-btn cas-btn-sm" onClick={addLesson}>+ Add Lesson</button>
                  </div>
                  {(editorCourse.lessons || []).map((les, idx) => (
                    <div key={les.id || idx} className="cas-lesson-row">
                      <input
                        className="cas-input"
                        style={{ flex: 2, minWidth: 140 }}
                        value={les.title}
                        onChange={e => setEditorCourse(p => ({ ...p, lessons: p.lessons.map((l, i) => i === idx ? { ...l, title: e.target.value } : l) }))}
                      />
                      <input
                        className="cas-input"
                        style={{ width: 64 }}
                        value={les.duration}
                        onChange={e => setEditorCourse(p => ({ ...p, lessons: p.lessons.map((l, i) => i === idx ? { ...l, duration: e.target.value } : l) }))}
                      />
                      <select
                        className="cas-select"
                        style={{ width: 96 }}
                        value={les.type}
                        onChange={e => setEditorCourse(p => ({ ...p, lessons: p.lessons.map((l, i) => i === idx ? { ...l, type: e.target.value } : l) }))}
                      >
                        <option value="Video">Video</option>
                        <option value="Reading">Reading</option>
                        <option value="Lab">Lab</option>
                      </select>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={!!les.freePreview}
                          onChange={e => setEditorCourse(p => ({ ...p, lessons: p.lessons.map((l, i) => i === idx ? { ...l, freePreview: e.target.checked } : l) }))}
                        />
                        Free
                      </label>
                      <button type="button" className="cas-btn cas-btn-sm" onClick={() => moveLesson(idx, -1)}><ChevronUp size={13} /></button>
                      <button type="button" className="cas-btn cas-btn-sm" onClick={() => moveLesson(idx, 1)}><ChevronDown size={13} /></button>
                      <button type="button" className="cas-btn cas-btn-sm cas-btn-danger" onClick={() => setEditorCourse(p => ({ ...p, lessons: p.lessons.filter((_, i) => i !== idx) }))}><Trash2 size={13} /></button>
                    </div>
                  ))}
                </div>

                {/* Visibility & Publish Bar */}
                <div className="cas-publish-bar">
                  <button type="button" className="cas-btn" disabled={saving} onClick={() => saveCourseToBackend(editorCourse, 'Draft')}>Save as Draft</button>
                  <button type="button" className="cas-btn" disabled={saving} onClick={() => saveCourseToBackend(editorCourse, 'Unlisted')}>Save as Unlisted</button>
                  <input type="datetime-local" className="cas-input" style={{ width: 185 }} value={scheduleInput} onChange={e => setScheduleInput(e.target.value)} />
                  <button type="button" className="cas-btn" disabled={saving} onClick={() => saveCourseToBackend(editorCourse, 'Scheduled', scheduleInput)}>Schedule Release</button>
                  <button type="button" className="cas-btn cas-btn-primary" disabled={saving} onClick={() => saveCourseToBackend(editorCourse, 'Public')}>
                    {saving ? 'Saving…' : 'Publish Public Now'}
                  </button>
                </div>
              </div>

              {/* Sticky Right: 16:9 Live Student Card Preview */}
              <aside className="cas-card cas-preview-sticky">
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 10 }}>Live 16:9 Student Card Preview</span>
                <input type="file" ref={coverRef} accept="image/*" style={{ display: 'none' }} onChange={handleCoverFile} />
                <div className="cas-preview-cover" onClick={() => coverRef.current?.click()}>
                  {editorCourse.bannerImg ? (
                    <img src={editorCourse.bannerImg} alt="Course cover preview" />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--cas-muted)', fontSize: 12 }}>
                      <Upload size={18} strokeWidth={1.5} />
                      <span>Click to upload 16:9 cover image</span>
                    </div>
                  )}
                  <div className="cas-preview-overlay">
                    <Upload size={18} strokeWidth={1.5} />
                    <span>{editorCourse.bannerImg ? 'Change 16:9 Cover' : 'Upload 16:9 Cover'}</span>
                  </div>
                </div>
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 4 }}>
                  {editorCourse.title || 'Untitled Course'}
                </strong>
                <span style={{ fontSize: 12.5, color: '#71717A', display: 'block', marginBottom: 10 }}>
                  {editorCourse.issuer || 'Podar Pathways'} · {editorCourse.targetCourse} · {editorCourse.lessons?.length || 0} lessons
                </span>
                <p style={{ fontSize: 12.5, color: '#52525B', margin: 0, lineHeight: 1.5 }}>
                  {editorCourse.description || 'Your course description preview appears here.'}
                </p>
              </aside>
            </div>
          )}

          {/* MODULE 4: SCHEDULED COURSES */}
          {activeModule === 'scheduled' && (
            <div className="cas-table-card">
              <table className="cas-table cas-tabular">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Scheduled Release</th>
                    <th>Reschedule</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduledCourses.length > 0 ? scheduledCourses.map(c => (
                    <tr key={c.id}>
                      <td>
                        <div className="cas-course-cell">
                          <img className="cas-thumb" src={c.bannerImg || DEFAULT_THUMB} alt="" />
                          <div>
                            <span className="cas-course-title">{c.title}</span>
                            <span className="cas-course-sub">{c.issuer}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cas-status-pill">
                          <span className="cas-dot cas-dot-amber" />
                          {c.scheduledAt || 'Pending date'}
                        </span>
                      </td>
                      <td>
                        <div className="cas-row-actions">
                          <input
                            type="datetime-local"
                            className="cas-input"
                            style={{ width: 175 }}
                            value={inlineDates[c.id] ?? c.scheduledAt ?? ''}
                            onChange={e => setInlineDates(prev => ({ ...prev, [c.id]: e.target.value }))}
                          />
                          <button type="button" className="cas-btn cas-btn-sm" onClick={() => saveCourseToBackend(c, 'Scheduled', inlineDates[c.id] || c.scheduledAt)}>Update</button>
                        </div>
                      </td>
                      <td>
                        <div className="cas-row-actions">
                          <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => saveCourseToBackend(c, 'Public')}>Publish Now</button>
                          <button type="button" className="cas-btn cas-btn-sm" onClick={() => saveCourseToBackend(c, 'Draft')}>Move to Draft</button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#71717A' }}>No scheduled releases queued.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MODULE 5: STUDENT CLICKS & ANALYTICS */}
          {activeModule === 'analytics' && selectedAnalyticsCourse && (
            <>
              <div className="cas-kpi-grid" style={{ marginBottom: 16 }}>
                <div className="cas-kpi-tile" style={{ cursor: 'default' }}>
                  <span className="cas-kpi-label">Total Persons Clicked</span>
                  <div className="cas-kpi-value-row">
                    <span className="cas-kpi-value">{activeAnalyticsClicks.length}</span>
                  </div>
                </div>
                <div className="cas-kpi-tile" style={{ cursor: 'default' }}>
                  <span className="cas-kpi-label">Views</span>
                  <div className="cas-kpi-value-row">
                    <span className="cas-kpi-value">{selectedAnalyticsCourse.viewsCount || selectedAnalyticsCourse.clickCount || activeAnalyticsClicks.length}</span>
                  </div>
                </div>
                <div className="cas-kpi-tile" style={{ cursor: 'default' }}>
                  <span className="cas-kpi-label">Avg Completion</span>
                  <div className="cas-kpi-value-row">
                    <span className="cas-kpi-value">{selectedAnalyticsCourse.avgCompletion || 0}%</span>
                  </div>
                </div>
                <div className="cas-kpi-tile" style={{ cursor: 'default' }}>
                  <span className="cas-kpi-label">Department / Status</span>
                  <div className="cas-kpi-value-row">
                    <span className="cas-kpi-value" style={{ fontSize: 16 }}>{selectedAnalyticsCourse.targetCourse || 'All'} · {selectedAnalyticsCourse.visibility || 'Public'}</span>
                  </div>
                </div>
              </div>

              <div className="cas-filter-bar">
                <div className="cas-search-wrap">
                  <Search size={14} strokeWidth={1.5} />
                  <input className="cas-input" placeholder="Search student name, roll no, or phone..." value={auditSearch} onChange={e => setAuditSearch(e.target.value)} />
                </div>
                <div className="cas-filter-pills">
                  {['7d', '28d', 'Lifetime'].map(tf => (
                    <button key={tf} type="button" className={`cas-pill ${timeframe === tf ? 'active' : ''}`} onClick={() => setTimeframe(tf)}>{tf}</button>
                  ))}
                </div>
              </div>

              <div className="cas-chart-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 14 }}>{selectedAnalyticsCourse.title} — Daily Clicks ({timeframe})</strong>
                  <span className="cas-tabular" style={{ fontSize: 12, color: 'var(--cas-muted)' }}>
                    {activeAnalyticsClicks.length} total {activeAnalyticsClicks.length === 1 ? 'person' : 'persons'} clicked
                  </span>
                </div>
                <svg viewBox="0 0 600 140" style={{ width: '100%', height: 150, display: 'block' }}>
                  <polyline
                    fill="none"
                    stroke="var(--cas-accent, #2878b7)"
                    strokeWidth="2"
                    points={trendPoints.map((val, idx) => {
                      const max = Math.max(...trendPoints, 1);
                      const x = (idx / Math.max(1, trendPoints.length - 1)) * 580 + 10;
                      const y = 125 - (val / max) * 105;
                      return `${x},${y}`;
                    }).join(' ')}
                  />
                </svg>
              </div>

              <div className="cas-table-card">
                <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 14 }}>Persons Who Clicked — {selectedAnalyticsCourse.title}</strong>
                  <span className="cas-tabular" style={{ fontSize: 12, color: 'var(--cas-muted)' }}>
                    Showing {filteredClicks.length} of {activeAnalyticsClicks.length} {activeAnalyticsClicks.length === 1 ? 'person' : 'persons'}
                  </span>
                </div>
                <table className="cas-table cas-tabular">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Roll No / Phone</th>
                      <th>Course &amp; Semester</th>
                      <th>Clicked At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClicks.length > 0 ? filteredClicks.map((ck, idx) => (
                      <tr key={ck.id}>
                        <td>{idx + 1}</td>
                        <td><strong>{ck.studentName || 'Student'}</strong></td>
                        <td>{ck.rollNo || ck.studentPhone || '—'}</td>
                        <td>{[ck.studentCourse, ck.studentSemester].filter(Boolean).join(' · ') || '—'}</td>
                        <td>{ck.clickedAt || '—'}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--cas-muted)' }}>No students have clicked this course yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeModule === 'analytics' && !selectedAnalyticsCourse && (
            <>
              <div className="cas-filter-bar" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                  <select
                    className="cas-select"
                    style={{ maxWidth: 340 }}
                    value={selectedAnalyticsCourseId}
                    onChange={e => setSelectedAnalyticsCourseId(e.target.value)}
                    aria-label="Select course for analytics"
                  >
                    <option value="all">All Courses ({clicks.length} total person clicks)</option>
                    {courses.map(c => {
                      const count = (courseClicksMap[String(c.id)] || []).length;
                      return (
                        <option key={c.id} value={c.id}>
                          {c.title} ({count} {count === 1 ? 'person' : 'persons'})
                        </option>
                      );
                    })}
                  </select>
                  {selectedAnalyticsCourseId !== 'all' && (
                    <button type="button" className="cas-btn cas-btn-sm" onClick={() => setSelectedAnalyticsCourseId('all')}>
                      Show All Courses
                    </button>
                  )}
                </div>
                <span className="cas-status-pill cas-tabular">
                  <strong>{activeAnalyticsClicks.length}</strong> Total {activeAnalyticsClicks.length === 1 ? 'Person' : 'Persons'} Clicked
                </span>
              </div>

              <div className="cas-filter-bar">
                <div className="cas-filter-pills">
                  {[['overview', 'Overview & Person Clicks'], ['engagement', 'Engagement & Retention'], ['log', 'Student Click Audit Log']].map(([id, label]) => (
                    <button key={id} type="button" className={`cas-pill ${analyticsTab === id ? 'active' : ''}`} onClick={() => setAnalyticsTab(id)}>
                      {label}
                    </button>
                  ))}
                </div>
                {analyticsTab === 'overview' && (
                  <div className="cas-filter-pills">
                    {['7d', '28d', 'Lifetime'].map(tf => (
                      <button key={tf} type="button" className={`cas-pill ${timeframe === tf ? 'active' : ''}`} onClick={() => setTimeframe(tf)}>{tf}</button>
                    ))}
                  </div>
                )}
              </div>

              {analyticsTab === 'overview' && (
                <>
                  <div className="cas-chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14 }}>
                        {selectedAnalyticsCourse ? `${selectedAnalyticsCourse.title} — Daily Clicks (${timeframe})` : `All Courses — Daily Views & Clicks (${timeframe})`}
                      </strong>
                      <span className="cas-tabular" style={{ fontSize: 12, color: 'var(--cas-muted)' }}>
                        {activeAnalyticsClicks.length} total {activeAnalyticsClicks.length === 1 ? 'person' : 'persons'} clicked
                      </span>
                    </div>
                    <svg viewBox="0 0 600 140" style={{ width: '100%', height: 150, display: 'block' }}>
                      <polyline
                        fill="none"
                        stroke="var(--cas-accent, #2878b7)"
                        strokeWidth="2"
                        points={trendPoints.map((val, idx) => {
                          const max = Math.max(...trendPoints, 1);
                          const x = (idx / Math.max(1, trendPoints.length - 1)) * 580 + 10;
                          const y = 125 - (val / max) * 105;
                          return `${x},${y}`;
                        }).join(' ')}
                      />
                    </svg>
                  </div>

                  {selectedAnalyticsCourseId === 'all' ? (
                    <div className="cas-table-card">
                      <table className="cas-table cas-tabular">
                        <thead>
                          <tr>
                            <th>Course</th>
                            <th>Department</th>
                            <th>Total Persons Clicked</th>
                            <th>Students (Names)</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {courses.map(c => {
                            const cClicks = courseClicksMap[String(c.id)] || [];
                            const totalPersons = cClicks.length || Number(c.clickCount || 0);
                            return (
                              <tr key={c.id}>
                                <td><strong>{c.title}</strong></td>
                                <td>{c.targetCourse || 'All'}</td>
                                <td><strong>{totalPersons}</strong> {totalPersons === 1 ? 'person' : 'persons'}</td>
                                <td>
                                  {cClicks.length > 0 ? (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                      {cClicks.slice(0, 8).map(ck => (
                                        <span key={ck.id} className="cas-status-pill" title={`${ck.rollNo || ck.studentPhone || ''} · ${ck.clickedAt || ''}`}>
                                          {ck.studentName || 'Student'}
                                        </span>
                                      ))}
                                      {cClicks.length > 8 && (
                                        <span className="cas-course-sub">+{cClicks.length - 8} more</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span style={{ color: 'var(--cas-muted)' }}>No student clicks recorded</span>
                                  )}
                                </td>
                                <td>
                                  <button type="button" className="cas-btn cas-btn-sm" onClick={() => setSelectedAnalyticsCourseId(c.id)}>
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="cas-table-card">
                      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14 }}>
                          Persons Who Clicked — {selectedAnalyticsCourse?.title || 'Course'}
                        </strong>
                        <span className="cas-tabular" style={{ fontSize: 12, color: 'var(--cas-muted)' }}>
                          Total: {activeAnalyticsClicks.length} {activeAnalyticsClicks.length === 1 ? 'person' : 'persons'}
                        </span>
                      </div>
                      <table className="cas-table cas-tabular">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Student Name</th>
                            <th>Roll No / Phone</th>
                            <th>Course &amp; Semester</th>
                            <th>Clicked At</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeAnalyticsClicks.length > 0 ? activeAnalyticsClicks.map((ck, idx) => (
                            <tr key={ck.id}>
                              <td>{idx + 1}</td>
                              <td><strong>{ck.studentName || 'Student'}</strong></td>
                              <td>{ck.rollNo || ck.studentPhone || '—'}</td>
                              <td>{[ck.studentCourse, ck.studentSemester].filter(Boolean).join(' · ') || '—'}</td>
                              <td>{ck.clickedAt || '—'}</td>
                            </tr>
                          )) : (
                            <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--cas-muted)' }}>No students have clicked this course yet.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}

              {analyticsTab === 'engagement' && (
                <div className="cas-card">
                  <strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>
                    {selectedAnalyticsCourse ? `${selectedAnalyticsCourse.title} — Completion & Retention` : 'Course Completion & Retention'}
                  </strong>
                  {(selectedAnalyticsCourse ? [selectedAnalyticsCourse] : courses).map(c => {
                    const pct = Number(c.avgCompletion || 0);
                    const personCount = (courseClicksMap[String(c.id)] || []).length;
                    return (
                      <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                        <span style={{ width: 220, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</span>
                        <div className="cas-retention-bar"><span style={{ width: `${pct}%` }} /></div>
                        <span className="cas-tabular" style={{ width: 90, fontSize: 12, textAlign: 'right', color: 'var(--cas-muted)' }}>{personCount} clicks · {pct}%</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {analyticsTab === 'log' && (
                <>
                  <div className="cas-filter-bar">
                    <div className="cas-search-wrap">
                      <Search size={14} strokeWidth={1.5} />
                      <input className="cas-input" placeholder="Search student name, roll no, phone, or course..." value={auditSearch} onChange={e => setAuditSearch(e.target.value)} />
                    </div>
                  </div>
                  <div className="cas-table-card">
                    <table className="cas-table cas-tabular">
                      <thead>
                        <tr><th>Student Name</th><th>Roll / Phone</th><th>Clicked Course</th><th>Action</th><th>Timestamp</th></tr>
                      </thead>
                      <tbody>
                        {filteredClicks.length > 0 ? filteredClicks.map(ck => (
                          <tr key={ck.id}>
                            <td><strong>{ck.studentName}</strong></td>
                            <td>{ck.rollNo || ck.studentPhone || '—'}</td>
                            <td>{ck.programTitle || ck.programId}</td>
                            <td>Course Visit</td>
                            <td>{ck.clickedAt}</td>
                          </tr>
                        )) : (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--cas-muted)' }}>No student clicks logged yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}

          {/* MODULE 6: GOOGLE SEARCH & OFFICIAL EXPLORE PREVIEW */}
          {activeModule === 'seo' && (
            <div className="cas-wizard-grid">
              <div className="cas-card">
                <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>SEO & Schema Metadata</strong>
                <div className="cas-field">
                  <label>Site Title</label>
                  <input className="cas-input" value={seo.siteTitle} onChange={e => setSeo(p => ({ ...p, siteTitle: e.target.value }))} />
                </div>
                <div className="cas-field">
                  <label>Meta Description</label>
                  <textarea className="cas-textarea" rows={3} value={seo.metaDescription} onChange={e => setSeo(p => ({ ...p, metaDescription: e.target.value }))} />
                </div>
                <div className="cas-field">
                  <label>Canonical URL</label>
                  <input className="cas-input" value={seo.canonicalUrl} onChange={e => setSeo(p => ({ ...p, canonicalUrl: e.target.value }))} />
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input type="checkbox" checked={seo.schemaEnabled} onChange={e => setSeo(p => ({ ...p, schemaEnabled: e.target.checked }))} />
                  Enable Schema.org `Course` JSON-LD markup
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="cas-serp-card">
                  <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 10 }}>Google SERP Preview</span>
                  <div style={{ fontSize: 12, color: '#52525B', marginBottom: 2 }}>{seo.canonicalUrl}</div>
                  <div style={{ fontSize: 18, color: '#1D4ED8', fontWeight: 500, marginBottom: 4 }}>{seo.siteTitle}</div>
                  <div style={{ fontSize: 13, color: '#52525B', lineHeight: 1.45 }}>{seo.metaDescription}</div>
                </div>

                <div className="cas-card">
                  <strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>Official Public Explore Directory ({publicCourses.length} Public)</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
                    {publicCourses.map(c => (
                      <div key={c.id} style={{ border: '1px solid #E4E4E7', borderRadius: 6, overflow: 'hidden', background: '#FAFAFA' }}>
                        <img src={c.bannerImg || DEFAULT_THUMB} alt="" style={{ width: '100%', height: 96, objectFit: 'cover', display: 'block' }} />
                        <div style={{ padding: 10 }}>
                          <strong style={{ fontSize: 12.5, display: 'block', marginBottom: 2 }}>{c.title}</strong>
                          <span style={{ fontSize: 11, color: '#71717A' }}>{c.issuer}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
