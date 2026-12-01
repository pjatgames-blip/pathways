import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Copy,
  Printer,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Target
} from 'lucide-react';
import { ProfileAvatar } from './ProfileAvatar.jsx';
import { DEFAULT_STUDENT_AVATAR } from './defaultAvatar.js';
import './course-admin-studio.css';

function DeterministicQR({ seed }) {
  // Generate a crisp 11x11 deterministic SVG verification matrix from student ID
  const cells = useMemo(() => {
    let hash = 2166136261;
    const str = String(seed || 'podar-passport');
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid = [];
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const isCorner =
          (r < 3 && c < 3) ||
          (r < 3 && c > 7) ||
          (r > 7 && c < 3);
        const bit = isCorner || (((hash >> ((r * 11 + c) % 24)) ^ (r + c)) & 1) === 1;
        if (bit) grid.push([c, r]);
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox="0 0 110 110" width="124" height="124" style={{ display: 'block', background: '#ffffff', padding: 8, borderRadius: 10, border: '1px solid var(--cas-border)' }} aria-label="Digital Passport Verification Matrix">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x * 10 + 1} y={y * 10 + 1} width="8" height="8" rx="1.5" fill="#102a43" />
      ))}
    </svg>
  );
}

export function DigitalCareerPassport({ student, notify, navigate }) {
  const [certificates, setCertificates] = useState([]);
  const [projects, setProjects] = useState([]);

  const s = student || {};
  const passportId = `PODAR-${String(s.id || 'STD').slice(-6).toUpperCase()}-2026`;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/certificates', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/projects', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]).then(([certsData, projData]) => {
      if (cancelled) return;
      if (Array.isArray(certsData)) {
        setCertificates(certsData.filter(c => !s.id || String(c.studentId) === String(s.id)));
      }
      if (Array.isArray(projData?.posts)) {
        setProjects(projData.posts.filter(p => !s.id || String(p.studentId) === String(s.id)));
      }
    });
    return () => { cancelled = true; };
  }, [s.id]);

  const verifiedCerts = useMemo(() => certificates.filter(c => c.status === 'verified'), [certificates]);
  const skills = useMemo(() => {
    if (!s.skills) return [];
    return Array.isArray(s.skills) ? s.skills : String(s.skills).split(',').map(x => x.trim()).filter(Boolean);
  }, [s.skills]);

  const handleCopyId = () => {
    try {
      navigator.clipboard?.writeText(passportId);
      notify?.(`Copied Passport ID: ${passportId}`);
    } catch {
      notify?.(`Passport ID: ${passportId}`);
    }
  };

  return (
    <div className="cas-root">
      <div className="cas-hub" style={{ paddingTop: 4 }}>
        {/* 3-Line Editorial Header */}
        <header className="cas-hub-header" style={{ marginBottom: 18 }}>
          <div>
            <span className="pp-eyebrow">VERIFIED IDENTITY</span>
            <h1 className="cas-hub-title">Digital Career Passport</h1>
            <p className="pp-subtitle">Official institutional career credential card with verified certificates and P-CARE readiness.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="cas-btn" onClick={handleCopyId}>
              <Copy size={14} strokeWidth={1.5} />
              <span>Copy ID</span>
            </button>
            <button type="button" className="cas-btn cas-btn-primary" onClick={() => window.print()}>
              <Printer size={14} strokeWidth={1.5} />
              <span>Print Passport</span>
            </button>
          </div>
        </header>

        {/* 4 Minimal KPI Tiles */}
        <section className="admin-kpi-grid" aria-label="Passport Summary">
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">P-CARE Score</span>
            <strong className="admin-kpi-val">{Number(s.score || 0)}/100</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Verified Certificates</span>
            <strong className="admin-kpi-val" style={{ color: '#059669' }}>{verifiedCerts.length}</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Projects Published</span>
            <strong className="admin-kpi-val">{projects.length || Number(s.projects || 0)}</strong>
          </div>
          <div className="admin-kpi-tile">
            <span className="admin-kpi-label">Verified Skills</span>
            <strong className="admin-kpi-val">{skills.length}</strong>
          </div>
        </section>

        {/* Passport Identity Card + QR Verification Card */}
        <div className="cas-wizard-grid admin-detail-split" style={{ marginBottom: 18 }}>
          <section className="cas-card" style={{ borderLeft: '4px solid var(--cas-accent)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, flexWrap: 'wrap' }}>
              <ProfileAvatar
                src={s.avatar || DEFAULT_STUDENT_AVATAR}
                name={s.name || 'Student'}
                style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--cas-border)', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 18, color: 'var(--cas-ink)' }}>{s.name || 'Student'}</strong>
                  <span className="cas-status-pill">
                    <span className="cas-dot cas-dot-emerald" />
                    <span>Verified Student</span>
                  </span>
                </div>
                <span style={{ display: 'block', fontSize: 12.5, color: 'var(--cas-muted)', marginTop: 2 }}>
                  Seth G.B. Podar College · {s.course || 'BCA'} · {s.semester || 'Semester V'}
                  {s.rollNo ? ` · Roll No: ${s.rollNo}` : ''}
                </span>
              </div>
            </div>

            <div className="admin-detail-fields" style={{ marginBottom: 14 }}>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Target Role</span>
                <strong>{s.goal || 'Software Engineer'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Email</span>
                <strong>{s.email || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Father's Name</span>
                <strong>{s.fathersName || '—'}</strong>
              </div>
              <div>
                <span className="cas-kpi-label" style={{ display: 'block' }}>Graduation Year</span>
                <strong className="cas-tabular">{s.graduationYear || '2026'}</strong>
              </div>
            </div>

            {skills.length > 0 && (
              <div style={{ paddingTop: 12, borderTop: '1px solid var(--cas-border)', marginBottom: 12 }}>
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 6 }}>Technical Skills</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {skills.map(sk => (
                    <span key={sk} className="cas-status-pill">{sk}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ paddingTop: 12, borderTop: '1px solid var(--cas-border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                ['LinkedIn', s.linkedin],
                ['GitHub', s.github],
                ['Portfolio', s.portfolio]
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
              <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate?.('profile')}>
                Edit Profile
              </button>
            </div>
          </section>

          {/* QR & Institutional Verification */}
          <section className="cas-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#059669' }}>
              <ShieldCheck size={16} strokeWidth={1.75} />
              <span>INSTITUTIONAL VERIFICATION</span>
            </div>

            <DeterministicQR seed={passportId} />

            <div>
              <span className="cas-kpi-label" style={{ display: 'block' }}>Passport ID</span>
              <strong className="cas-tabular" style={{ fontSize: 14, fontFamily: 'monospace', color: 'var(--cas-ink)' }}>
                {passportId}
              </strong>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: 'var(--cas-muted)', lineHeight: 1.5 }}>
              Issued by Seth G.B. Podar College · Verified credentials and employability metrics are synced live.
            </p>
          </section>
        </div>

        {/* Verified Certificates Table */}
        <section className="cas-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--cas-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <strong style={{ fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Award size={15} strokeWidth={1.5} />
              <span>Verified Credentials ({verifiedCerts.length})</span>
            </strong>
            <button type="button" className="cas-btn cas-btn-sm" onClick={() => navigate?.('certificates')}>
              <BookOpen size={13} strokeWidth={1.5} />
              <span>All Certificates</span>
            </button>
          </div>
          <table className="cas-table cas-tabular">
            <thead>
              <tr>
                <th>Credential</th>
                <th>Issuer</th>
                <th>Verification Code</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {verifiedCerts.length > 0 ? verifiedCerts.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.programTitle}</strong></td>
                  <td>{c.issuer || 'Academic Partner'}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{c.verificationCode || c.credentialId || '—'}</td>
                  <td>
                    <span className="cas-status-pill">
                      <CheckCircle2 size={12} color="#10b981" />
                      <span>Verified</span>
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--cas-muted)' }}>
                    No verified certificates yet. Complete a course and upload your certificate to display it here.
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

export default DigitalCareerPassport;
