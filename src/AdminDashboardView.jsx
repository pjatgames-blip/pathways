import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  BookOpen,
  Briefcase,
  Building2,
  Trophy,
  Award,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { DEFAULT_STUDENT_AVATAR } from './defaultAvatar.js';
import './course-admin-studio.css';

export function AdminDashboardView({ state, session, navigate }) {
  const students = state?.students || [];
  const courses = state?.courses || [];
  const placements = state?.placements || [];
  const internships = state?.internships || [];
  const opportunities = state?.opportunities || [];

  const [clicks, setClicks] = useState([]);
  const [certificates, setCertificates] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/programs/all-clicks', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/certificates', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]).then(([clicksData, certsData]) => {
      if (cancelled) return;
      if (Array.isArray(clicksData?.clicks)) setClicks(clicksData.clicks);
      if (Array.isArray(certsData)) setCertificates(certsData);
    });
    return () => { cancelled = true; };
  }, []);

  const rosterStats = useMemo(() => {
    const adminAdded = students.filter(s => Number(s.addedByAdmin) === 1 && s.email);
    const total = adminAdded.length || (state?.roster || []).length;
    const activated = adminAdded.filter(s => Number(s.isRegistered) === 1).length;
    const pct = total > 0 ? Math.round((activated / total) * 100) : 0;
    return { total, activated, pending: Math.max(0, total - activated), pct };
  }, [students, state?.roster]);

  const avgScore = useMemo(() => {
    if (!students.length) return 0;
    return Math.round(students.reduce((sum, s) => sum + Number(s.score || 0), 0) / students.length);
  }, [students]);

  const readinessBreakdown = useMemo(() => {
    const high = students.filter(s => Number(s.score || 0) >= 75).length;
    const mid = students.filter(s => {
      const sc = Number(s.score || 0);
      return sc >= 40 && sc < 75;
    }).length;
    const low = Math.max(0, students.length - high - mid);
    const total = Math.max(1, students.length);
    return {
      high,
      mid,
      low,
      highPct: Math.round((high / total) * 100),
      midPct: Math.round((mid / total) * 100),
      lowPct: Math.round((low / total) * 100)
    };
  }, [students]);

  const departmentDistribution = useMemo(() => {
    const counts = {};
    for (const s of students) {
      const key = (s.course || 'Unassigned').trim();
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [students]);

  const dailyClickSeries = useMemo(() => {
    const byDate = {};
    for (const ck of clicks) {
      const d = (ck.clickedAt || '').slice(0, 10);
      if (d) byDate[d] = (byDate[d] || 0) + 1;
    }
    const today = new Date();
    return Array.from({ length: 14 }, (_, idx) => {
      const dt = new Date(today);
      dt.setDate(today.getDate() - (13 - idx));
      return byDate[dt.toISOString().slice(0, 10)] || 0;
    });
  }, [clicks]);

  const pendingCerts = useMemo(() => certificates.filter(c => c.status === 'pending').length, [certificates]);
  const verifiedCerts = useMemo(() => certificates.filter(c => c.status === 'verified').length, [certificates]);

  const modules = [
    { id: 'students', title: 'Student Directory', desc: 'Enrolled accounts & CSV signup roster', count: students.length, icon: Users },
    { id: 'courses', title: 'Course Studio', desc: 'Courses, drafts & click analytics', count: courses.length, icon: BookOpen },
    { id: 'placements', title: 'Placements Studio', desc: 'Campus placement drives & packages', count: placements.length, icon: Building2 },
    { id: 'internships', title: 'Internships Studio', desc: 'Verified internships & stipends', count: internships.length, icon: Briefcase },
    { id: 'opportunities', title: 'Opportunities Studio', desc: 'Hackathons, challenges & fellowships', count: opportunities.length, icon: Trophy },
    { id: 'certificates', title: 'Certificates', desc: 'Credential review & verification', count: certificates.length || 'Review', icon: Award }
  ];

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const maxDept = Math.max(1, ...departmentDistribution.map(([, v]) => v));
  const maxClickDay = Math.max(1, ...dailyClickSeries);

  // SVG Donut ring math (radius 36, circumference ~ 226.2)
  const R = 36;
  const C = 2 * Math.PI * R;
  const highDash = (readinessBreakdown.highPct / 100) * C;
  const midDash = (readinessBreakdown.midPct / 100) * C;
  const lowDash = Math.max(0, C - highDash - midDash);

  return (
    <div className="cas-root">
      <div className="cas-hub" style={{ paddingTop: 4 }}>
        {/* 1. Executive Presentation Banner */}
        <section
          className="cas-card"
          style={{
            marginBottom: 18,
            borderLeft: '4px solid var(--cas-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
            padding: '22px 24px'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
              <span className="pp-eyebrow" style={{ marginBottom: 0 }}>ADMINISTRATION</span>
              <span className="cas-status-pill" style={{ fontSize: 11 }}>
                <span className="cas-dot cas-dot-emerald" />
                <span>{todayLabel}</span>
              </span>
            </div>
            <h1 className="cas-hub-title">Hey! {session?.name || session?.admin?.name || 'Admin'}</h1>
            <p className="pp-subtitle">Institutional overview of students, courses, and career drives.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="cas-btn" onClick={() => navigate('admins')}>
              <ShieldCheck size={15} strokeWidth={1.5} />
              <span>Admins</span>
            </button>
            <button type="button" className="cas-btn" onClick={() => navigate('courses')}>
              <BookOpen size={15} strokeWidth={1.5} />
              <span>Course Studio</span>
            </button>
            <button type="button" className="cas-btn cas-btn-primary" onClick={() => navigate('students')}>
              <Users size={15} strokeWidth={1.5} />
              <span>Manage Students</span>
            </button>
          </div>
        </section>

        {/* 2. 4 Executive KPI Cards */}
        <section className="admin-kpi-grid" aria-label="Executive KPIs">
          <button type="button" className="admin-kpi-tile" onClick={() => navigate('students')}>
            <span className="admin-kpi-label">Total Students</span>
            <strong className="admin-kpi-val">{students.length}</strong>
            <span style={{ fontSize: 11.5, color: 'var(--cas-muted)' }}>
              {rosterStats.activated} activated · {rosterStats.pending} pending
            </span>
          </button>

          <button type="button" className="admin-kpi-tile" onClick={() => navigate('students')}>
            <span className="admin-kpi-label">Roster Activation</span>
            <strong className="admin-kpi-val">{rosterStats.pct}%</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <div className="cas-retention-bar"><span style={{ width: `${rosterStats.pct}%` }} /></div>
              <span className="cas-tabular" style={{ fontSize: 11, color: 'var(--cas-muted)' }}>{rosterStats.activated}/{rosterStats.total}</span>
            </div>
          </button>

          <button type="button" className="admin-kpi-tile" onClick={() => navigate('courses')}>
            <span className="admin-kpi-label">Course Engagement</span>
            <strong className="admin-kpi-val">{clicks.length}</strong>
            <span className="cas-tabular" style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>
              Across {courses.length} published courses
            </span>
          </button>

          <button type="button" className="admin-kpi-tile" onClick={() => navigate('students')}>
            <span className="admin-kpi-label">Avg P-CARE Readiness</span>
            <strong className="admin-kpi-val">{avgScore}%</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <div className="cas-retention-bar"><span style={{ width: `${avgScore}%` }} /></div>
              <span className="cas-tabular" style={{ fontSize: 11, color: 'var(--cas-muted)' }}>Benchmark 75%</span>
            </div>
          </button>
        </section>

        {/* 3. Presentation Visual Analytics Row (3 Cards) */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 14,
            marginBottom: 18
          }}
        >
          {/* Card A: Readiness Donut Chart */}
          <div className="cas-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <strong style={{ fontSize: 14, color: 'var(--cas-ink)' }}>P-CARE Readiness Distribution</strong>
              <span style={{ fontSize: 11.5, color: 'var(--cas-muted)' }}>Cohort</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ position: 'relative', width: 96, height: 96, flexShrink: 0 }}>
                <svg viewBox="0 0 96 96" style={{ width: 96, height: 96, transform: 'rotate(-90deg)' }}>
                  <circle cx="48" cy="48" r={R} fill="none" stroke="#eef3f5" strokeWidth="10" />
                  {students.length > 0 && (
                    <>
                      <circle cx="48" cy="48" r={R} fill="none" stroke="#10b981" strokeWidth="10" strokeDasharray={`${highDash} ${C}`} strokeDashoffset={0} />
                      <circle cx="48" cy="48" r={R} fill="none" stroke="#2878b7" strokeWidth="10" strokeDasharray={`${midDash} ${C}`} strokeDashoffset={-highDash} />
                      <circle cx="48" cy="48" r={R} fill="none" stroke="#cbd5e1" strokeWidth="10" strokeDasharray={`${lowDash} ${C}`} strokeDashoffset={-(highDash + midDash)} />
                    </>
                  )}
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <strong className="cas-tabular" style={{ fontSize: 16, color: 'var(--cas-ink)' }}>{avgScore}%</strong>
                  <span style={{ fontSize: 10, color: 'var(--cas-muted)' }}>Avg</span>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span className="cas-dot cas-dot-emerald" />Ready (75%+)</span>
                  <strong className="cas-tabular">{readinessBreakdown.high}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span className="cas-dot cas-dot-blue" />Building (40–74%)</span>
                  <strong className="cas-tabular">{readinessBreakdown.mid}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span className="cas-dot cas-dot-zinc" />Starter (&lt;40%)</span>
                  <strong className="cas-tabular">{readinessBreakdown.low}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Card B: 14-Day Course Click Trend */}
          <div className="cas-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong style={{ fontSize: 14, color: 'var(--cas-ink)' }}>14-Day Course Activity</strong>
              <span className="cas-tabular" style={{ fontSize: 11.5, color: 'var(--cas-muted)' }}>{clicks.length} clicks</span>
            </div>
            <svg viewBox="0 0 280 92" style={{ width: '100%', height: 92, display: 'block' }}>
              <line x1="6" y1="82" x2="274" y2="82" stroke="#dfe8ea" strokeWidth="1" />
              <polyline
                fill="none"
                stroke="#2878b7"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={dailyClickSeries.map((val, idx) => {
                  const x = (idx / 13) * 264 + 8;
                  const y = 78 - (val / maxClickDay) * 62;
                  return `${x},${y}`;
                }).join(' ')}
              />
            </svg>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--cas-muted)', marginTop: 4 }}>
              <span>14 days ago</span>
              <span>Today</span>
            </div>
          </div>

          {/* Card C: Program Distribution */}
          <div className="cas-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <strong style={{ fontSize: 14, color: 'var(--cas-ink)' }}>Academic Programs</strong>
              <span className="cas-tabular" style={{ fontSize: 11.5, color: 'var(--cas-muted)' }}>{students.length} students</span>
            </div>
            {departmentDistribution.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {departmentDistribution.map(([dept, count]) => (
                  <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 82, fontSize: 12, fontWeight: 600, color: 'var(--cas-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {dept}
                    </span>
                    <div className="cas-retention-bar" style={{ height: 7, background: 'var(--cas-subtle)' }}>
                      <span style={{ width: `${Math.round((count / maxDept) * 100)}%`, background: 'var(--cas-accent)', borderRadius: 99 }} />
                    </div>
                    <span className="cas-tabular" style={{ width: 24, fontSize: 12, fontWeight: 600, textAlign: 'right' }}>{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--cas-muted)' }}>No student records yet.</p>
            )}
          </div>
        </section>

        {/* 4. 6 Quick-Launch Studio Tiles */}
        <section className="cas-module-grid" style={{ marginBottom: 18 }} aria-label="Admin Studios">
          {modules.map(m => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                className="cas-module-tile"
                style={{ padding: '16px 18px' }}
                onClick={() => navigate(m.id)}
              >
                <div className="cas-module-tile-top">
                  <Icon size={17} strokeWidth={1.5} />
                  <span className="cas-module-count">{m.count}</span>
                </div>
                <div>
                  <h2 className="cas-module-title">{m.title}</h2>
                  <p className="cas-module-desc">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </section>

        {/* 5. Bottom Split: Recent Student Activity + Governance Action Queue */}
        <section className="cas-wizard-grid admin-dash-split">
          <div className="cas-table-card">
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <strong style={{ fontSize: 14, color: 'var(--cas-ink)' }}>Recent Student Activity</strong>
              <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate('students')}>
                <span>Open Directory</span>
                <ArrowRight size={13} strokeWidth={1.5} />
              </button>
            </div>
            <table className="cas-table cas-tabular">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course &amp; Sem</th>
                  <th>P-CARE</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Profile</th>
                </tr>
              </thead>
              <tbody>
                {students.length > 0 ? students.slice(0, 5).map(s => {
                  const isActivated = Number(s.isRegistered) === 1;
                  return (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <ProfileAvatar
                            src={s.avatar || DEFAULT_STUDENT_AVATAR}
                            name={s.name}
                            className="avatar-img"
                            style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--cas-border)', flexShrink: 0 }}
                          />
                          <div>
                            <strong>{s.name}</strong>
                            <span className="cas-course-sub" style={{ display: 'block' }}>{s.email || s.phone || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--cas-muted)' }}>{s.course || 'BCA'} · {s.semester || 'V'}</td>
                      <td><strong>{Number(s.score || 0)}/100</strong></td>
                      <td>
                        <span className="cas-status-pill">
                          <span className={`cas-dot ${isActivated ? 'cas-dot-emerald' : 'cas-dot-amber'}`} />
                          <span>{isActivated ? 'Active' : 'Pending'}</span>
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate(`admin-student:${s.id}`)}>
                          View
                        </button>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--cas-muted)' }}>
                      No student accounts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Governance & Action Queue */}
          <div className="cas-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ fontSize: 14, color: 'var(--cas-ink)' }}>Governance &amp; Action Queue</strong>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--cas-subtle)', borderRadius: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Clock size={14} strokeWidth={1.5} color="#d97706" />
                <span>Pending Certificates</span>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong className="cas-tabular">{pendingCerts}</strong>
                <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate('certificates')}>Review</button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--cas-subtle)', borderRadius: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <CheckCircle2 size={14} strokeWidth={1.5} color="#059669" />
                <span>Verified Certificates</span>
              </span>
              <strong className="cas-tabular">{verifiedCerts}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--cas-subtle)', borderRadius: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Users size={14} strokeWidth={1.5} color="#2878b7" />
                <span>Pending Roster Signups</span>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong className="cas-tabular">{rosterStats.pending}</strong>
                <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate('students')}>Roster</button>
              </div>
            </div>

            <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--cas-border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="cas-btn cas-btn-sm" style={{ flex: 1 }} onClick={() => navigate('admins')}>
                <ShieldCheck size={13} strokeWidth={1.5} />
                <span>Admin Access</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
