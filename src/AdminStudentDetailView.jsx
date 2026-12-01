import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Phone,
  BookOpen,
  Award,
  ExternalLink,
  MapPin,
  Briefcase
} from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { DEFAULT_STUDENT_AVATAR } from './defaultAvatar.js';
import './course-admin-studio.css';

export function AdminStudentDetailView({ studentId, student: initialStudent, state, navigate }) {
  const [student, setStudent] = useState(initialStudent || null);
  const [courseClicks, setCourseClicks] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setStudent(initialStudent || (state?.students || []).find(s => String(s.id) === String(studentId)) || null);
  }, [studentId, initialStudent, state?.students]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch(`/api/students/${encodeURIComponent(studentId)}`, { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/programs/all-clicks', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/certificates', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]).then(([studData, clicksData, certsData]) => {
      if (cancelled) return;
      if (studData && studData.id) {
        setStudent(prev => ({ ...(prev || {}), ...studData }));
      }
      const allClicks = Array.isArray(clicksData?.clicks) ? clicksData.clicks : [];
      setCourseClicks(allClicks.filter(ck => String(ck.studentId) === String(studentId)));

      const allCerts = Array.isArray(certsData) ? certsData : [];
      setCertificates(allCerts.filter(c => String(c.studentId) === String(studentId)));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [studentId]);

  const techSkills = useMemo(() => {
    if (!student?.skills) return [];
    return Array.isArray(student.skills)
      ? student.skills
      : String(student.skills).split(',').map(s => s.trim()).filter(Boolean);
  }, [student?.skills]);

  const softSkills = useMemo(() => {
    if (!student?.softSkills) return [];
    return Array.isArray(student.softSkills)
      ? student.softSkills
      : String(student.softSkills).split(',').map(s => s.trim()).filter(Boolean);
  }, [student?.softSkills]);

  const enrolledCourses = useMemo(() => {
    const courses = state?.courses || [];
    return courseClicks.map(ck => {
      const matched = courses.find(c => String(c.id) === String(ck.programId));
      return {
        id: ck.id || ck.programId,
        title: ck.programTitle || matched?.title || ck.programId,
        issuer: matched?.issuer || 'Podar Pathways',
        department: matched?.targetCourse || 'All',
        clickedAt: ck.clickedAt || '—'
      };
    });
  }, [courseClicks, state?.courses]);

  const verifiedCertCount = useMemo(
    () => certificates.filter(c => c.status === 'verified').length,
    [certificates]
  );

  if (!student && !loading) {
    return (
      <div className="cas-root">
        <div className="cas-hub">
          <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate('students')}>
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Back to Students</span>
          </button>
          <div className="cas-card" style={{ marginTop: 16, textAlign: 'center', padding: 40 }}>
            <strong style={{ fontSize: 15 }}>Student record not found.</strong>
          </div>
        </div>
      </div>
    );
  }

  const s = student || {};
  const isActivated = Number(s.isRegistered) === 1;

  return (
    <div className="cas-root">
      <div className="cas-hub" style={{ paddingTop: 4 }}>
        {/* Top Bar */}
        <header className="cas-hub-header" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate('students')}>
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>Back to Students</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <ProfileAvatar
                src={s.avatar || DEFAULT_STUDENT_AVATAR}
                name={s.name || 'Student'}
                className="avatar-img"
                style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--cas-border)', flexShrink: 0 }}
              />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h1 className="cas-hub-title" style={{ fontSize: 20 }}>{s.name || 'Loading…'}</h1>
                  <span className="cas-status-pill">
                    <span className={`cas-dot ${isActivated ? 'cas-dot-emerald' : 'cas-dot-amber'}`} />
                    <span>{isActivated ? 'Activated' : 'Pending Signup'}</span>
                  </span>
                </div>
                <span style={{ fontSize: 12.5, color: 'var(--cas-muted)' }}>
                  {s.course || 'Course N/A'} · {s.semester || 'Semester N/A'}
                  {s.rollNo ? ` · Roll No: ${s.rollNo}` : ''}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* 4 Minimal KPI Tiles */}
        <section className="admin-kpi-grid" aria-label="Student Summary Metrics">
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">P-CARE Score</span>
            <strong className="admin-kpi-val">{Number(s.score || 0)}/100</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Profile Completion</span>
            <strong className="admin-kpi-val">{Number(s.completion || 0)}%</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Enrolled / Visited Courses</span>
            <strong className="admin-kpi-val">{enrolledCourses.length}</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Certificates (Verified)</span>
            <strong className="admin-kpi-val">{verifiedCertCount}/{certificates.length || Number(s.certificates || 0)}</strong>
          </div>
        </section>

        {/* Student Details + Academic & Career Info */}
        <div className="cas-wizard-grid admin-detail-split" style={{ marginBottom: 18 }}>
          <section className="cas-card">
            <strong style={{ fontSize: 14, display: 'block', marginBottom: 14, color: 'var(--cas-ink)' }}>
              Student Academic &amp; Personal Details
            </strong>
            <div className="admin-detail-fields">
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Full Name</span>
                <strong>{s.name || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Father's Name</span>
                <strong>{s.fathersName || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Class / Course</span>
                <strong>{s.course || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Semester</span>
                <strong>{s.semester || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Roll Number</span>
                <strong className="cas-tabular">{s.rollNo || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Graduation Year</span>
                <strong className="cas-tabular">{s.graduationYear || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Email</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={13} strokeWidth={1.5} color="var(--cas-muted)" />
                  <span>{s.email || '—'}</span>
                </span>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Mobile Number</span>
                <span className="cas-tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Phone size={13} strokeWidth={1.5} color="var(--cas-muted)" />
                  <span>{s.phone || '—'}</span>
                </span>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>City</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={13} strokeWidth={1.5} color="var(--cas-muted)" />
                  <span>{s.city || '—'}</span>
                </span>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Preferred Job Type</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Briefcase size={13} strokeWidth={1.5} color="var(--cas-muted)" />
                  <span>{s.jobType || '—'}</span>
                </span>
              </div>
            </div>

            {s.address && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--cas-border)', fontSize: 13 }}>
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 2 }}>Address</span>
                <span>{s.address}</span>
              </div>
            )}

            {s.bio && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--cas-border)', fontSize: 13 }}>
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 2 }}>Bio</span>
                <p style={{ margin: 0, lineHeight: 1.5, color: 'var(--cas-ink)' }}>{s.bio}</p>
              </div>
            )}
          </section>

          <section className="cas-card">
            <strong style={{ fontSize: 14, display: 'block', marginBottom: 14, color: 'var(--cas-ink)' }}>
              Career Goal, Skills &amp; Links
            </strong>

            <div style={{ marginBottom: 14 }}>
              <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 4 }}>Target Career Goal</span>
              <strong style={{ fontSize: 13.5 }}>{s.goal || 'Not specified'}</strong>
            </div>

            <div style={{ marginBottom: 14 }}>
              <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 6 }}>Technical Skills</span>
              {techSkills.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {techSkills.map(sk => (
                    <span key={sk} className="cas-status-pill">{sk}</span>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: 12.5, color: 'var(--cas-muted)' }}>No technical skills added</span>
              )}
            </div>

            {softSkills.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 6 }}>Soft Skills</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {softSkills.map(sk => (
                    <span key={sk} className="cas-status-pill">{sk}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ paddingTop: 12, borderTop: '1px solid var(--cas-border)' }}>
              <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 8 }}>Links &amp; Resume</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[
                  ['LinkedIn', s.linkedin],
                  ['GitHub', s.github],
                  ['Portfolio', s.portfolio],
                  ['Resume', s.resumeUrl]
                ].filter(([, url]) => !!url).map(([label, url]) => (
                  <a
                    key={label}
                    href={String(url).startsWith('http') ? url : `https://${url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="cas-btn cas-btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    <span>{label}</span>
                    <ExternalLink size={12} strokeWidth={1.5} />
                  </a>
                ))}
                {!s.linkedin && !s.github && !s.portfolio && !s.resumeUrl && (
                  <span style={{ fontSize: 12.5, color: 'var(--cas-muted)' }}>No external links provided</span>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Enrolled / Clicked Courses */}
        <section className="cas-table-card" style={{ marginBottom: 18 }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={15} strokeWidth={1.5} />
              <span>Enrolled / Visited Courses ({enrolledCourses.length})</span>
            </strong>
          </div>
          <table className="cas-table cas-tabular">
            <thead>
              <tr>
                <th>Course Title</th>
                <th>Issuer</th>
                <th>Department</th>
                <th>Last Accessed</th>
              </tr>
            </thead>
            <tbody>
              {enrolledCourses.length > 0 ? enrolledCourses.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.title}</strong></td>
                  <td>{c.issuer}</td>
                  <td>{c.department}</td>
                  <td style={{ color: 'var(--cas-muted)' }}>{c.clickedAt}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--cas-muted)' }}>
                    No course enrollments or visits recorded for this student.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {/* Certificates */}
        <section className="cas-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Award size={15} strokeWidth={1.5} />
              <span>Student Certificates ({certificates.length})</span>
            </strong>
          </div>
          <table className="cas-table cas-tabular">
            <thead>
              <tr>
                <th>Certificate</th>
                <th>Issuer</th>
                <th>Credential ID</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {certificates.length > 0 ? certificates.map(cert => {
                const dot = cert.status === 'verified' ? 'cas-dot-emerald' : cert.status === 'pending' ? 'cas-dot-amber' : 'cas-dot-zinc';
                return (
                  <tr key={cert.id}>
                    <td><strong>{cert.programTitle}</strong></td>
                    <td>{cert.issuer || '—'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{cert.credentialId || '—'}</td>
                    <td>
                      <span className="cas-status-pill">
                        <span className={`cas-dot ${dot}`} />
                        <span style={{ textTransform: 'capitalize' }}>{cert.status || 'pending'}</span>
                      </span>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--cas-muted)' }}>
                    No certificates submitted by this student.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
