import { ACADEMIC_COURSES, academicCourseOption } from './academicCourses.js';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getProjectShareUrl, pushRoute, parseCurrentLocation } from './router.js';
import {
  Heart,
  MessageSquare,
  Bookmark,
  Share2,
  ExternalLink,
  Plus,
  Search,
  Filter,
  X,
  Send,
  MoreVertical,
  Flag,
  Trash2,
  Edit3,
  Check,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Folder,
  Compass,
  Code,
  Globe,
  Smartphone,
  Cpu,
  Brain,
  Terminal,
  Coffee,
  Shield,
  Database as DbIcon,
  Palette,
  Briefcase,
  Rocket,
  Calendar,
  Clock,
  User,
  Users,
  Eye,
  AlertCircle,
  Bell,
  CheckCircle2,
  Image as ImageIcon,
  Copy,
  Layers,
  ArrowUpRight,
  BadgeCheck,
  Sparkles,
  Flame
} from 'lucide-react';
import { DEFAULT_STUDENT_AVATAR } from './defaultAvatar.js';

// SVG Icons for GitHub and YouTube
export function GithubIcon({ size = 15, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function YoutubeIcon({ size = 15, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <polygon points="10 15 15 12 10 9 10 15" />
    </svg>
  );
}

// Category icon mapper
export function getCategoryIcon(name, size = 15) {
  const map = {
    'Web Development': Globe,
    'Android Development': Smartphone,
    'Artificial Intelligence': Cpu,
    'Machine Learning': Brain,
    'Python': Terminal,
    'Java': Coffee,
    'C and C++': Code,
    'Cybersecurity': Shield,
    'Database Management': DbIcon,
    'Graphic Design': Palette,
    'Business Projects': Briefcase,
    'Marketing': TrendingUp,
    'Entrepreneurship': Rocket,
    'Other': Folder
  };
  const IconComponent = map[name] || Code;
  return <IconComponent size={size} />;
}

// Relative time formatter (e.g. "2h ago", "Yesterday")
export function formatRelativeTime(dateString) {
  if (!dateString) return 'Just now';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) {
      const days = Math.floor(diffSec / 86400);
      return days === 1 ? 'Yesterday' : `${days}d ago`;
    }
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch (e) {
    return dateString;
  }
}

// Client-side image compression for fast photo uploads
function compressProjectImage(file) {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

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
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// MAIN COMPONENT: STUDENT PROJECTS PLATFORM
// =========================================================================
export function ProjectsPlatform({ session, student, state, setState, notify, navigate }) {
  const currentStudentId = student?.id || session?.id || '';
  const currentStudentName = student?.name || session?.name || 'Student';
  const currentStudentAvatar = student?.avatar || session?.avatar || '';
  const currentStudentCourse = student?.course || '';
  const currentStudentSem = student?.semester || '';
  const isAdmin = session?.role === 'admin';

  // Navigation tab: 'feed' | 'search' | 'saved' | 'students'
  const initLoc = parseCurrentLocation(isAdmin ? 'admin' : 'student');
  const [activeTab, setActiveTab] = useState(() => {
    if (initLoc.params?.tab && ['feed', 'search', 'trending', 'my', 'saved', 'students'].includes(initLoc.params.tab)) {
      return initLoc.params.tab === 'my' ? 'students' : initLoc.params.tab;
    }
    return 'feed';
  });
  const [selectedCategory, setSelectedCategory] = useState(initLoc.params?.category || 'All');
  const [searchQuery, setSearchQuery] = useState(initLoc.params?.search || '');
  const [selectedTag, setSelectedTag] = useState(initLoc.params?.tag || '');
  const [sortOrder, setSortOrder] = useState('latest'); // 'latest' | 'trending' | 'most_liked'

  // Data states
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);

  // Modals & Panels
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [reportingPost, setReportingPost] = useState(null);
  const [reportReason, setReportReason] = useState('Inappropriate Content');
  const [reportDetails, setReportDetails] = useState('');

  // Notifications
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  // Copied link toast state
  const [copiedId, setCopiedId] = useState(null);

  // Mobile finger gestures: horizontal swipe to switch tabs (Feed <-> Search)
  const tabTouchStartX = useRef(0);
  const tabTouchStartY = useRef(0);
  const handleTabTouchStart = (e) => {
    tabTouchStartX.current = e.touches[0].clientX;
    tabTouchStartY.current = e.touches[0].clientY;
  };
  const handleTabTouchEnd = (e) => {
    const deltaX = e.changedTouches[0].clientX - tabTouchStartX.current;
    const deltaY = e.changedTouches[0].clientY - tabTouchStartY.current;
    if (Math.abs(deltaX) > 75 && Math.abs(deltaX) > Math.abs(deltaY) * 1.6) {
      if (deltaX < 0 && activeTab === 'feed') {
        // Swiped Left on Feed -> switch to Search
        setActiveTab('search');
        pushRoute('projects', isAdmin ? 'admin' : 'student', { params: { tab: 'search' }, replace: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (deltaX > 0 && activeTab === 'search') {
        // Swiped Right on Search -> switch to Feed
        setActiveTab('feed');
        pushRoute('projects', isAdmin ? 'admin' : 'student', { replace: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // Fetch Categories
  useEffect(() => {
    fetch('/api/projects/categories')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.categories) setCategories(data.categories);
      })
      .catch(() => {});
  }, []);

  // Fetch Notifications
  const fetchNotifications = () => {
    if (!currentStudentId) return;
    fetch(`/api/projects/notifications?studentId=${encodeURIComponent(currentStudentId)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.notifications) {
          setNotifications(data.notifications);
          setUnreadNotifCount(data.unreadCount || 0);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 25000);
    return () => clearInterval(interval);
  }, [currentStudentId]);

  // Student Exploration states & data
  const [directoryStudents, setDirectoryStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentCourseFilter, setStudentCourseFilter] = useState('All');

  useEffect(() => {
    fetch('/api/students')
      .then(res => res.ok ? res.json() : null)
      .then(list => {
        if (Array.isArray(list) && list.length > 0) {
          setDirectoryStudents(list);
        }
      })
      .catch(() => {});
  }, []);

  const allStudents = useMemo(() => {
    const map = new Map();
    (state?.students || []).forEach(s => map.set(s.id, s));
    directoryStudents.forEach(s => {
      if (!map.has(s.id)) map.set(s.id, s);
    });
    if (student && !map.has(student.id)) map.set(student.id, student);
    return Array.from(map.values());
  }, [state?.students, directoryStudents, student]);

  const studentProjectCounts = useMemo(() => {
    const counts = {};
    posts.forEach(p => {
      if (p.studentId) {
        counts[p.studentId] = (counts[p.studentId] || 0) + 1;
      }
    });
    return counts;
  }, [posts]);

  const filteredStudents = useMemo(() => {
    return allStudents.filter(s => {
      const q = studentSearch.trim().toLowerCase();
      const matchSearch = !q || (
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.course && s.course.toLowerCase().includes(q)) ||
        (s.goal && s.goal.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q))
      );

      let matchCourse = true;
      if (studentCourseFilter === 'Creators') {
        matchCourse = (studentProjectCounts[s.id] || 0) > 0;
      } else if (studentCourseFilter !== 'All') {
        matchCourse = academicCourseOption(s.course) === studentCourseFilter;
      }

      return matchSearch && matchCourse;
    });
  }, [allStudents, studentSearch, studentCourseFilter, studentProjectCounts]);

  // Load feed based on active filters
  const loadFeed = async (pageNum = 1, append = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pageNum,
        limit: 10,
        currentStudentId,
        sort: activeTab === 'trending' ? 'trending' : sortOrder
      });

      if (selectedCategory && selectedCategory !== 'All') {
        params.append('category', selectedCategory);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (selectedTag) {
        params.append('tag', selectedTag);
      }
      if (activeTab === 'my') {
        params.append('studentId', currentStudentId);
      }
      if (activeTab === 'saved') {
        params.append('bookmarkedBy', currentStudentId);
      }

      let localSaved = [];
      try {
        localSaved = JSON.parse(localStorage.getItem('podar_local_projects') || '[]');
      } catch (e) {}

      const res = await fetch(`/api/projects?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        let incoming = data.posts || [];
        if (pageNum === 1 && localSaved.length > 0) {
          const apiIds = new Set(incoming.map(p => p.id));
          const uniqueLocal = localSaved.filter(p => !apiIds.has(p.id));
          incoming = [...uniqueLocal, ...incoming];
        }
        setPosts(prev => append ? [...prev, ...incoming] : incoming);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotalPosts(data.total || incoming.length);
      } else if (localSaved.length > 0) {
        setPosts(localSaved);
        setTotalPosts(localSaved.length);
      }
    } catch (e) {
      try {
        const localSaved = JSON.parse(localStorage.getItem('podar_local_projects') || '[]');
        if (localSaved.length > 0) {
          setPosts(localSaved);
          setTotalPosts(localSaved.length);
        }
      } catch (err) {}
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (reportingPost) setReportingPost(null);
      else if (notifDrawerOpen) setNotifDrawerOpen(false);
      else if (composerOpen) setComposerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportingPost, notifDrawerOpen, composerOpen]);

  useEffect(() => {
    setPage(1);
    loadFeed(1, false);
  }, [activeTab, selectedCategory, selectedTag, sortOrder, searchQuery]);

  // Handle URL deep-link to project: ?project=id or /projects/:id
  useEffect(() => {
    const loc = parseCurrentLocation(isAdmin ? 'admin' : 'student');
    const projId = loc.params?.project;
    if (projId) {
      fetch(`/api/projects/${projId}?currentStudentId=${encodeURIComponent(currentStudentId)}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.post) {
            setPosts(prev => prev.some(p => p.id === data.post.id) ? prev : [data.post, ...prev]);
            notify?.(`Viewing shared project: "${data.post.title}"`);
            setTimeout(() => {
              const el = document.getElementById(`post-${data.post.id}`);
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.classList.add('soc-card-highlighted');
                setTimeout(() => el.classList.remove('soc-card-highlighted'), 3500);
              }
            }, 300);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Optimistic Like Handler
  const handleToggleLike = async (post) => {
    const postId = post.id;
    const previousIsLiked = post.isLiked;
    const previousLikesCount = post.likesCount;

    // Optimistic UI
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const isLiked = !previousIsLiked;
        const likesCount = isLiked ? previousLikesCount + 1 : Math.max(0, previousLikesCount - 1);
        return { ...p, isLiked, likesCount };
      }
      return p;
    }));

    try {
      const res = await fetch(`/api/projects/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: currentStudentId,
          studentName: currentStudentName,
          studentAvatar: currentStudentAvatar
        })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, isLiked: data.isLiked, likesCount: data.likesCount } : p));
    } catch (e) {
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, isLiked: previousIsLiked, likesCount: previousLikesCount } : p));
      notify?.('Unable to record like. Please try again.');
    }
  };

  // Optimistic Bookmark Handler
  const handleToggleBookmark = async (post) => {
    const postId = post.id;
    const previousBm = post.isBookmarked;

    setPosts(prev => prev.map(p => p.id === postId ? { ...p, isBookmarked: !previousBm } : p));

    try {
      const res = await fetch(`/api/projects/${postId}/bookmark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentStudentId })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      notify?.(data.isBookmarked ? 'Saved to Bookmarks!' : 'Removed from Bookmarks.');
    } catch (e) {
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, isBookmarked: previousBm } : p));
    }
  };

  // Native Share / Copy Link
  const handleShare = async (post) => {
    const shareUrl = getProjectShareUrl(post.id);
    try {
      pushRoute('projects', isAdmin ? 'admin' : 'student', { params: { project: post.id }, replace: true });
    } catch (e) {}

    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: `Check out "${post.title}" on Podar Pathways Student Projects!`,
          url: shareUrl
        });
        return;
      } catch (err) {}
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(post.id);
      notify?.('Project link copied to clipboard!');
      setTimeout(() => setCopiedId(null), 2500);
    } catch (err) {
      notify?.('Share link: ' + shareUrl);
    }
  };

  // Delete Post
  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this project post?')) return;
    try {
      const res = await fetch(`/api/projects/${postId}?studentId=${encodeURIComponent(currentStudentId)}&isAdmin=${isAdmin ? '1' : '0'}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setPosts(prev => prev.filter(p => p.id !== postId));
        notify?.('Project post deleted.');
      }
    } catch (e) {
      notify?.('Could not delete project.');
    }
  };

  // Submit Report
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportingPost) return;
    try {
      await fetch(`/api/projects/${reportingPost.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterId: currentStudentId,
          reporterName: currentStudentName,
          reason: reportReason,
          details: reportDetails
        })
      });
      notify?.('Report submitted. Administrators will review this post.');
      setReportingPost(null);
      setReportDetails('');
    } catch (e) {
      notify?.('Could not submit report.');
    }
  };

  // Mark all notifications read
  const handleMarkNotifsRead = async () => {
    try {
      await fetch('/api/projects/notifications/read', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentStudentId })
      });
      setUnreadNotifCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: 1 })));
    } catch (e) {}
  };

  // Top Creators & Trending Tags (Extracted from posts)
  const trendingTags = useMemo(() => {
    const counts = {};
    posts.forEach(p => {
      (p.tags || []).forEach(t => {
        const cleaned = t.replace(/^#/, '');
        counts[cleaned] = (counts[cleaned] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [posts]);

  const topCreators = useMemo(() => {
    const creatorMap = {};
    posts.forEach(p => {
      if (!creatorMap[p.studentId]) {
        creatorMap[p.studentId] = {
          id: p.studentId,
          name: p.studentName,
          avatar: p.studentAvatar,
          course: p.studentCourse,
          sem: p.studentSemester,
          projectCount: 0,
          likesCount: 0
        };
      }
      creatorMap[p.studentId].projectCount += 1;
      creatorMap[p.studentId].likesCount += (p.likesCount || 0);
    });
    return Object.values(creatorMap).sort((a, b) => b.likesCount - a.likesCount).slice(0, 5);
  }, [posts]);

  return (
    <div className="soc-projects-root">
      {/* Project hub heading and quick actions */}
      <header className="soc-header-bar soc-hub-header">
        <div className="soc-hub-heading">
          <span className="soc-hub-eyebrow"><Sparkles size={13} /> PODAR COMMUNITY</span>
          <h1 className="soc-page-title">{activeTab === 'students' ? 'Student Directory' : 'Student Projects'}</h1>
          <p className="soc-page-subtitle">
            {activeTab === 'students'
              ? 'Discover classmates, their projects, and the skills they are building.'
              : 'Ideas, experiments, and work built by students across campus.'}
          </p>
        </div>
        <div className="soc-hub-actions">
          <button
            type="button"
            className="soc-hub-notification"
            aria-label={`Project notifications${unreadNotifCount ? `, ${unreadNotifCount} unread` : ''}`}
            onClick={() => {
              setNotifDrawerOpen(true);
              if (unreadNotifCount > 0) handleMarkNotifsRead();
            }}
          >
            <Bell size={17} />
            {unreadNotifCount > 0 && <span className="soc-hub-notif-count">{unreadNotifCount > 9 ? '9+' : unreadNotifCount}</span>}
          </button>
          <button
            type="button"
            className="soc-hub-create"
            onClick={() => { setEditingPost(null); setComposerOpen(true); }}
          >
            <Plus size={16} /> <span>Upload Project</span>
          </button>
        </div>
        {activeTab !== 'students' && (
          <div className="soc-hub-stats" aria-label="Project community stats">
            <div><strong>{totalPosts || posts.length}</strong><span>projects</span></div>
            <i />
            <div><strong>{categories.length}</strong><span>topics</span></div>
            <i />
            <div><strong>{topCreators.length}</strong><span>featured creators</span></div>
          </div>
        )}
      </header>

      {/* Active Filter Indicator */}
      {activeTab !== 'students' && (selectedTag || searchQuery || selectedCategory !== 'All') && (
        <div className="soc-filter-active-pills">
          <span className="soc-filter-lead">Active filters:</span>
          {selectedCategory !== 'All' && (
            <span className="soc-active-pill">
              Category: {selectedCategory}
              <button onClick={() => setSelectedCategory('All')}><X size={12} /></button>
            </span>
          )}
          {selectedTag && (
            <span className="soc-active-pill">
              #{selectedTag}
              <button onClick={() => setSelectedTag('')}><X size={12} /></button>
            </span>
          )}
          {searchQuery && (
            <span className="soc-active-pill">
              "{searchQuery}"
              <button onClick={() => setSearchQuery('')}><X size={12} /></button>
            </span>
          )}
          <button
            className="soc-reset-all-btn"
            onClick={() => { setSelectedCategory('All'); setSelectedTag(''); setSearchQuery(''); }}
          >
            Clear all
          </button>
        </div>
      )}

      {/* 2. MAIN CONTENT AREA (Supports mobile swipe gestures between tabs) */}
      <main
        className="soc-feed-container"
        onTouchStart={handleTabTouchStart}
        onTouchEnd={handleTabTouchEnd}
      >
        {/* EXPLORE STUDENTS HUB */}
        {activeTab === 'students' ? (
          <div className="soc-students-hub">
            {/* Search and Filters */}
            <div className="soc-students-filter-box">
              <div className="soc-insta-search-box" style={{ maxWidth: '100%' }}>
                <Search size={16} className="soc-insta-search-icon" />
                <input
                  type="text"
                  placeholder="Search students by name, course, goal, or skills..."
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                />
                {studentSearch && (
                  <button className="soc-clear-btn" onClick={() => setStudentSearch('')}>
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Course & Role Filter Chips */}
              <div className="soc-insta-cat-scroll" style={{ marginTop: '12px', paddingBottom: '4px' }}>
                {['All', 'Creators', ...ACADEMIC_COURSES].map(chip => (
                  <button
                    key={chip}
                    type="button"
                    className={`soc-insta-cat-chip ${studentCourseFilter === chip ? 'active' : ''}`}
                    onClick={() => setStudentCourseFilter(chip)}
                  >
                    {chip === 'Creators' ? '🚀 Active Creators' : chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Top Creators Spotlight row */}
            {topCreators.length > 0 && !studentSearch && studentCourseFilter === 'All' && (
              <div className="soc-creators-spotlight">
                <div className="soc-spotlight-heading">
                  <Flame size={16} color="#f97316" />
                  <span>Featured Project Creators</span>
                </div>
                <div className="soc-creators-scroll">
                  {topCreators.map(creator => (
                    <div
                      key={creator.id}
                      className="soc-creator-chip-card"
                      onClick={() => {
                        setSelectedAuthor({
                          studentId: creator.id,
                          studentName: creator.name,
                          studentAvatar: creator.avatar,
                          studentCourse: creator.course,
                          studentSemester: creator.sem
                        });
                      }}
                    >
                      <div className="soc-creator-chip-avatar">
                        <ProfileAvatar src={creator.avatar} name={creator.name} />
                      </div>
                      <div className="soc-creator-chip-info">
                        <strong>{creator.name}</strong>
                        <span>{creator.projectCount} {creator.projectCount === 1 ? 'project' : 'projects'} • {creator.likesCount} ❤️</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Students Grid */}
            {filteredStudents.length > 0 ? (
              <div className="soc-students-grid">
                {filteredStudents.map(st => {
                  const projCount = studentProjectCounts[st.id] || (st.projects ? Number(st.projects) : 0);
                  const isCurrent = st.id === currentStudentId;
                  const semLabel = st.semester ? (String(st.semester).toLowerCase().includes('sem') ? st.semester : `Sem ${st.semester}`) : 'Sem N/A';
                  const classLabel = [st.course || 'Student', semLabel, st.section].filter(Boolean).join(' • ');
                  const titleText = st.headline || st.goal || '';
                  const bioText = st.bio || '';
                  const skillList = Array.isArray(st.skills)
                    ? st.skills
                    : typeof st.skills === 'string'
                      ? st.skills.split(',').map(s => s.trim()).filter(Boolean)
                      : [];
                  return (
                    <article key={st.id} className="soc-student-card soc-student-profile-tile">
                      {/* Cover Banner */}
                      <div className="soc-student-banner">
                        <img
                          src={st.cover || '/images/campus/podar-college.webp'}
                          alt=""
                          loading="lazy"
                          className="soc-student-banner-img"
                          onError={(e) => {
                            if (!e.currentTarget.dataset.fallback) {
                              e.currentTarget.dataset.fallback = '1';
                              e.currentTarget.src = '/images/demo/demo-campus.jpg';
                            }
                          }}
                        />
                        <div className="soc-student-banner-scrim" />
                        {isCurrent && <span className="soc-you-badge soc-you-banner-badge">You</span>}
                      </div>

                      <div className="soc-student-tile-body">
                        {/* Overlapping Avatar */}
                        <div className="soc-student-avatar-row">
                          <div className="soc-student-avatar">
                            <ProfileAvatar src={st.avatar} name={st.name} />
                          </div>
                        </div>

                        {/* Name, Class & Semester */}
                        <div className="soc-student-info">
                          <div className="soc-student-name-row">
                            <h4 className="soc-student-name">{st.name}</h4>
                            <BadgeCheck size={16} fill="#0d9488" color="#ffffff" />
                          </div>
                          <span className="soc-student-meta">{classLabel}</span>
                          {st.branch && <span className="soc-student-branch">{st.branch}</span>}
                        </div>

                        {/* Headline / Title */}
                        {titleText && (
                          <p className="soc-student-headline">
                            <Sparkles size={13} className="soc-headline-icon" />
                            <span>{titleText}</span>
                          </p>
                        )}

                        {/* Bio */}
                        {bioText && (
                          <p className="soc-student-bio">{bioText}</p>
                        )}

                        {/* Top Skills */}
                        {skillList.length > 0 && (
                          <div className="soc-student-skills">
                            {skillList.slice(0, 3).map((sk, idx) => (
                              <span key={idx} className="soc-student-skill-pill">{sk}</span>
                            ))}
                            {skillList.length > 3 && (
                              <span className="soc-student-skill-more">+{skillList.length - 3}</span>
                            )}
                          </div>
                        )}

                        {/* Stats Row */}
                        <div className="soc-student-stats-row">
                          <div className="soc-student-stat">
                            <strong>{projCount}</strong>
                            <span>Projects</span>
                          </div>
                          <div className="soc-student-stat">
                            <strong>{st.score || 78}/100</strong>
                            <span>P-CARE</span>
                          </div>
                          <div className="soc-student-stat">
                            <strong>{st.completion || 92}%</strong>
                            <span>Readiness</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="soc-student-card-actions">
                          <button
                            type="button"
                            className="soc-btn-primary"
                            onClick={() => {
                              setSelectedAuthor({
                                studentId: st.id,
                                studentName: st.name,
                                studentAvatar: st.avatar,
                                studentCourse: st.course,
                                studentSemester: st.semester
                              });
                            }}
                          >
                            <Folder size={14} />
                            <span>Projects ({projCount})</span>
                          </button>

                          <button
                            type="button"
                            className="soc-btn-secondary"
                            onClick={() => {
                              if (navigate) {
                                navigate('profile', { params: { user: st.id } });
                              } else {
                                pushRoute('profile', isAdmin ? 'admin' : 'student', { params: { user: st.id } });
                              }
                            }}
                            title="View student profile"
                          >
                            <User size={14} />
                            <span>Profile</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="soc-empty-state-card">
                <Users size={40} className="soc-empty-icon" />
                <h3>No students found</h3>
                <p>No student accounts match "{studentSearch || studentCourseFilter}". Try a different keyword.</p>
                <button
                  type="button"
                  className="soc-btn-secondary"
                  onClick={() => { setStudentSearch(''); setStudentCourseFilter('All'); }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : activeTab === 'search' ? (
          <div className="soc-insta-search-view">
            {/* Insta Search Bar */}
            <div className="soc-insta-search-box">
              <Search size={16} className="soc-insta-search-icon" />
              <input
                type="text"
                autoFocus
                placeholder="Search projects, technologies, students..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="soc-clear-btn" onClick={() => setSearchQuery('')}>
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Horizontal Category Chips */}
            <div className="soc-insta-cat-scroll">
              <button
                className={`soc-insta-cat-chip ${selectedCategory === 'All' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('All')}
              >
                All
              </button>
              {(categories.length > 0 ? categories : [
                { id: '1', name: 'Web Development' },
                { id: '2', name: 'Android Development' },
                { id: '3', name: 'Artificial Intelligence' },
                { id: '4', name: 'Machine Learning' },
                { id: '5', name: 'Python' },
                { id: '6', name: 'Java' },
                { id: '7', name: 'C and C++' },
                { id: '8', name: 'Cybersecurity' },
                { id: '9', name: 'Database Management' },
                { id: '10', name: 'Graphic Design' },
                { id: '11', name: 'Business Projects' },
                { id: '12', name: 'Entrepreneurship' },
                { id: '13', name: 'Other' }
              ]).map(cat => (
                <button
                  key={cat.id || cat.name}
                  className={`soc-insta-cat-chip ${selectedCategory === cat.name ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.name)}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Instagram 3-Column Explore Grid */}
            {loading && posts.length === 0 ? (
              <div className="soc-insta-grid-skel">
                {[1, 2, 3, 4, 5, 6].map(n => (
                  <div key={n} className="soc-insta-skel-tile" />
                ))}
              </div>
            ) : posts.length > 0 ? (
              <div className="soc-insta-grid">
                {posts.map(post => {
                  const hasImg = post.images && post.images.length > 0;
                  const coverImg = hasImg ? (post.images[0]?.imageUrl || post.images[0]) : null;

                  return (
                    <div
                      key={post.id}
                      className="soc-insta-grid-item"
                      onClick={() => {
                        setActiveTab('feed');
                        setTimeout(() => {
                          const el = document.getElementById(`post-${post.id}`);
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }, 150);
                      }}
                      title={post.title}
                    >
                      {coverImg ? (
                        <img src={coverImg} alt={post.title} loading="lazy" />
                      ) : (
                        <div className="soc-insta-text-tile">
                          <Code size={22} />
                          <span>{post.title}</span>
                        </div>
                      )}

                      {/* Multi-image badge */}
                      {hasImg && post.images.length > 1 && (
                        <div className="soc-insta-multi-indicator">
                          <Layers size={13} />
                        </div>
                      )}

                      {/* Instagram Hover Stats Overlay */}
                      <div className="soc-insta-hover-overlay">
                        <span>
                          <Heart size={15} fill="#ffffff" />
                          <strong>{post.likesCount || 0}</strong>
                        </span>
                        <span>
                          <MessageSquare size={15} fill="#ffffff" />
                          <strong>{post.commentsCount || 0}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="soc-empty-state-card">
                <Search size={36} className="soc-empty-icon" />
                <h3>No projects found</h3>
                <p>Try searching for different keywords or select another category.</p>
              </div>
            )}
          </div>
        ) : (
          /* STANDARD VERTICAL POSTS FEED (Feed / Saved / My Posts) */
          <>
            {loading && posts.length === 0 ? (
              <div className="soc-skeleton-list">
                {[1, 2, 3].map(n => (
                  <div key={n} className="soc-post-card soc-skeleton-card">
                    <div className="soc-skel-header">
                      <div className="soc-skel-avatar"></div>
                      <div className="soc-skel-lines">
                        <div className="soc-skel-line short"></div>
                        <div className="soc-skel-line tiny"></div>
                      </div>
                    </div>
                    <div className="soc-skel-img"></div>
                    <div className="soc-skel-line"></div>
                    <div className="soc-skel-line medium"></div>
                  </div>
                ))}
              </div>
            ) : posts.length > 0 ? (
              <div className="soc-posts-list">
                {posts.map(post => (
                  <ProjectCard
                    key={post.id}
                    post={post}
                    currentStudentId={currentStudentId}
                    isAdmin={isAdmin}
                    onToggleLike={() => handleToggleLike(post)}
                    onToggleBookmark={() => handleToggleBookmark(post)}
                    onShare={() => handleShare(post)}
                    onEdit={() => { setEditingPost(post); setComposerOpen(true); }}
                    onDelete={() => handleDeletePost(post.id)}
                    onReport={() => setReportingPost(post)}
                    onOpenAuthor={() => setSelectedAuthor(post)}
                    onTagClick={(tag) => setSelectedTag(tag)}
                    notify={notify}
                  />
                ))}

                {page < totalPages && (
                  <div className="soc-load-more-wrap">
                    <button
                      className="soc-btn-secondary"
                      onClick={() => loadFeed(page + 1, true)}
                      disabled={loading}
                    >
                      {loading ? 'Loading more projects...' : 'Load more projects'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="soc-empty-state-card">
                <Folder size={40} className="soc-empty-icon" />
                <h3>{activeTab === 'saved' ? 'No saved projects' : activeTab === 'my' ? 'No published projects yet' : 'No projects found'}</h3>
                <p>{activeTab === 'saved' ? 'Bookmark projects to access them anytime.' : activeTab === 'my' ? 'Publish your builds and showcase your work.' : 'Be the first to share your project.'}</p>
                <button
                  className="soc-btn-primary"
                  onClick={() => { setEditingPost(null); setComposerOpen(true); }}
                >
                  <Plus size={15} />
                  <span>Create New Project</span>
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* ========================================================================= */}
      {/* INSTAGRAM-STYLE FIXED BOTTOM NAVIGATION BAR (Desktop & Mobile View) */}
      {/* ========================================================================= */}
      <nav className="soc-bottom-nav">
        {/* 1. Feed / Home */}
        <button
          className={`soc-bottom-nav-item ${activeTab === 'feed' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('feed');
            setSelectedCategory('All');
            setSelectedTag('');
            setSearchQuery('');
            pushRoute('projects', isAdmin ? 'admin' : 'student', { replace: true });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="Home Feed"
        >
          <Layers size={19} />
          <span>Feed</span>
        </button>

        {/* 2. Search / Explore */}
        <button
          className={`soc-bottom-nav-item ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('search');
            pushRoute('projects', isAdmin ? 'admin' : 'student', { params: { tab: 'search' }, replace: true });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="Search & Explore"
        >
          <Search size={19} />
          <span>Search</span>
        </button>

        {/* 3. Create Center Button */}
        <button
          className="soc-bottom-nav-center-btn"
          onClick={() => {
            setEditingPost(null);
            setComposerOpen(true);
          }}
          title="Create Project"
        >
          <Plus size={22} />
        </button>

        {/* 4. Saved Bookmarks */}
        <button
          className={`soc-bottom-nav-item ${activeTab === 'saved' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('saved');
            setSelectedCategory('All');
            setSelectedTag('');
            pushRoute('projects', isAdmin ? 'admin' : 'student', { params: { tab: 'saved' }, replace: true });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="Saved Projects"
        >
          <Bookmark size={19} />
          <span>Saved</span>
        </button>

        {/* 5. Explore Students */}
        <button
          className={`soc-bottom-nav-item ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('students');
            setSelectedCategory('All');
            setSelectedTag('');
            pushRoute('projects', isAdmin ? 'admin' : 'student', { params: { tab: 'students' }, replace: true });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="Explore Students"
        >
          <div className="soc-nav-icon-wrap">
            <Users size={19} />
          </div>
          <span>Students</span>
        </button>
      </nav>

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE / EDIT PROJECT POST COMPOSER */}
      {/* ========================================================================= */}
      {composerOpen && (
        <ProjectComposerModal
          isOpen={composerOpen}
          onClose={() => { setComposerOpen(false); setEditingPost(null); }}
          postToEdit={editingPost}
          categories={categories}
          currentStudent={{
            id: currentStudentId,
            name: currentStudentName,
            avatar: currentStudentAvatar,
            course: currentStudentCourse,
            semester: currentStudentSem
          }}
          onPostSaved={(savedPost, isEdit) => {
            if (isEdit) {
              setPosts(prev => prev.map(p => p.id === savedPost.id ? savedPost : p));
            } else {
              setPosts(prev => [savedPost, ...prev]);
            }
            setComposerOpen(false);
            setEditingPost(null);
            notify?.(isEdit ? 'Project updated successfully!' : 'Project published to community feed!');
          }}
          notify={notify}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: STUDENT PROFILE SUMMARY */}
      {/* ========================================================================= */}
      {selectedAuthor && (
        <StudentProfileModal
          author={selectedAuthor}
          onClose={() => setSelectedAuthor(null)}
          onOpenProject={(proj) => {
            setSelectedAuthor(null);
            setActiveTab('feed');
            setTimeout(() => {
              const el = document.getElementById(`post-${proj.id}`);
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 150);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: REPORT INAPPROPRIATE POST */}
      {/* ========================================================================= */}
      {reportingPost && (
        <div className="soc-modal-backdrop">
          <div className="soc-modal-card small" onClick={e => e.stopPropagation()}>
            <div className="soc-modal-header">
              <h3>Report Project Post</h3>
              <button className="soc-close-btn" onClick={() => setReportingPost(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmitReport} className="soc-modal-form">
              <p className="soc-modal-desc">
                Help us keep Podar Pathways a safe, respectful academic space.
              </p>
              <label className="soc-form-field">
                <span>Reason for reporting *</span>
                <select value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  <option value="Inappropriate Content">Inappropriate or offensive content</option>
                  <option value="Spam or Advertising">Spam or commercial advertising</option>
                  <option value="Plagiarism / Copyright">Plagiarism or copyright violation</option>
                  <option value="Broken / Malicious Links">Suspicious or malicious link</option>
                  <option value="Harassment">Harassment or bullying</option>
                  <option value="Other">Other issue</option>
                </select>
              </label>
              <label className="soc-form-field">
                <span>Additional details (optional)</span>
                <textarea
                  rows={3}
                  placeholder="Provide context for campus moderators..."
                  value={reportDetails}
                  onChange={e => setReportDetails(e.target.value)}
                />
              </label>
              <div className="soc-modal-actions">
                <button type="button" className="soc-btn-secondary" onClick={() => setReportingPost(null)}>
                  Cancel
                </button>
                <button type="submit" className="soc-btn-danger">
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DRAWER: PROJECT NOTIFICATIONS */}
      {/* ========================================================================= */}
      {notifDrawerOpen && (
        <div
          className="soc-modal-backdrop soc-drawer-backdrop"
          onClick={() => setNotifDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Project Activity Notifications"
        >
          <div className="soc-drawer-panel" onClick={e => e.stopPropagation()}>
            <div className="soc-drawer-header">
              <div className="soc-drawer-title-row">
                <Bell size={18} />
                <h3>Project Activity</h3>
              </div>
              <div className="soc-drawer-header-actions">
                {notifications.some(n => !n.isRead) && (
                  <button type="button" className="soc-mark-read-btn" onClick={handleMarkNotifsRead}>
                    Mark read
                  </button>
                )}
                <button type="button" className="soc-close-btn" onClick={() => setNotifDrawerOpen(false)} aria-label="Close notifications">
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="soc-drawer-body">
              {notifications.length > 0 ? (
                <div className="soc-notif-list">
                  {notifications.map(n => (
                    <div
                      key={n.id}
                      className={`soc-notif-item ${!n.isRead ? 'unread' : ''}`}
                      onClick={() => {
                        setNotifDrawerOpen(false);
                        setActiveTab('feed');
                        if (!n.postId) return;
                        fetch(`/api/projects/${encodeURIComponent(n.postId)}?currentStudentId=${encodeURIComponent(currentStudentId)}`)
                          .then(r => r.ok ? r.json() : null)
                          .then(d => {
                            if (d?.post) {
                              setPosts(prev => prev.some(p => p.id === d.post.id) ? prev : [d.post, ...prev]);
                            }
                            setTimeout(() => {
                              const el = document.getElementById(`post-${n.postId}`);
                              if (el) {
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                el.classList.add('soc-card-highlighted');
                                setTimeout(() => el.classList.remove('soc-card-highlighted'), 2200);
                              }
                            }, 180);
                          })
                          .catch(() => {});
                      }}
                    >
                      <div className="soc-avatar tiny">
                        <ProfileAvatar src={n.actorAvatar} name={n.actorName} />
                      </div>
                      <div className="soc-notif-content">
                        <p>{n.message}</p>
                        <span>{formatRelativeTime(n.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="soc-empty-notifs">
                  <Bell size={32} />
                  <p>No project activity yet. When peers like or comment on your projects, you will see notifications here!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: SOCIAL PROJECT CARD
// =========================================================================
function ProjectCard({
  post,
  currentStudentId,
  isAdmin,
  onToggleLike,
  onToggleBookmark,
  onShare,
  onEdit,
  onDelete,
  onReport,
  onOpenAuthor,
  onTagClick,
  notify
}) {
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(post.comments || []);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [showHeartPop, setShowHeartPop] = useState(false);
  const menuRef = useRef(null);

  // Finger gesture refs
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const lastTapRef = useRef(0);

  const isOwner = post.studentId === currentStudentId;
  const images = post.images || [];

  // Finger gesture: Double tap to like (Instagram-style)
  const triggerDoubleTapLike = () => {
    if (!post.isLiked) {
      onToggleLike();
    }
    setShowHeartPop(true);
    setTimeout(() => setShowHeartPop(false), 800);
  };

  // Finger gesture: Touch swipe left / right on image carousel
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    const now = Date.now();
    const DOUBLE_TAP_GAP = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_GAP) {
      triggerDoubleTapLike();
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;

    if (images.length <= 1) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    // Horizontal finger swipe detection
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      if (deltaX < 0) {
        // Swipe Left: next photo
        setCurrentImgIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
      } else {
        // Swipe Right: previous photo
        setCurrentImgIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
      }
    }
  };

  // Close options menu on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e) { if(e.key === 'Escape') { setMenuOpen(false); menuRef.current?.querySelector('button')?.focus(); } }
    if (menuOpen) { document.addEventListener('mousedown', handleClickOutside); document.addEventListener('keydown', handleKeyDown); }
    return () => { document.removeEventListener('mousedown', handleClickOutside); document.removeEventListener('keydown', handleKeyDown); };
  }, [menuOpen]);

  // Handle comment submit
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/projects/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: currentStudentId,
          content: commentText.trim()
        })
      });
      if (res.ok) {
        const data = await res.json();
        setComments(prev => [...prev, data.comment]);
        setCommentText('');
        post.commentsCount = (post.commentsCount || 0) + 1;
        notify?.('Comment added!');
      }
    } catch (err) {
      notify?.('Could not add comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  // Truncate description text
  const isLongDesc = (post.description || '').length > 220;
  const displayDesc = isLongDesc && !expandedDesc
    ? post.description.slice(0, 220) + '...'
    : post.description;

  return (
    <article className="soc-post-card" id={`post-${post.id}`}>
      {/* 1. AUTHOR HEADER */}
      <div className="soc-post-header">
        <div className="soc-author-box" onClick={onOpenAuthor}>
          <div className="soc-avatar">
            <ProfileAvatar src={post.studentAvatar} name={post.studentName} />
          </div>
          <div className="soc-author-meta">
            <strong className="soc-author-name">{post.studentName}</strong>
            <span className="soc-author-sub">
              {post.studentCourse} • {post.studentSemester} • {formatRelativeTime(post.createdAt)}
            </span>
          </div>
        </div>

        {/* Category Badge & Options Menu */}
        <div className="soc-header-actions" ref={menuRef}>
          <span className="soc-category-badge">
            {getCategoryIcon(post.category, 12)}
            <span>{post.category || 'Web Development'}</span>
          </span>

          <div className="soc-options-dropdown-wrap">
            <button
              className="soc-icon-btn small"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-label="Post Options"
              aria-expanded={menuOpen}
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen && (
              <div className="soc-options-menu">
                <button onClick={() => { setMenuOpen(false); onShare(); }}>
                  <Share2 size={14} />
                  <span>Share Project</span>
                </button>
                {(isOwner || isAdmin) && (
                  <button onClick={() => { setMenuOpen(false); onEdit(); }}>
                    <Edit3 size={14} />
                    <span>Edit Post</span>
                  </button>
                )}
                {(isOwner || isAdmin) && (
                  <button className="danger" onClick={() => { setMenuOpen(false); onDelete(); }}>
                    <Trash2 size={14} />
                    <span>Delete Post</span>
                  </button>
                )}
                {!isOwner && (
                  <button onClick={() => { setMenuOpen(false); onReport(); }}>
                    <Flag size={14} />
                    <span>Report Post</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. PROJECT TITLE */}
      <h2 className="soc-post-title">
        {post.title}
      </h2>

      {/* 3. MULTI-IMAGE CAROUSEL / GALLERY (With Touch Gesture Control) */}
      {images.length > 0 && (
        <div
          className="soc-carousel-container"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onDoubleClick={triggerDoubleTapLike}
        >
          <div className={`soc-carousel-slide ${!post.coverAspectRatio || post.coverAspectRatio === 'auto' ? 'is-natural' : ''}`} style={post.coverAspectRatio && post.coverAspectRatio !== 'auto' ? { aspectRatio: post.coverAspectRatio.replace(':', ' / ') } : undefined}>
            <img
              src={images[currentImgIndex]?.imageUrl || images[currentImgIndex]}
              alt={post.title}
              loading="lazy"
              draggable="false"
            />
            {/* Double Tap Heart Pop Gesture Animation */}
            {showHeartPop && (
              <div className="soc-heart-pop-anim">
                <Heart size={68} fill="#ffffff" color="#ffffff" />
              </div>
            )}
          </div>

          {/* Slide navigation if multiple images */}
          {images.length > 1 && (
            <>
              <button
                className="soc-carousel-arrow left"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentImgIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
                }}
                aria-label="Previous Image"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="soc-carousel-arrow right"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentImgIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
                }}
                aria-label="Next Image"
              >
                <ChevronRight size={18} />
              </button>

              <div className="soc-carousel-counter">
                <span>{currentImgIndex + 1} / {images.length}</span>
              </div>

              <div className="soc-carousel-dots">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    className={`soc-dot ${idx === currentImgIndex ? 'active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); setCurrentImgIndex(idx); }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* 4. POST DESCRIPTION */}
      <div className="soc-post-body">
        <p className="soc-post-desc">
          {displayDesc}
          {isLongDesc && (
            <button
              className="soc-expand-toggle"
              onClick={() => setExpandedDesc(prev => !prev)}
            >
              {expandedDesc ? ' Show less' : ' See more'}
            </button>
          )}
        </p>

        {/* 5. TECH TAGS */}
        {post.tags && post.tags.length > 0 && (
          <div className="soc-post-tags-row">
            {post.tags.map(tag => (
              <button
                key={tag}
                className="soc-tech-tag-pill"
                onClick={() => onTagClick?.(tag.replace(/^#/, ''))}
              >
                #{tag.replace(/^#/, '')}
              </button>
            ))}
          </div>
        )}

        {/* 6. EXTERNAL LINKS (Live Demo, GitHub, YouTube) */}
        {(post.demoUrl || post.githubUrl || post.youtubeUrl) && (
          <div className="soc-links-bar">
            {post.demoUrl && (
              <a
                href={/^https?:\/\//i.test(post.demoUrl) ? post.demoUrl : `https://${post.demoUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="soc-link-pill primary"
                title="Open Live Website / Prototype"
              >
                <ExternalLink size={13} />
                <span>Live Project</span>
              </a>
            )}
            {post.githubUrl && (
              <a
                href={/^https?:\/\//i.test(post.githubUrl) ? post.githubUrl : `https://${post.githubUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="soc-link-pill github"
                title="View GitHub Repository"
              >
                <GithubIcon size={13} />
                <span>Repository</span>
              </a>
            )}
            {post.youtubeUrl && (
              <a
                href={post.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="soc-link-pill youtube"
                title="Watch Video Presentation"
              >
                <YoutubeIcon size={13} />
                <span>Video Walkthrough</span>
              </a>
            )}
          </div>
        )}
      </div>

      {/* 7. ACTION BUTTONS (Like, Comment, Bookmark, Share) */}
      <div className="soc-post-actions-bar">
        <div className="soc-actions-left">
          <button
            className={`soc-action-btn like ${post.isLiked ? 'active' : ''}`}
            onClick={onToggleLike}
            title={post.isLiked ? 'Unlike' : 'Like Project'}
          >
            <Heart size={18} className={post.isLiked ? 'fill-heart' : ''} />
            <span>{post.likesCount || 0}</span>
          </button>

          <button
            className="soc-action-btn comment"
            onClick={() => setCommentsOpen(prev => !prev)}
            title="Comments"
          >
            <MessageSquare size={18} />
            <span>{post.commentsCount || 0}</span>
          </button>

          <button
            className="soc-action-btn share"
            onClick={onShare}
            title="Share Project"
          >
            <Share2 size={18} />
          </button>
        </div>

        <div className="soc-actions-right">
          <button
            className={`soc-action-btn bookmark ${post.isBookmarked ? 'active' : ''}`}
            onClick={onToggleBookmark}
            title={post.isBookmarked ? 'Saved in Bookmarks' : 'Save Project'}
          >
            <Bookmark size={18} className={post.isBookmarked ? 'fill-bm' : ''} />
          </button>
        </div>
      </div>

      {/* 8. COLLAPSIBLE COMMENTS SECTION */}
      {commentsOpen && (
        <div className="soc-comments-section">
          {/* Add comment box */}
          <form onSubmit={handleAddComment} className="soc-comment-input-row">
            <input
              type="text"
              placeholder="Write a constructive comment or question..."
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              disabled={submittingComment}
            />
            <button
              type="submit"
              className="soc-comment-send-btn"
              disabled={!commentText.trim() || submittingComment}
            >
              <Send size={15} />
            </button>
          </form>

          {/* Comments list */}
          <div className="soc-comments-thread">
            {comments.length > 0 ? (
              comments.map(c => (
                <div key={c.id} className="soc-comment-bubble">
                  <div className="soc-avatar tiny">
                    <ProfileAvatar src={c.studentAvatar} name={c.studentName} />
                  </div>
                  <div className="soc-comment-body">
                    <div className="soc-comment-meta">
                      <strong>{c.studentName}</strong>
                      <span>{formatRelativeTime(c.createdAt)}</span>
                    </div>
                    <p>{c.content}</p>

                    {/* Nested replies */}
                    {c.replies && c.replies.length > 0 && (
                      <div className="soc-replies-list">
                        {c.replies.map(r => (
                          <div key={r.id} className="soc-reply-bubble">
                            <strong>{r.studentName}</strong>: {r.content}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="soc-no-comments">No comments yet. Start the conversation!</p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

// =========================================================================
// SUB-COMPONENT: CREATE / EDIT PROJECT MODAL (COMPOSER)
// =========================================================================
// =========================================================================
// SUB-COMPONENT: CREATE / EDIT PROJECT POST COMPOSER MODAL
// =========================================================================
const DRAFT_KEY = 'podar_project_draft';
const QUICK_TECH_TAGS = [
  'React', 'Node.js', 'Python', 'TailwindCSS', 'Flutter', 'TypeScript',
  'MySQL', 'MongoDB', 'Next.js', 'MachineLearning', 'FastAPI', 'Docker',
  'Firebase', 'Java', 'C++', 'GraphQL'
];
const PROJECT_PHOTO_FILTERS = {
  Original: 'none',
  Clarendon: 'contrast(1.15) saturate(1.35)',
  Juno: 'saturate(1.3) sepia(.1)',
  Lark: 'brightness(1.08) saturate(.85)',
  Moon: 'grayscale(.85) contrast(1.1)',
  Gingham: 'sepia(.08) contrast(.95) brightness(1.05)'
};
const PROJECT_GRADIENT_COVER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#172554"/><stop offset=".52" stop-color="#4338ca"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/><circle cx="1320" cy="140" r="260" fill="#fff" opacity=".08"/><circle cx="180" cy="820" r="340" fill="#fff" opacity=".06"/></svg>')}`;

function applyProjectPhotoFilter(imageData, filterName) {
  const filter = PROJECT_PHOTO_FILTERS[filterName] || 'none';
  if (!imageData || filter === 'none' || imageData.startsWith('data:image/svg+xml')) return Promise.resolve(imageData);
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        if (!context) return resolve(imageData);
        context.filter = filter;
        context.drawImage(image, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', .9));
      } catch {
        resolve(imageData);
      }
    };
    image.onerror = () => resolve(imageData);
    image.src = imageData;
  });
}

function ProjectComposerModal({
  isOpen,
  onClose,
  postToEdit,
  categories,
  currentStudent,
  onPostSaved,
  notify
}) {
  const isEdit = !!postToEdit;

  // Check if draft exists for new posts
  const [hasDraft, setHasDraft] = useState(() => {
    if (isEdit) return false;
    try {
      return !!localStorage.getItem(DRAFT_KEY);
    } catch {
      return false;
    }
  });

  const [title, setTitle] = useState(postToEdit?.title || '');
  const [description, setDescription] = useState(postToEdit?.description || '');
  const [category, setCategory] = useState(postToEdit?.category || '');
  const [demoUrl, setDemoUrl] = useState(postToEdit?.demoUrl || '');
  const [githubUrl, setGithubUrl] = useState(postToEdit?.githubUrl || '');
  const [youtubeUrl, setYoutubeUrl] = useState(postToEdit?.youtubeUrl || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState(postToEdit?.tags || []);
  const [showLinks, setShowLinks] = useState(() => !!(postToEdit?.demoUrl || postToEdit?.githubUrl || postToEdit?.youtubeUrl));
  const [showTags, setShowTags] = useState(() => !!(postToEdit?.tags && postToEdit.tags.length > 0));
  const [showMediaBox, setShowMediaBox] = useState(() => !!(postToEdit?.images && postToEdit.images.length > 0));

  // Images state: array of { imageUrl, caption }
  const [images, setImages] = useState(() => {
    if (postToEdit?.images && postToEdit.images.length > 0) {
      return postToEdit.images.map(img => typeof img === 'string' ? { imageUrl: img, caption: '' } : img);
    }
    return [];
  });
  const [compressing, setCompressing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [composerStep, setComposerStep] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(postToEdit?.coverAspectRatio || 'auto');
  const [photoFilter, setPhotoFilter] = useState(postToEdit?.photoFilter || 'Original');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [useGradientCover, setUseGradientCover] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const photoTouchStart = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [isOpen]);

  // Restore saved draft
  const handleRestoreDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.title) setTitle(d.title);
      if (d.description) setDescription(d.description);
      if (d.category) setCategory(d.category);
      if (d.demoUrl) setDemoUrl(d.demoUrl);
      if (d.githubUrl) setGithubUrl(d.githubUrl);
      if (d.youtubeUrl) setYoutubeUrl(d.youtubeUrl);
      if (Array.isArray(d.tags)) setTags(d.tags);
      if (Array.isArray(d.images)) setImages(d.images);
      if (d.coverAspectRatio) setAspectRatio(d.coverAspectRatio);
      if (d.photoFilter) setPhotoFilter(d.photoFilter);
      if (d.useGradientCover) setUseGradientCover(true);
      setHasDraft(false);
      notify?.('Draft restored successfully!');
    } catch (e) {
      notify?.('Could not restore draft.');
    }
  };

  // Discard draft
  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {}
    setHasDraft(false);
  };

  // Explicit Save Draft
  const handleSaveDraft = () => {
    if (!title.trim() && !description.trim() && images.length === 0) {
      notify?.('Add some project details before saving draft.');
      return;
    }
    try {
      const draftObj = {
        title,
        description,
        category,
        demoUrl,
        githubUrl,
        youtubeUrl,
        tags,
        images,
        coverAspectRatio: aspectRatio,
        photoFilter,
        useGradientCover,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftObj));
      notify?.('Draft saved! You can resume editing anytime.');
    } catch (e) {
      notify?.('Unable to save draft locally.');
    }
  };

  // Add tag
  const handleAddTag = (textToAdd) => {
    const raw = textToAdd || tagInput;
    const clean = raw.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  // Remove tag
  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  // Sanitize external URLs
  const sanitizeUrl = (str) => {
    const trimmed = (str || '').trim();
    if (!trimmed) return '';
    if (!/^https?:\/\//i.test(trimmed)) {
      return 'https://' + trimmed;
    }
    return trimmed;
  };

  // Image Upload with client compression
  const processProjectFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    if (images.length + files.length > 8) {
      notify?.('Maximum 8 photos/screenshots allowed per project post.');
      return;
    }

    setCompressing(true);
    setUseGradientCover(false);
    try {
      const newImages = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const compressedDataUrl = await compressProjectImage(file);
        newImages.push({
          imageUrl: compressedDataUrl,
          caption: file.name.replace(/\.[^/.]+$/, '')
        });
      }
      setImages(prev => [...prev, ...newImages]);
    } catch (err) {
      notify?.('Failed to process image files.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => processProjectFiles(e.target.files);

  // Remove image
  const handleRemoveImage = (index) => {
    setImages(images.filter((_, idx) => idx !== index));
  };

  // Update caption for specific image
  const handleImageCaptionChange = (index, newCaption) => {
    setImages(images.map((img, idx) => idx === index ? { ...img, caption: newCaption } : img));
  };

  // Save / Publish
  const handlePublish = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!category) { notify?.('Please select a project category.'); return; }
    if (!title.trim()) {
      notify?.('Please provide a project title.');
      return;
    }
    if (!description.trim()) {
      notify?.('Please provide a project description or summary.');
      return;
    }

    setPublishing(true);
    const cleanedDemo = sanitizeUrl(demoUrl);
    const cleanedGithub = sanitizeUrl(githubUrl);
    const cleanedYoutube = sanitizeUrl(youtubeUrl);

    const imagesToPublish = images.length ? images : useGradientCover
      ? [{ imageUrl: PROJECT_GRADIENT_COVER, caption: 'Gradient cover' }]
      : [];
    const filteredImages = await Promise.all(imagesToPublish.map(async image => ({
      ...image,
      imageUrl: await applyProjectPhotoFilter(image.imageUrl || image, photoFilter)
    })));

    const payload = {
      studentId: currentStudent?.id || '',
      studentName: currentStudent?.name || 'Student',
      studentAvatar: currentStudent?.avatar || '',
      studentCourse: currentStudent?.course || '',
      studentSemester: currentStudent?.semester || '',
      title: title.trim(),
      description: description.trim(),
      category,
      demoUrl: cleanedDemo,
      githubUrl: cleanedGithub,
      youtubeUrl: cleanedYoutube,
      tags: tags.length > 0 ? tags : ['Project'],
      images: filteredImages,
      coverAspectRatio: aspectRatio,
      photoFilter,
      useGradientCover
    };

    let savedSuccessfully = false;

    // 1. Try sending to API
    try {
      const url = isEdit ? `/api/projects/${postToEdit.id}` : '/api/projects';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.post) {
          savedSuccessfully = true;
          const savedPost = { ...data.post, coverAspectRatio: aspectRatio, photoFilter };
          // Clear draft
          try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
          // Save to local backup cache
          try {
            const localSaved = JSON.parse(localStorage.getItem('podar_local_projects') || '[]');
            const updated = isEdit
              ? localSaved.map(p => p.id === savedPost.id ? savedPost : p)
              : [savedPost, ...localSaved.filter(p => p.id !== savedPost.id)];
            localStorage.setItem('podar_local_projects', JSON.stringify(updated));
          } catch (e) {}

          onPostSaved(savedPost, isEdit);
          notify?.(isEdit ? 'Project updated successfully!' : 'Project published to community feed!');
          return;
        }
      }
    } catch (err) {
      console.warn('API error when publishing, using local fallback:', err);
    }

    // 2. Client-side Fallback (Guarantee the project is never lost)
    if (!savedSuccessfully) {
      const fallbackPost = {
        id: isEdit ? postToEdit.id : `proj-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        studentId: payload.studentId,
        studentName: payload.studentName,
        studentAvatar: payload.studentAvatar,
        studentCourse: payload.studentCourse,
        studentSemester: payload.studentSemester,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        demoUrl: payload.demoUrl,
        githubUrl: payload.githubUrl,
        youtubeUrl: payload.youtubeUrl,
        tags: payload.tags,
        images: payload.images,
        coverAspectRatio: payload.coverAspectRatio,
        photoFilter: payload.photoFilter,
        likesCount: isEdit ? (postToEdit.likesCount || 0) : 0,
        commentsCount: isEdit ? (postToEdit.commentsCount || 0) : 0,
        isLiked: false,
        isBookmarked: false,
        comments: [],
        createdAt: isEdit ? postToEdit.createdAt : new Date().toISOString()
      };

      try {
        const localSaved = JSON.parse(localStorage.getItem('podar_local_projects') || '[]');
        const updated = isEdit
          ? localSaved.map(p => p.id === fallbackPost.id ? fallbackPost : p)
          : [fallbackPost, ...localSaved.filter(p => p.id !== fallbackPost.id)];
        localStorage.setItem('podar_local_projects', JSON.stringify(updated));
        localStorage.removeItem(DRAFT_KEY);
      } catch (e) {}

      onPostSaved(fallbackPost, isEdit);
      notify?.(isEdit ? 'Project updated successfully!' : 'Project published to community feed!');
    }

    setPublishing(false);
  };

  const categoryList = (categories && categories.length > 0 ? categories : [
    { name: 'Web Development' },
    { name: 'Android Development' },
    { name: 'Artificial Intelligence' },
    { name: 'Machine Learning' },
    { name: 'Python' },
    { name: 'Java' },
    { name: 'C and C++' },
    { name: 'Cybersecurity' },
    { name: 'Database Management' },
    { name: 'Graphic Design' },
    { name: 'Business Projects' },
    { name: 'Marketing' },
    { name: 'Entrepreneurship' },
    { name: 'Other' }
  ]);

  return createPortal((
    <div className="soc-modal-backdrop soc-composer-backdrop" onClick={onClose}>
      <div className="soc-modal-card li-composer-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit project post' : 'Create a project post'}>
        {/* LinkedIn-style Author Header */}
        <div className="li-composer-header">
          <div className="li-composer-author">
            <div className="li-composer-avatar">
              <ProfileAvatar src={currentStudent?.avatar || DEFAULT_STUDENT_AVATAR} name={currentStudent?.name || 'Student'} />
            </div>
            <div className="li-composer-author-meta">
              <strong>{currentStudent?.name || 'Student'}</strong>
              <div className="li-composer-pill-row">
                <select
                  aria-label="Project category"
                  className="li-composer-category-pill"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">Select category *</option>
                  {category && !categoryList.some(item => item.name === category) && <option value={category}>{category}</option>}
                  {categoryList.map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <span className="li-composer-audience">Campus Feed</span>
              </div>
            </div>
          </div>
          <button type="button" className="li-composer-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Draft Recovery Banner */}
        {hasDraft && !isEdit && (
          <div className="soc-draft-banner">
            <span>You have an unposted project draft. Resume it?</span>
            <div className="soc-draft-banner-btns">
              <button type="button" className="soc-btn-outline-sm" onClick={handleRestoreDraft}>
                Restore Draft
              </button>
              <button type="button" className="soc-btn-ghost-sm" onClick={handleDiscardDraft}>
                Discard
              </button>
            </div>
          </div>
        )}

        <form id="soc-project-composer-form" onSubmit={handlePublish} className="li-composer-form">
          <div className="li-composer-body">
            {/* Project Title */}
            <input
              type="text"
              className="li-title-input"
              placeholder="Project title (e.g. CampusKart — Peer Marketplace) *"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={140}
            />

            {/* Main Open Caption / Story */}
            <textarea
              className="li-caption-textarea"
              rows={5}
              placeholder="What did you build? Share the problem you solved, tools used, and what you learned..."
              value={description}
              onChange={e => setDescription(e.target.value)}
            />

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => { setShowMediaBox(true); handleFileChange(e); }}
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              style={{ display: 'none' }}
            />

            {/* Inline Media Preview / Dropzone (LinkedIn-style) */}
            {(showMediaBox || images.length > 0 || useGradientCover) && (
              <div
                className={`li-media-box ${dragOver ? 'is-dragging' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={e => { e.preventDefault(); setDragOver(false); }}
                onDrop={e => {
                  e.preventDefault();
                  setDragOver(false);
                  setShowMediaBox(true);
                  processProjectFiles(e.dataTransfer?.files);
                }}
              >
                <div className="li-media-box-header">
                  <span>Project Media ({images.length}/8)</span>
                  {compressing && <span className="soc-compressing-badge">Optimizing…</span>}
                  {images.length === 0 && !useGradientCover && (
                    <button type="button" className="li-media-dismiss" onClick={() => setShowMediaBox(false)} aria-label="Hide media box">
                      <X size={15} />
                    </button>
                  )}
                </div>

                {images.length === 0 && useGradientCover ? (
                  <div className="soc-project-gradient-preview" style={{ aspectRatio: '16 / 9' }}>
                    <span>Podar Gradient Cover</span>
                    <button type="button" onClick={() => setUseGradientCover(false)}>Remove</button>
                  </div>
                ) : images.length === 0 ? (
                  <div className="li-media-empty" onClick={() => fileInputRef.current?.click()}>
                    <ImageIcon size={28} />
                    <strong>Drop screenshots here or click to browse</strong>
                    <span>PNG, JPG, WebP · Up to 8 images</span>
                  </div>
                ) : (
                  <div className="li-media-grid">
                    {images.map((img, idx) => (
                      <div key={idx} className="li-media-thumb">
                        <img src={img.imageUrl || img} alt={`Project preview ${idx + 1}`} />
                        <button
                          type="button"
                          className="li-media-remove"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {images.length < 8 && (
                      <button
                        type="button"
                        className="li-media-add-more"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={compressing}
                      >
                        <Plus size={22} />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Inline Technology Tags Panel */}
            {(showTags || tags.length > 0) && (
              <div className="li-panel-card">
                <div className="li-panel-head">
                  <span><Sparkles size={14} /> Technologies & Skills</span>
                </div>
                <div className="soc-tag-input-row">
                  <input
                    type="text"
                    placeholder="Type a tag (e.g. React) & press Enter"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <button type="button" className="soc-btn-outline" onClick={() => handleAddTag()}>
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="soc-tags-selected-strip">
                    {tags.map(t => (
                      <span key={t} className="soc-selected-tag">
                        #{t}
                        <button type="button" onClick={() => handleRemoveTag(t)} title="Remove tag"><X size={12} /></button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="soc-quick-tags-list">
                  {QUICK_TECH_TAGS.slice(0, 10).map(t => (
                    <button
                      key={t}
                      type="button"
                      className={`soc-quick-tag-chip ${tags.includes(t) ? 'selected' : ''}`}
                      onClick={() => tags.includes(t) ? handleRemoveTag(t) : handleAddTag(t)}
                    >
                      {tags.includes(t) ? '✓ ' : '+ '}{t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Inline External Project Links Panel */}
            {showLinks && (
              <div className="li-panel-card">
                <div className="li-panel-head">
                  <span><Globe size={14} /> Project Links (Optional)</span>
                </div>
                <div className="li-links-stack">
                  <div className="li-link-field">
                    <Globe size={15} />
                    <input
                      type="text"
                      placeholder="Live website URL (e.g. https://myproject.vercel.app)"
                      value={demoUrl}
                      onChange={e => setDemoUrl(e.target.value)}
                    />
                  </div>
                  <div className="li-link-field">
                    <GithubIcon size={15} />
                    <input
                      type="text"
                      placeholder="GitHub repository (e.g. github.com/username/repo)"
                      value={githubUrl}
                      onChange={e => setGithubUrl(e.target.value)}
                    />
                  </div>
                  <div className="li-link-field">
                    <YoutubeIcon size={15} />
                    <input
                      type="text"
                      placeholder="YouTube demo URL (e.g. youtube.com/watch?v=...)"
                      value={youtubeUrl}
                      onChange={e => setYoutubeUrl(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* LinkedIn-style Bottom Action Toolbar */}
          <div className="li-composer-footer">
            <div className="li-toolbar-icons">
              <button
                type="button"
                className={`li-tool-btn ${images.length > 0 || showMediaBox ? 'active' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                title="Add photos"
                aria-label="Add project photos"
              >
                <ImageIcon size={19} />
                <span>Media</span>
              </button>
              <button
                type="button"
                className={`li-tool-btn ${showTags ? 'active' : ''}`}
                onClick={() => setShowTags(v => !v)}
                title="Add technology tags"
                aria-label="Toggle technology tags"
              >
                <Sparkles size={19} />
                <span>Tags</span>
              </button>
              <button
                type="button"
                className={`li-tool-btn ${showLinks ? 'active' : ''}`}
                onClick={() => setShowLinks(v => !v)}
                title="Add live or GitHub links"
                aria-label="Toggle project links"
              >
                <Globe size={19} />
                <span>Links</span>
              </button>
              {images.length === 0 && (
                <button
                  type="button"
                  className={`li-tool-btn ${useGradientCover ? 'active' : ''}`}
                  onClick={() => { setUseGradientCover(v => !v); setShowMediaBox(true); }}
                  title="Use gradient cover"
                  aria-label="Toggle gradient cover"
                >
                  <Palette size={19} />
                  <span>Cover</span>
                </button>
              )}
            </div>

            <div className="li-toolbar-submit">
              {!isEdit && (
                <button
                  type="button"
                  className="li-draft-btn"
                  onClick={handleSaveDraft}
                  disabled={publishing}
                >
                  Save Draft
                </button>
              )}
              <button
                type="submit"
                className="li-post-btn"
                disabled={publishing || compressing}
              >
                {publishing ? 'Posting…' : isEdit ? 'Save' : 'Post'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  ), document.body);
}

// =========================================================================
// SUB-COMPONENT: STUDENT CREATOR PROFILE MODAL
// =========================================================================
function StudentProfileModal({ author, onClose, onOpenProject }) {
  const [authorProjects, setAuthorProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/projects?studentId=${encodeURIComponent(author.studentId)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.posts) setAuthorProjects(data.posts);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [author.studentId]);

  return (
    <div className="soc-modal-backdrop">
      <div className="soc-modal-card author-profile-card" onClick={e => e.stopPropagation()}>
        <div className="soc-profile-header-banner">
          <button className="soc-close-btn light" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="soc-profile-body">
          <div className="soc-profile-avatar-wrap">
            <div className="soc-avatar large">
              <ProfileAvatar src={author.studentAvatar} name={author.studentName} />
            </div>
          </div>

          <h2 className="soc-profile-name">{author.studentName}</h2>
          <p className="soc-profile-program">{author.studentCourse} • {author.studentSemester}</p>

          <div className="soc-profile-stats-strip">
            <div>
              <strong>{authorProjects.length}</strong>
              <span>Projects</span>
            </div>
            <div>
              <strong>
                {authorProjects.reduce((acc, p) => acc + (p.likesCount || 0), 0)}
              </strong>
              <span>Likes Received</span>
            </div>
          </div>

          <h3 className="soc-profile-section-heading">Published Projects</h3>
          <div className="soc-author-projects-grid">
            {loading ? (
              <p>Loading projects...</p>
            ) : authorProjects.length > 0 ? (
              authorProjects.map(proj => (
                <div
                  key={proj.id}
                  className="soc-author-proj-card"
                  onClick={() => onOpenProject(proj)}
                >
                  {proj.images && proj.images[0] ? (
                    <img src={proj.images[0].imageUrl || proj.images[0]} alt={proj.title} />
                  ) : (
                    <div className="soc-fallback-img">
                      <Code size={24} />
                    </div>
                  )}
                  <div className="soc-author-proj-meta">
                    <h4>{proj.title}</h4>
                    <span>{proj.likesCount || 0} likes • {proj.category}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="soc-no-comments">No projects published yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// ADMIN COMPONENT: ADMIN PROJECTS MANAGEMENT & MODERATION VIEW
// =========================================================================
export function AdminProjectsManagementView({ state, setState, session, notify, navigate }) {
  const [activeTab, setActiveTab] = useState('projects'); // 'projects' | 'reports' | 'categories'
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalLikes: 0,
    totalComments: 0,
    reportedCount: 0,
    creatorsCount: 0
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [courseFilter, setCourseFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'likes' | 'comments'
  const [loading, setLoading] = useState(true);

  // New Category input
  const [newCatName, setNewCatName] = useState('');

  // Detailed Project Inspection Modal State
  const [inspectingProject, setInspectingProject] = useState(null);
  const [projectComments, setProjectComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [adminCommentInput, setAdminCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Delete Confirmation Modal Target
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Fetch all admin data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [projRes, repRes, catRes, statRes] = await Promise.all([
        fetch('/api/projects?limit=100'),
        fetch('/api/projects/admin/reports'),
        fetch('/api/projects/categories'),
        fetch('/api/projects/admin/stats')
      ]);

      if (projRes.ok) {
        const d = await projRes.json();
        setProjects(d.posts || []);
      }
      if (repRes.ok) {
        const d = await repRes.json();
        setReports(d.reports || []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        setCategories(d.categories || []);
      }
      if (statRes.ok) {
        const d = await statRes.json();
        setStats(d.stats || {});
      }
    } catch (e) {
      console.warn('Error loading admin project data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Open Project Inspection Modal & Load Comments
  const handleOpenInspect = async (post) => {
    setInspectingProject(post);
    setLoadingComments(true);
    try {
      const res = await fetch(`/api/projects/${post.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setProjectComments(data.comments || []);
      } else {
        setProjectComments(post.comments || []);
      }
    } catch {
      setProjectComments(post.comments || []);
    } finally {
      setLoadingComments(false);
    }
  };

  // Delete project as admin
  const confirmDeleteProject = async () => {
    if (!deleteTarget) return;
    const postId = deleteTarget.id;
    const postTitle = deleteTarget.title;

    try {
      const res = await fetch(`/api/projects/${postId}?isAdmin=1`, { method: 'DELETE' });
      if (res.ok) {
        setProjects(prev => prev.filter(p => p.id !== postId));
        setReports(prev => prev.filter(r => r.postId !== postId));
        notify?.(`Project "${postTitle}" deleted successfully.`);
        if (inspectingProject?.id === postId) {
          setInspectingProject(null);
        }
      } else {
        notify?.('Could not delete project.');
      }
    } catch {
      notify?.('Could not delete project.');
    } finally {
      setDeleteTarget(null);
    }
  };

  // Dismiss a reported post report
  const handleDismissReport = async (reportId) => {
    try {
      const res = await fetch(`/api/projects/admin/reports/${reportId}`, { method: 'DELETE' });
      if (res.ok) {
        setReports(prev => prev.filter(r => r.id !== reportId));
        notify?.('Report dismissed. Project remains published.');
      }
    } catch {
      setReports(prev => prev.filter(r => r.id !== reportId));
      notify?.('Report dismissed.');
    }
  };

  // Delete a specific comment as admin
  const handleDeleteComment = async (commentId) => {
    try {
      const res = await fetch(`/api/projects/comments/${commentId}`, { method: 'DELETE' });
      if (res.ok) {
        setProjectComments(prev => prev.filter(c => c.id !== commentId));
        if (inspectingProject) {
          setProjects(prev => prev.map(p =>
            p.id === inspectingProject.id
              ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 1) - 1) }
              : p
          ));
        }
        notify?.('Comment removed.');
      }
    } catch {
      notify?.('Could not remove comment.');
    }
  };

  // Post official administrator comment
  const handleAddAdminComment = async (e) => {
    e.preventDefault();
    if (!adminCommentInput.trim() || !inspectingProject) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/projects/${inspectingProject.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: session?.id || 'admin-root',
          content: `🛡️ [Administrator Review]: ${adminCommentInput.trim()}`
        })
      });
      if (res.ok) {
        const data = await res.json();
        setProjectComments(prev => [...prev, data.comment]);
        setAdminCommentInput('');
        setProjects(prev => prev.map(p =>
          p.id === inspectingProject.id
            ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
            : p
        ));
        notify?.('Administrator comment published.');
      }
    } catch {
      notify?.('Could not post comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  // Add category as admin
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await fetch('/api/projects/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCatName.trim() })
      });
      if (res.ok) {
        const d = await res.json();
        setCategories(prev => [...prev, d.category]);
        setNewCatName('');
        notify?.(`Category "${newCatName.trim()}" added!`);
      }
    } catch {
      notify?.('Could not add category.');
    }
  };

  // Delete category as admin
  const handleDeleteCategory = async (catId, catName) => {
    if (!window.confirm(`Delete category "${catName}"?`)) return;
    try {
      const res = await fetch(`/api/projects/categories/${catId}`, { method: 'DELETE' });
      if (res.ok) {
        setCategories(prev => prev.filter(c => c.id !== catId));
        notify?.(`Category "${catName}" deleted.`);
      }
    } catch {
      notify?.('Could not delete category.');
    }
  };

  // Set of reported post IDs for flagging cards
  const reportedPostIds = useMemo(() => {
    return new Set(reports.map(r => r.postId));
  }, [reports]);

  // Filtered and Sorted Projects
  const filteredProjects = useMemo(() => {
    let list = projects.filter(p => {
      // Category filter
      if (selectedCategory !== 'All') {
        if ((p.category || '').toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }
      // Course filter
      if (courseFilter !== 'All') {
        if (academicCourseOption(p.studentCourse) !== courseFilter) return false;
      }
      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const inTitle = (p.title || '').toLowerCase().includes(q);
        const inAuthor = (p.studentName || '').toLowerCase().includes(q);
        const inCat = (p.category || '').toLowerCase().includes(q);
        const inDesc = (p.description || '').toLowerCase().includes(q);
        const inTags = Array.isArray(p.tags) && p.tags.some(t => t.toLowerCase().includes(q));
        if (!inTitle && !inAuthor && !inCat && !inDesc && !inTags) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortOrder === 'newest') {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
      if (sortOrder === 'likes') {
        return (b.likesCount || 0) - (a.likesCount || 0);
      }
      if (sortOrder === 'comments') {
        return (b.commentsCount || 0) - (a.commentsCount || 0);
      }
      return 0;
    });
  }, [projects, selectedCategory, courseFilter, search, sortOrder]);

  const pendingReportsCount = reports.filter(r => r.status === 'pending').length;

  return (
    <div className="minimal-admin-container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '4px 0 40px' }}>
      {/* 1. Header with Title & Action */}
      <div className="minimal-admin-header" style={{ marginBottom: '18px' }}>
        <div>
          <span className="pp-eyebrow">PORTFOLIO GOVERNANCE</span>
          <h1 className="minimal-admin-title">Student Projects Platform</h1>
          <p className="minimal-admin-subtitle">Review student portfolios, categories, and community reports.</p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="cas-btn cas-btn-sm cas-btn-primary"
            onClick={() => setActiveTab('categories')}
            type="button"
          >
            <Layers size={14} strokeWidth={1.5} />
            <span>Manage Categories</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Minimal KPI Tiles */}
      <div className="admin-kpi-grid">
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={`admin-kpi-tile ${activeTab === 'projects' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Total Projects</span>
          <strong className="admin-kpi-val">{stats.totalProjects || projects.length}</strong>
        </button>

        <div className="admin-kpi-tile">
          <span className="admin-kpi-label">Total Reactions</span>
          <strong className="admin-kpi-val">{stats.totalLikes || 0}</strong>
        </div>

        <div className="admin-kpi-tile">
          <span className="admin-kpi-label">Student Creators</span>
          <strong className="admin-kpi-val">{stats.creatorsCount || 0}</strong>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`admin-kpi-tile ${activeTab === 'reports' ? 'is-active' : ''}`}
        >
          <span className="admin-kpi-label">Flagged Reports</span>
          <strong className="admin-kpi-val" style={{ color: pendingReportsCount > 0 ? '#b91c1c' : '#17324d' }}>
            {pendingReportsCount}
          </strong>
        </button>
      </div>

      {/* 3. Filters (When on All Projects Tab) */}
      {activeTab === 'projects' && (
        <div className="cas-filter-bar" style={{ marginBottom: 16 }}>
          <div className="cas-search-wrap" style={{ maxWidth: 280 }}>
            <Search size={14} strokeWidth={1.5} />
            <input
              type="text"
              className="cas-input"
              placeholder="Search projects..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <select
              className="cas-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              title="Filter by category"
              aria-label="Filter projects by category"
            >
              <option value="All">All Categories ({projects.length})</option>
              {(categories.length > 0 ? categories : [
                { id: '1', name: 'Web Development' },
                { id: '2', name: 'Android Development' },
                { id: '3', name: 'Artificial Intelligence' },
                { id: '4', name: 'Machine Learning' },
                { id: '5', name: 'Python' },
                { id: '6', name: 'Cybersecurity' },
                { id: '7', name: 'Cloud & DevOps' }
              ]).map(cat => {
                const count = projects.filter(p => (p.category || '').toLowerCase() === cat.name.toLowerCase()).length;
                return (
                  <option key={cat.id || cat.name} value={cat.name}>
                    {cat.name}{count > 0 ? ` (${count})` : ''}
                  </option>
                );
              })}
            </select>

            <select
              className="cas-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={courseFilter}
              onChange={e => setCourseFilter(e.target.value)}
              title="Filter by course"
              aria-label="Filter projects by course"
            >
              <option value="All">All Courses</option>
              {ACADEMIC_COURSES.map(course => <option key={course} value={course}>{course}</option>)}
            </select>

            <select
              className="cas-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
              title="Sort projects"
              aria-label="Sort projects"
            >
              <option value="newest">Newest First</option>
              <option value="likes">Most Liked</option>
              <option value="comments">Most Discussed</option>
            </select>
          </div>
        </div>
      )}

      {/* TAB 1: ALL PROJECTS */}
      {activeTab === 'projects' && (
        <>
          {filteredProjects.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '14px' }}>
              {filteredProjects.map(post => {
                const isReported = reportedPostIds.has(post.id);
                const coverImg = Array.isArray(post.images) && post.images.length > 0 ? post.images[0] : (post.image || null);
                const hasMultipleImgs = Array.isArray(post.images) && post.images.length > 1;

                return (
                  <article
                    key={post.id}
                    className="admin-tile-card"
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      borderColor: isReported ? '#fca5a5' : '#dfe8ea'
                    }}
                  >
                    {/* 1. Author Row & Admin Delete Button */}
                    <div style={{ padding: '12px 14px', borderBottom: '1px solid #dfe8ea', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <ProfileAvatar
                          src={post.studentAvatar}
                          name={post.studentName}
                          style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '1px solid #dfe8ea', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block', fontSize: 13, color: '#17324d', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.studentName}</strong>
                          <span style={{ fontSize: 11.5, color: '#6b7d8f' }}>
                            {post.studentCourse ? `${post.studentCourse} · ${post.studentSemester || 'V'}` : 'Student Portfolio'}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {isReported && (
                          <span className="cas-status-pill" style={{ borderColor: '#fecaca', color: '#b91c1c' }}>
                            <AlertCircle size={11} /> Flagged
                          </span>
                        )}
                        <button
                          type="button"
                          className="cas-btn cas-btn-sm cas-btn-danger"
                          onClick={() => setDeleteTarget(post)}
                          title="Delete project post"
                        >
                          <Trash2 size={13} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    {/* 2. Visual Project Media Cover */}
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16/9',
                        background: '#eef3f5',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        borderBottom: '1px solid #dfe8ea'
                      }}
                      onClick={() => handleOpenInspect(post)}
                    >
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={post.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#6b7d8f', gap: 6 }}>
                          <Code size={28} strokeWidth={1.5} />
                          <span style={{ fontSize: 12.5, fontWeight: 600 }}>{post.title}</span>
                        </div>
                      )}

                      <div style={{ position: 'absolute', top: 8, left: 8, right: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
                        {post.category && (
                          <span className="cas-status-pill" style={{ background: 'rgba(255,255,255,0.94)', fontSize: 11 }}>
                            {post.category}
                          </span>
                        )}
                        {hasMultipleImgs && (
                          <span className="cas-status-pill" style={{ background: 'rgba(255,255,255,0.94)', fontSize: 11 }}>
                            <Layers size={11} /> {post.images.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 3. Card Body */}
                    <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <h3
                        style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#17324d', cursor: 'pointer', lineHeight: 1.3 }}
                        onClick={() => handleOpenInspect(post)}
                      >
                        {post.title}
                      </h3>

                      {post.description && (
                        <p style={{ margin: 0, fontSize: 12.5, color: '#6b7d8f', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {post.description}
                        </p>
                      )}

                      {Array.isArray(post.tags) && post.tags.length > 0 && (
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
                          {post.tags.slice(0, 4).map(tag => (
                            <span key={tag} className="cas-status-pill" style={{ fontSize: 11, background: '#f4f7f8' }}>
                              #{tag}
                            </span>
                          ))}
                          {post.tags.length > 4 && (
                            <span style={{ fontSize: 11, color: '#6b7d8f' }}>+{post.tags.length - 4}</span>
                          )}
                        </div>
                      )}

                      {(post.demoUrl || post.githubUrl) && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                          {post.demoUrl && (
                            <a href={post.demoUrl} target="_blank" rel="noreferrer" className="cas-btn cas-btn-sm" style={{ textDecoration: 'none' }}>
                              <ExternalLink size={12} strokeWidth={1.5} />
                              <span>Live Demo</span>
                            </a>
                          )}
                          {post.githubUrl && (
                            <a href={post.githubUrl} target="_blank" rel="noreferrer" className="cas-btn cas-btn-sm" style={{ textDecoration: 'none' }}>
                              <GithubIcon size={12} strokeWidth={1.5} />
                              <span>Code</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 4. Admin Footer */}
                    <div style={{ padding: '10px 14px', borderTop: '1px solid #dfe8ea', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f4f7f8' }}>
                      <div className="cas-tabular" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#6b7d8f' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Heart size={13} strokeWidth={1.5} /> {post.likesCount || 0}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MessageSquare size={13} strokeWidth={1.5} /> {post.commentsCount || 0}
                        </span>
                      </div>

                      <button type="button" className="cas-btn cas-btn-sm" onClick={() => handleOpenInspect(post)}>
                        Inspect
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: '60px 20px', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <Folder size={44} color="#94a3b8" />
              <h3 style={{ margin: '12px 0 6px 0', fontSize: '17px', color: '#0f172a' }}>No student projects match your filters</h3>
              <p style={{ margin: '0 0 16px 0', fontSize: '13.5px', color: '#64748b' }}>
                Try selecting a different category or clearing search terms.
              </p>
              <button
                type="button"
                className="minimal-btn-secondary"
                onClick={() => { setSearch(''); setSelectedCategory('All'); setCourseFilter('All'); }}
                style={{ margin: '0 auto' }}
              >
                Reset All Filters
              </button>
            </div>
          )}
        </>
      )}

      {/* TAB 2: FLAGGED REPORTS MODERATION */}
      {activeTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {reports.length > 0 ? (
            reports.map(r => (
              <div
                key={r.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                  boxShadow: '0 1px 3px rgba(220, 38, 38, 0.05)'
                }}
              >
                <div style={{ flex: 1, minWidth: '260px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ background: '#fee2e2', color: '#dc2626', fontSize: '11.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px' }}>
                      Reported: {r.reason || 'Flagged by student'}
                    </span>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      {formatRelativeTime(r.createdAt)}
                    </span>
                  </div>

                  <h4 style={{ margin: '4px 0', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                    {r.postTitle || `Project ID: ${r.postId}`}
                  </h4>

                  <p style={{ margin: 0, fontSize: '12.5px', color: '#475569' }}>
                    Author: <strong>{r.authorName || 'Student'}</strong> • Reported by: <strong>{r.reporterName || 'Anonymous Student'}</strong>
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="minimal-btn-secondary"
                    onClick={() => handleDismissReport(r.id)}
                    style={{ fontSize: '12.5px', padding: '6px 12px' }}
                  >
                    <Check size={13} color="#059669" />
                    <span>Dismiss Flag</span>
                  </button>

                  <button
                    type="button"
                    className="minimal-btn-danger"
                    onClick={() => handleDelete(r.postId, r.postTitle || 'Reported Project')}
                    style={{ fontSize: '12.5px', padding: '6px 12px' }}
                  >
                    <Trash2 size={13} />
                    <span>Remove Project</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: '60px 20px', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <CheckCircle2 size={44} color="#10b981" />
              <h3 style={{ margin: '12px 0 6px 0', fontSize: '17px', color: '#0f172a' }}>Zero Pending Reports</h3>
              <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b' }}>
                All student projects are verified and compliant with college community standards.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CATEGORIES MANAGEMENT */}
      {activeTab === 'categories' && (
        <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
            Manage Project Showcase Categories
          </h3>
          <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#64748b' }}>
            Add, update, or remove track tags that students use to categorize their portfolio builds.
          </p>

          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '10px', maxWidth: '520px', marginBottom: '24px' }}>
            <input
              type="text"
              placeholder="e.g. Blockchain & Web3, AR / VR Projects..."
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
            />
            <button type="submit" className="minimal-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={15} />
              <span>Add Category</span>
            </button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
            {categories.map(cat => {
              const count = projects.filter(p => (p.category || '').toLowerCase() === cat.name.toLowerCase()).length;
              return (
                <div
                  key={cat.id || cat.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>{cat.name}</strong>
                    <span style={{ display: 'block', fontSize: '11.5px', color: '#64748b' }}>{count} {count === 1 ? 'project' : 'projects'}</span>
                  </div>
                  <button
                    type="button"
                    className="minimal-btn-action delete"
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    title="Delete category"
                    style={{ padding: '4px' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Project Full Inspection & Comments Moderation Modal */}
      {inspectingProject && (
        <div className="minimal-modal-backdrop">
          <div
            className="minimal-modal-dialog"
            style={{ maxWidth: '720px', width: '95%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="minimal-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {inspectingProject.category || 'Portfolio Project'}
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '18px', color: '#0f172a' }}>
                  {inspectingProject.title}
                </h3>
              </div>
              <button className="minimal-close-btn" onClick={() => setInspectingProject(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="minimal-modal-body" style={{ maxHeight: '72vh', overflowY: 'auto', padding: '20px' }}>
              {/* Author Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="soc-avatar">
                    <ProfileAvatar src={inspectingProject.studentAvatar} name={inspectingProject.studentName} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '14px', color: '#0f172a' }}>{inspectingProject.studentName}</strong>
                    <span style={{ display: 'block', fontSize: '12px', color: '#64748b' }}>
                      {inspectingProject.studentCourse} • {inspectingProject.studentSemester || ''}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {inspectingProject.demoUrl && (
                    <a
                      href={inspectingProject.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="minimal-btn-secondary"
                      style={{ fontSize: '12px', padding: '5px 10px', textDecoration: 'none' }}
                    >
                      <ExternalLink size={12} /> Live Project ↗
                    </a>
                  )}
                  {inspectingProject.githubUrl && (
                    <a
                      href={inspectingProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="minimal-btn-secondary"
                      style={{ fontSize: '12px', padding: '5px 10px', textDecoration: 'none' }}
                    >
                      <GithubIcon size={12} /> GitHub ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Cover Image Carousel or Single Image */}
              {Array.isArray(inspectingProject.images) && inspectingProject.images.length > 0 && (
                <div style={{ marginBottom: '16px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#0f172a' }}>
                  <img
                    src={inspectingProject.images[0]}
                    alt={inspectingProject.title}
                    style={{ width: '100%', maxHeight: '340px', objectFit: 'contain' }}
                  />
                </div>
              )}

              {/* Description */}
              <div style={{ marginBottom: '20px' }}>
                <h5 style={{ margin: '0 0 6px 0', fontSize: '13px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Project Overview
                </h5>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#1e293b', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                  {inspectingProject.description || 'No description provided.'}
                </p>
              </div>

              {/* Tech Stack */}
              {Array.isArray(inspectingProject.tags) && inspectingProject.tags.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <h5 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Technologies & Tools
                  </h5>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {inspectingProject.tags.map(t => (
                      <span key={t} style={{ background: '#f1f5f9', color: '#1e293b', fontSize: '12px', fontWeight: 600, padding: '3px 9px', borderRadius: '5px' }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments & Moderation Section */}
              <div style={{ paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h5 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                    Comments & Peer Reviews ({projectComments.length})
                  </h5>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>Admin Moderation Active</span>
                </div>

                {/* Add Official Admin Comment Form */}
                <form onSubmit={handleAddAdminComment} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                  <input
                    type="text"
                    placeholder="Post official feedback or administrative note..."
                    value={adminCommentInput}
                    onChange={e => setAdminCommentInput(e.target.value)}
                    style={{ flex: 1, padding: '7px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                  />
                  <button
                    type="submit"
                    className="minimal-btn-primary"
                    disabled={submittingComment || !adminCommentInput.trim()}
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    <Send size={12} />
                    <span>Post Note</span>
                  </button>
                </form>

                {/* Comments List with Admin Delete buttons */}
                {loadingComments ? (
                  <p style={{ fontSize: '12.5px', color: '#64748b' }}>Loading comments...</p>
                ) : projectComments.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {projectComments.map(c => (
                      <div
                        key={c.id}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '10px'
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                            <strong style={{ fontSize: '12.5px', color: '#0f172a' }}>{c.studentName || 'Student'}</strong>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>• {formatRelativeTime(c.createdAt)}</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '12.5px', color: '#334155', lineHeight: '1.4' }}>
                            {c.content}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="minimal-btn-action delete"
                          onClick={() => handleDeleteComment(c.id)}
                          title="Delete inappropriate comment"
                          style={{ padding: '3px 6px', fontSize: '11px' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '12.5px', color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>
                    No comments have been posted on this project yet.
                  </p>
                )}
              </div>
            </div>

            <div className="minimal-modal-footer" style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="minimal-btn-danger"
                onClick={() => {
                  setDeleteTarget(inspectingProject);
                }}
                style={{ fontSize: '12.5px', padding: '6px 14px' }}
              >
                <Trash2 size={13} />
                <span>Delete Project</span>
              </button>

              <button
                type="button"
                className="minimal-btn-secondary"
                onClick={() => setInspectingProject(null)}
                style={{ fontSize: '12.5px', padding: '6px 16px' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog small" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>Delete Student Project</h3>
              <button className="minimal-close-btn" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="minimal-modal-body">
              <p style={{ margin: '0 0 10px 0', fontSize: '13.5px', color: '#1e293b' }}>
                Are you sure you want to permanently delete <strong>"{deleteTarget.title}"</strong> by <strong>{deleteTarget.studentName}</strong>?
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#dc2626' }}>
                ⚠️ This action cannot be undone. All screenshots, tags, and peer comments will be deleted.
              </p>
            </div>
            <div className="minimal-modal-footer">
              <button className="minimal-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button className="minimal-btn-danger" onClick={confirmDeleteProject}>
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
