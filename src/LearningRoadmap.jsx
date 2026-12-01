import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Compass,
  BookOpen,
  FileText,
  Target,
  Building2
} from 'lucide-react';
import './course-admin-studio.css';

const TRACKS = {
  'Full-Stack Developer': [
    {
      phase: 'Phase 01 · Foundations',
      title: 'Core Programming & Databases',
      items: [
        { id: 'fs-1', title: 'Version Control with Git & GitHub', desc: 'Branching, pull requests, and clean commit workflows.', actionLabel: 'Open Projects', actionPage: 'projects' },
        { id: 'fs-2', title: 'Data Structures & Problem Solving', desc: 'Arrays, trees, hash maps, and recursion fundamentals.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'fs-3', title: 'Relational Databases & SQL', desc: 'Schema design, joins, indexing, and CRUD queries.', actionLabel: 'Open Courses', actionPage: 'courses' }
      ]
    },
    {
      phase: 'Phase 02 · Engineering',
      title: 'Web Stack & Live Portfolio',
      items: [
        { id: 'fs-4', title: 'Modern Frontend (React & TypeScript)', desc: 'Component architecture, hooks, and responsive UI.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'fs-5', title: 'Backend APIs & Authentication', desc: 'RESTful endpoints, validation, and session security.', actionLabel: 'Open Projects', actionPage: 'projects' },
        { id: 'fs-6', title: 'Publish 2+ Projects on Student Showcase', desc: 'Add live demo URLs, tech tags, and screenshots.', actionLabel: 'Open Projects', actionPage: 'projects' }
      ]
    },
    {
      phase: 'Phase 03 · Credentials',
      title: 'Certifications & Resume Readiness',
      items: [
        { id: 'fs-7', title: 'Earn & Verify a Partner Certificate', desc: 'Complete a course and submit for admin verification.', actionLabel: 'Certificates', actionPage: 'certificates' },
        { id: 'fs-8', title: 'Build an ATS-Ready Resume', desc: 'Quantify project outcomes and align skills.', actionLabel: 'Resume Builder', actionPage: 'resume' },
        { id: 'fs-9', title: 'Complete Mock Interview Prep', desc: 'Practice technical & HR questions with AI Coach.', actionLabel: 'AI Coach', actionPage: 'coach' }
      ]
    },
    {
      phase: 'Phase 04 · Placement',
      title: 'Internships & Campus Drives',
      items: [
        { id: 'fs-10', title: 'Apply to 3+ Verified Internships', desc: 'Target roles matching your verified stack.', actionLabel: 'Internships', actionPage: 'internships' },
        { id: 'fs-11', title: 'Register for Campus Placement Drives', desc: 'Keep P-CARE readiness above 75%.', actionLabel: 'Placements', actionPage: 'placements' },
        { id: 'fs-12', title: 'Share Your Digital Career Passport', desc: 'Use your verified QR profile in applications.', actionLabel: 'Passport', actionPage: 'passport' }
      ]
    }
  ],
  'Cloud & DevOps': [
    {
      phase: 'Phase 01 · Foundations',
      title: 'Linux, Networking & Scripting',
      items: [
        { id: 'cd-1', title: 'Linux CLI & Shell Scripting', desc: 'Permissions, processes, SSH, and bash automation.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'cd-2', title: 'Networking & DNS Fundamentals', desc: 'HTTP/HTTPS, TCP/IP, ports, and load balancing.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'cd-3', title: 'Python or Go Automation', desc: 'Write scripts for cloud & CI tasks.', actionLabel: 'Open Courses', actionPage: 'courses' }
      ]
    },
    {
      phase: 'Phase 02 · Cloud & Containers',
      title: 'AWS, Docker & CI/CD Pipelines',
      items: [
        { id: 'cd-4', title: 'AWS Cloud Practitioner Track', desc: 'IAM, EC2, S3, RDS, and serverless basics.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'cd-5', title: 'Containerize an App with Docker', desc: 'Multi-stage Dockerfiles and compose setups.', actionLabel: 'Open Projects', actionPage: 'projects' },
        { id: 'cd-6', title: 'Automated CI/CD Deployment', desc: 'Build & test pipelines with GitHub Actions.', actionLabel: 'Open Projects', actionPage: 'projects' }
      ]
    },
    {
      phase: 'Phase 03 · Credentials & Drives',
      title: 'Verification & Career Applications',
      items: [
        { id: 'cd-7', title: 'Verify Cloud Certificate', desc: 'Upload AWS/Cloud credential for P-CARE boost.', actionLabel: 'Certificates', actionPage: 'certificates' },
        { id: 'cd-8', title: 'Finalize Resume & Apply', desc: 'Apply to DevOps internships & campus drives.', actionLabel: 'Internships', actionPage: 'internships' }
      ]
    }
  ],
  'Data & AI': [
    {
      phase: 'Phase 01 · Foundations',
      title: 'Python, Statistics & SQL',
      items: [
        { id: 'ai-1', title: 'Python for Data Analysis', desc: 'NumPy, Pandas, and data cleaning workflows.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'ai-2', title: 'SQL & Analytical Querying', desc: 'Aggregations, window functions, and datasets.', actionLabel: 'Open Courses', actionPage: 'courses' }
      ]
    },
    {
      phase: 'Phase 02 · Machine Learning',
      title: 'Modeling & Portfolio Projects',
      items: [
        { id: 'ai-3', title: 'Supervised & Unsupervised ML', desc: 'Scikit-learn, evaluation metrics, and tuning.', actionLabel: 'Open Courses', actionPage: 'courses' },
        { id: 'ai-4', title: 'Publish an End-to-End ML Project', desc: 'Include dataset insights, model cards, and demo.', actionLabel: 'Open Projects', actionPage: 'projects' }
      ]
    },
    {
      phase: 'Phase 03 · Readiness',
      title: 'Certificates, Resume & Internships',
      items: [
        { id: 'ai-5', title: 'Upload Verified AI/Data Certificate', desc: 'Get admin verification for your credential.', actionLabel: 'Certificates', actionPage: 'certificates' },
        { id: 'ai-6', title: 'Apply to Data & BI Internships', desc: 'Submit your ATS resume to partner companies.', actionLabel: 'Internships', actionPage: 'internships' }
      ]
    }
  ]
};

export function LearningRoadmap({ student, navigate, notify }) {
  const storageKey = `podar-roadmap-${student?.id || 'default'}`;
  const [track, setTrack] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return TRACKS[saved.track] ? saved.track : 'Full-Stack Developer';
    } catch {
      return 'Full-Stack Developer';
    }
  });

  const [completed, setCompleted] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return Array.isArray(saved.completed) ? saved.completed : [];
    } catch {
      return [];
    }
  });

  const phases = TRACKS[track] || TRACKS['Full-Stack Developer'];
  const allItems = useMemo(() => phases.flatMap(p => p.items), [phases]);
  const doneCount = useMemo(() => allItems.filter(i => completed.includes(i.id)).length, [allItems, completed]);
  const progressPct = allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0;

  const persist = (nextTrack, nextCompleted) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ track: nextTrack, completed: nextCompleted }));
    } catch {}
  };

  const toggleItem = (id) => {
    const next = completed.includes(id)
      ? completed.filter(x => x !== id)
      : [...completed, id];
    setCompleted(next);
    persist(track, next);
    if (!completed.includes(id)) notify?.('Milestone marked complete!');
  };

  const handleTrackChange = (nextTrack) => {
    setTrack(nextTrack);
    persist(nextTrack, completed);
  };

  return (
    <div className="cas-root">
      <div className="cas-hub" style={{ paddingTop: 4 }}>
        {/* 3-Line Editorial Header */}
        <header className="cas-hub-header" style={{ marginBottom: 18 }}>
          <div>
            <span className="pp-eyebrow">CAREER ROADMAP</span>
            <h1 className="cas-hub-title">Learning Roadmap</h1>
            <p className="pp-subtitle">Track semester milestones, technical skills, and placement readiness step by step.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="cas-select"
              style={{ width: 'auto', minWidth: 190 }}
              value={track}
              onChange={e => handleTrackChange(e.target.value)}
              aria-label="Select career track"
            >
              {Object.keys(TRACKS).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <button type="button" className="cas-btn cas-btn-primary" onClick={() => navigate?.('courses')}>
              <BookOpen size={14} strokeWidth={1.5} />
              <span>Browse Courses</span>
            </button>
          </div>
        </header>

        {/* 4 Minimal KPI Tiles */}
        <section className="admin-kpi-grid" aria-label="Roadmap Metrics">
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Roadmap Progress</span>
            <strong className="admin-kpi-val">{progressPct}%</strong>
            <div className="cas-retention-bar" style={{ marginTop: 4 }}>
              <span style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Milestones Completed</span>
            <strong className="admin-kpi-val">{doneCount}/{allItems.length}</strong>
          </div>

          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Target Track</span>
            <strong className="admin-kpi-val" style={{ fontSize: 16 }}>{track}</strong>
          </div>

          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Academic Standing</span>
            <strong className="admin-kpi-val" style={{ fontSize: 16 }}>
              {student?.course || 'BCA'} · {student?.semester || 'V'}
            </strong>
          </div>
        </section>

        {/* Phases List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {phases.map(phase => {
            const phaseDone = phase.items.filter(i => completed.includes(i.id)).length;
            return (
              <section key={phase.phase} className="cas-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <span className="cas-kpi-label" style={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {phase.phase}
                    </span>
                    <strong style={{ fontSize: 15, color: 'var(--cas-ink)' }}>{phase.title}</strong>
                  </div>
                  <span className="cas-status-pill cas-tabular">
                    <span className={`cas-dot ${phaseDone === phase.items.length ? 'cas-dot-emerald' : 'cas-dot-blue'}`} />
                    <span>{phaseDone}/{phase.items.length} done</span>
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {phase.items.map(item => {
                    const isDone = completed.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--cas-border)',
                          background: isDone ? '#f0fdf4' : 'var(--cas-subtle)',
                          flexWrap: 'wrap'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          style={{
                            appearance: 'none',
                            border: 0,
                            background: 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            textAlign: 'left',
                            cursor: 'pointer',
                            flex: 1,
                            minWidth: 220,
                            padding: 0
                          }}
                        >
                          {isDone ? (
                            <CheckCircle2 size={18} strokeWidth={2} color="#10b981" style={{ flexShrink: 0 }} />
                          ) : (
                            <Circle size={18} strokeWidth={1.75} color="#6b7d8f" style={{ flexShrink: 0 }} />
                          )}
                          <div>
                            <strong style={{ display: 'block', fontSize: 13.5, color: 'var(--cas-ink)', textDecoration: isDone ? 'line-through' : 'none' }}>
                              {item.title}
                            </strong>
                            <span style={{ fontSize: 12, color: 'var(--cas-muted)' }}>{item.desc}</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className="cas-btn cas-btn-sm"
                          onClick={() => navigate?.(item.actionPage)}
                        >
                          <span>{item.actionLabel}</span>
                          <ArrowRight size={13} strokeWidth={1.5} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default LearningRoadmap;
