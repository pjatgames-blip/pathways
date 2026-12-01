import React, { useState, useEffect, useRef, useMemo } from 'react';
import { matchesSearchFields, normalizeSearchText } from './searchUtils.js';
import {
  Search,
  X,
  Clock,
  ArrowLeft,
  CornerDownLeft,
  Sparkles,
  BookOpen,
  Briefcase,
  GraduationCap,
  Building2,
  FileText,
  BarChart3,
  Trophy,
  ShieldCheck,
  LayoutDashboard,
  Users,
  UserRound,
  Award,
  Compass,
  Target,
  Trash2
} from 'lucide-react';

const HISTORY_KEY = 'podar_global_search_history_v3';

function HighlightMatch({ text, query }) {
  if (!query || !text) return <>{text}</>;
  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!terms.length) return <>{text}</>;
  try {
    const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const testRegex = new RegExp(escaped, 'i');
    return (
      <>
        {String(text).split(regex).map((part, i) =>
          testRegex.test(part) ? <mark key={i} className="gs-mark">{part}</mark> : part
        )}
      </>
    );
  } catch {
    return <>{text}</>;
  }
}

export function GlobalSearch({ session, state, navigate, notify }) {
  const isAdmin = session?.role === 'admin';
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [liveProjects, setLiveProjects] = useState([]);
  const [liveCertificates, setLiveCertificates] = useState([]);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const mobileInputRef = useRef(null);

  useEffect(() => {
    fetch('/api/projects', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (Array.isArray(data?.posts)) setLiveProjects(data.posts);
      })
      .catch(() => {});

    fetch('/api/certificates', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (Array.isArray(data)) setLiveCertificates(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.matchMedia('(max-width: 768px)').matches) {
          setMobileOpen(true);
          setIsOpen(true);
          setTimeout(() => mobileInputRef.current?.focus(), 40);
        } else {
          setIsOpen(true);
          setTimeout(() => inputRef.current?.focus(), 20);
        }
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setMobileOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  useEffect(() => {
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, []);

  const saveHistory = (term) => {
    const clean = (term || '').trim();
    if (!clean) return;
    setHistory(prev => {
      const next = [clean, ...prev.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const removeHistory = (term, e) => {
    e?.stopPropagation();
    setHistory(prev => {
      const next = prev.filter(x => x !== term);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const clearHistory = (e) => {
    e?.stopPropagation();
    setHistory([]);
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
  };

  const pages = useMemo(() => {
    if (isAdmin) {
      return [
        { id: 'dashboard', title: 'Admin Dashboard', desc: 'Executive overview & analytics', category: 'Admin', icon: LayoutDashboard },
        { id: 'students', title: 'Student Directory', desc: 'Enrolled accounts & CSV signup roster', category: 'Admin', icon: Users },
        { id: 'courses', title: 'Course Studio', desc: 'Courses, drafts & click analytics', category: 'Admin', icon: BookOpen },
        { id: 'placements', title: 'Placements Studio', desc: 'Campus placement drives & packages', category: 'Admin', icon: Building2 },
        { id: 'internships', title: 'Internships Studio', desc: 'Verified internships & stipends', category: 'Admin', icon: Briefcase },
        { id: 'opportunities', title: 'Opportunities Studio', desc: 'Hackathons & competitions', category: 'Admin', icon: Trophy },
        { id: 'certificates', title: 'Certificates', desc: 'Verify student credentials', category: 'Admin', icon: Award },
        { id: 'projects', title: 'Student Projects Platform', desc: 'Moderate student portfolios & reports', category: 'Admin', icon: Target },
        { id: 'admins', title: 'Administrators', desc: 'Staff accounts & permissions', category: 'Admin', icon: ShieldCheck }
      ];
    }
    return [
      { id: 'dashboard', title: 'Dashboard', desc: 'Overview & readiness score', category: 'Overview', icon: LayoutDashboard },
      { id: 'courses', title: 'Course Catalog', desc: 'Browse & enroll in certified courses', category: 'Academics', icon: BookOpen },
      { id: 'coach', title: 'AI Career Coach', desc: 'Interview & career guidance', category: 'AI Tools', icon: Sparkles },
      { id: 'roadmap', title: 'Learning Roadmap', desc: 'Career milestones & skills', category: 'Roadmap', icon: Compass },
      { id: 'score', title: 'P-CARE Score', desc: 'Employability score breakdown', category: 'Assessment', icon: BarChart3 },
      { id: 'resume', title: 'Resume Builder', desc: 'Create & export ATS resume', category: 'Career', icon: FileText },
      { id: 'projects', title: 'Student Projects', desc: 'Explore & share student projects', category: 'Portfolio', icon: Target },
      { id: 'certificates', title: 'Certificates', desc: 'Verified credentials & badges', category: 'Portfolio', icon: Trophy },
      { id: 'placements', title: 'Placement Centre', desc: 'Campus drives & offers', category: 'Careers', icon: Building2 },
      { id: 'internships', title: 'Internships', desc: 'Verified internship openings', category: 'Careers', icon: GraduationCap },
      { id: 'opportunities', title: 'Opportunities', desc: 'Hackathons & fellowships', category: 'Careers', icon: Briefcase },
      { id: 'passport', title: 'Career Passport', desc: 'Digital QR career identity', category: 'Portfolio', icon: Award },
      { id: 'profile', title: 'Profile & Settings', desc: 'Personal details & preferences', category: 'Account', icon: UserRound }
    ];
  }, [isAdmin]);

  const coursesData = useMemo(() => (state?.courses || []).map(c => ({
    id: c.id,
    title: c.title,
    desc: `${c.issuer || 'Podar Pathways'} · ${c.targetCourse || 'All'}`,
    page: 'courses',
    category: c.visibility || 'Course',
    icon: BookOpen
  })), [state?.courses]);

  const careerData = useMemo(() => [
    ...(state?.placements || []).map(p => ({
      id: p.id,
      title: `${p.role || p.company} — ${p.company || ''}`,
      desc: [p.package, p.location, p.date].filter(Boolean).join(' · '),
      page: 'placements',
      category: 'Placement',
      icon: Building2
    })),
    ...(state?.internships || []).map(i => ({
      id: i.id,
      title: `${i.role || i.company} — ${i.company || ''}`,
      desc: [i.stipend, i.duration, i.location].filter(Boolean).join(' · '),
      page: 'internships',
      category: 'Internship',
      icon: Briefcase
    })),
    ...(state?.opportunities || []).map(o => ({
      id: o.id,
      title: o.title || 'Opportunity',
      desc: [o.organizer, o.prize, o.deadline].filter(Boolean).join(' · '),
      page: 'opportunities',
      category: 'Opportunity',
      icon: Trophy
    }))
  ], [state?.placements, state?.internships, state?.opportunities]);

  const projectData = useMemo(() => liveProjects.map(p => ({
    id: p.id,
    title: p.title,
    desc: `${p.studentName || 'Student'} · ${p.category || 'Project'}`,
    page: 'projects',
    category: p.category || 'Project',
    icon: Target
  })), [liveProjects]);

  const certData = useMemo(() => liveCertificates.map(c => ({
    id: c.id,
    title: c.programTitle || 'Certificate',
    desc: `${c.studentName || 'Student'} · ${c.status || 'pending'}`,
    page: 'certificates',
    category: c.status === 'verified' ? 'Verified' : 'Certificate',
    icon: Award
  })), [liveCertificates]);

  const studentData = useMemo(() => (isAdmin ? (state?.students || []).map(s => ({
    id: s.id,
    title: s.name,
    desc: [s.course, s.semester, s.email || s.phone].filter(Boolean).join(' · '),
    page: `admin-student:${s.id}`,
    category: `Score ${Number(s.score || 0)}/100`,
    icon: UserRound
  })) : []), [isAdmin, state?.students]);

  const q = normalizeSearchText(query);

  const matches = useMemo(() => {
    if (!q) return { pages: [], courses: [], career: [], projects: [], certs: [], students: [] };
    return {
      courses: coursesData.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category'])),
      students: studentData.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category'])),
      career: careerData.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category'])),
      projects: projectData.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category'])),
      certs: certData.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category'])),
      pages: pages.filter(x => matchesSearchFields(x, q, ['title', 'desc', 'category']))
    };
  }, [q, coursesData, studentData, careerData, projectData, certData, pages]);

  const tabs = useMemo(() => {
    const allCount = matches.courses.length + matches.students.length + matches.career.length + matches.projects.length + matches.certs.length + matches.pages.length;
    const list = [
      { id: 'all', label: 'All', count: allCount },
      { id: 'courses', label: 'Courses', count: matches.courses.length },
      ...(isAdmin ? [{ id: 'students', label: 'Students', count: matches.students.length }] : []),
      { id: 'career', label: 'Careers', count: matches.career.length },
      { id: 'projects', label: 'Projects', count: matches.projects.length },
      { id: 'certs', label: 'Certificates', count: matches.certs.length },
      { id: 'pages', label: 'Pages', count: matches.pages.length }
    ];
    return list;
  }, [matches, isAdmin]);

  const groups = useMemo(() => {
    const all = [
      { id: 'students', title: 'Students', items: matches.students },
      { id: 'courses', title: 'Courses', items: matches.courses },
      { id: 'career', title: 'Placements, Internships & Opportunities', items: matches.career },
      { id: 'projects', title: 'Projects', items: matches.projects },
      { id: 'certs', title: 'Certificates', items: matches.certs },
      { id: 'pages', title: 'Pages', items: matches.pages }
    ];
    return all
      .filter(g => (activeTab === 'all' || activeTab === g.id) && g.items.length > 0);
  }, [matches, activeTab]);

  const flatResults = useMemo(() => groups.flatMap(g => g.items), [groups]);

  const handleSelect = (page, label) => {
    if (query.trim()) saveHistory(query.trim());
    else if (label) saveHistory(label);
    if (page && navigate) navigate(page);
    setIsOpen(false);
    setMobileOpen(false);
    setQuery('');
    if (notify && label) notify(`Opened ${label}`);
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!query.trim()) {
      setIsOpen(true);
      return;
    }
    const target = flatResults[selectedIndex] || flatResults[0];
    if (target) {
      handleSelect(target.page, target.title);
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatResults.length > 0) setSelectedIndex(i => (i + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatResults.length > 0) setSelectedIndex(i => (i - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setMobileOpen(false);
      inputRef.current?.blur();
    }
  };

  let runningIndex = 0;

  return (
    <>
      {/* Mobile Trigger */}
      <button
        type="button"
        className="gs-mobile-btn"
        onClick={() => {
          setMobileOpen(true);
          setIsOpen(true);
          setTimeout(() => mobileInputRef.current?.focus(), 60);
        }}
        aria-label="Open search"
      >
        <Search size={18} strokeWidth={1.75} />
      </button>

      {/* Main Search Container */}
      <div className={`gs-container ${mobileOpen ? 'is-mobile-open' : ''}`} ref={containerRef}>
        {mobileOpen && (
          <button
            type="button"
            className="gs-mobile-back"
            onClick={() => { setMobileOpen(false); setIsOpen(false); }}
            aria-label="Close search"
          >
            <ArrowLeft size={18} />
          </button>
        )}

        <form className={`gs-bar ${isOpen ? 'is-open' : ''}`} onSubmit={handleSubmit} role="search">
          <Search size={15} strokeWidth={1.75} className="gs-bar-icon" />
          <input
            ref={mobileOpen ? mobileInputRef : inputRef}
            type="text"
            className="gs-input"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setActiveTab('all');
              setSelectedIndex(0);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={isAdmin ? 'Search students, courses, pages...' : 'Search courses, projects, careers...'}
            aria-label="Global search"
            autoComplete="off"
            spellCheck="false"
          />
          {query && (
            <button
              type="button"
              className="gs-clear"
              onClick={() => {
                setQuery('');
                setActiveTab('all');
                setSelectedIndex(0);
                (mobileOpen ? mobileInputRef : inputRef).current?.focus();
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </form>

        {/* Command Palette Dropdown */}
        {isOpen && (
          <div className="gs-dropdown" role="listbox">
            {q ? (
              <>
                <div className="gs-tabs">
                  {tabs.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      className={`gs-tab ${activeTab === t.id ? 'is-active' : ''}`}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => { setActiveTab(t.id); setSelectedIndex(0); }}
                    >
                      <span>{t.label}</span>
                      <span className="gs-tab-count">{t.count}</span>
                    </button>
                  ))}
                </div>

                <div className="gs-results">
                  {groups.length > 0 ? groups.map(group => (
                    <div key={group.id} className="gs-group">
                      <div className="gs-group-title">{group.title}</div>
                      {group.items.slice(0, 6).map(item => {
                        const idx = runningIndex++;
                        const Icon = item.icon || Search;
                        const active = idx === selectedIndex;
                        return (
                          <button
                            key={`${group.id}-${item.id}`}
                            type="button"
                            className={`gs-item ${active ? 'is-selected' : ''}`}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => handleSelect(item.page, item.title)}
                          >
                            <span className="gs-item-icon"><Icon size={15} strokeWidth={1.6} /></span>
                            <span className="gs-item-body">
                              <strong className="gs-item-title"><HighlightMatch text={item.title} query={query} /></strong>
                              {item.desc && <span className="gs-item-desc"><HighlightMatch text={item.desc} query={query} /></span>}
                            </span>
                            {item.category && <span className="gs-item-badge">{item.category}</span>}
                            <CornerDownLeft size={13} className="gs-item-enter" />
                          </button>
                        );
                      })}
                    </div>
                  )) : (
                    <div className="gs-empty">
                      No matches found for <strong>"{query}"</strong>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="gs-results">
                {history.length > 0 && (
                  <div className="gs-group">
                    <div className="gs-group-head">
                      <span className="gs-group-title">Recent</span>
                      <button type="button" className="gs-text-btn" onMouseDown={e => e.preventDefault()} onClick={clearHistory}>
                        <Trash2 size={12} /> Clear
                      </button>
                    </div>
                    {history.map(term => (
                      <div
                        key={term}
                        className="gs-item"
                        role="button"
                        tabIndex={0}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => { setQuery(term); setSelectedIndex(0); }}
                      >
                        <span className="gs-item-icon"><Clock size={14} strokeWidth={1.6} /></span>
                        <span className="gs-item-body"><strong className="gs-item-title">{term}</strong></span>
                        <button
                          type="button"
                          className="gs-clear"
                          onMouseDown={e => e.preventDefault()}
                          onClick={e => removeHistory(term, e)}
                          aria-label={`Remove ${term}`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="gs-group">
                  <div className="gs-group-title">Quick Navigation</div>
                  {pages.slice(0, 6).map(p => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className="gs-item"
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => handleSelect(p.id, p.title)}
                      >
                        <span className="gs-item-icon"><Icon size={15} strokeWidth={1.6} /></span>
                        <span className="gs-item-body">
                          <strong className="gs-item-title">{p.title}</strong>
                          <span className="gs-item-desc">{p.desc}</span>
                        </span>
                        <span className="gs-item-badge">{p.category}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </>
  );
}
