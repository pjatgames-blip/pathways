import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  ArrowLeft,
  Calendar,
  FileEdit,
  BarChart3,
  Globe,
  Layers,
  Search,
  Trash2,
  ExternalLink,
  Upload,
  Check,
  Download,
  Clock
} from 'lucide-react';
import './course-admin-studio.css';

const STATUS_DOT = {
  Public: 'cas-dot-emerald',
  Scheduled: 'cas-dot-amber',
  Draft: 'cas-dot-zinc',
  Unlisted: 'cas-dot-blue'
};

const CONFIGS = {
  placements: {
    stateKey: 'placements',
    studioTitle: 'Placements Studio',
    singular: 'Drive',
    plural: 'Placement Drives',
    idPrefix: 'dr-',
    seoKey: 'podar-placements-studio-seo',
    seoTitle: 'Podar Pathways — Campus Placement Drives',
    seoDesc: 'Verified campus placement drives, packages, and recruitment schedules at Seth G.B. Podar College.',
    seoUrl: 'https://podarpathways.com/placements',
    primaryLabel: 'Company Name *',
    primaryPlaceholder: 'e.g. TCS Digital',
    secondaryLabel: 'Job Role *',
    secondaryPlaceholder: 'e.g. Software Engineer',
    metricLabel: 'Package / CTC',
    metricPlaceholder: 'e.g. 7.0 LPA',
    dateLabel: 'Drive Date',
    datePlaceholder: 'e.g. 2026-04-15 or TBA',
    locationLabel: 'Location / Mode',
    locationPlaceholder: 'e.g. On-Campus',
    extraLabel: 'Eligibility',
    extraPlaceholder: 'e.g. BCA / BSc IT · 60%+',
    descLabel: 'Drive Details & Selection Process'
  },
  internships: {
    stateKey: 'internships',
    studioTitle: 'Internships Studio',
    singular: 'Internship',
    plural: 'Internships',
    idPrefix: 'int-',
    seoKey: 'podar-internships-studio-seo',
    seoTitle: 'Podar Pathways — Verified Student Internships',
    seoDesc: 'Explore verified corporate and remote internships for Podar College students.',
    seoUrl: 'https://podarpathways.com/internships',
    primaryLabel: 'Company Name *',
    primaryPlaceholder: 'e.g. Razorpay',
    secondaryLabel: 'Internship Role *',
    secondaryPlaceholder: 'e.g. Frontend Intern',
    metricLabel: 'Stipend',
    metricPlaceholder: 'e.g. ₹20,000 / month',
    dateLabel: 'Duration',
    datePlaceholder: 'e.g. 3 Months',
    locationLabel: 'Location',
    locationPlaceholder: 'e.g. Remote / Mumbai',
    extraLabel: 'Required Skills (comma-separated)',
    extraPlaceholder: 'e.g. React, JavaScript, SQL',
    descLabel: 'About Internship'
  },
  opportunities: {
    stateKey: 'opportunities',
    studioTitle: 'Opportunities Studio',
    singular: 'Opportunity',
    plural: 'Opportunities',
    idPrefix: 'opp-',
    seoKey: 'podar-opportunities-studio-seo',
    seoTitle: 'Podar Pathways — Hackathons & Student Opportunities',
    seoDesc: 'Hackathons, competitions, fellowships, and campus challenges at Seth G.B. Podar College.',
    seoUrl: 'https://podarpathways.com/opportunities',
    primaryLabel: 'Organizer *',
    primaryPlaceholder: 'e.g. Smart India Hackathon',
    secondaryLabel: 'Opportunity Title *',
    secondaryPlaceholder: 'e.g. National Innovation Challenge',
    metricLabel: 'Prize / Reward',
    metricPlaceholder: 'e.g. ₹1,00,000 + Certificate',
    dateLabel: 'Deadline',
    datePlaceholder: 'e.g. 2026-05-01 or TBA',
    locationLabel: 'Mode',
    locationPlaceholder: 'e.g. Campus (Hybrid)',
    extraLabel: 'Team Size / Category',
    extraPlaceholder: 'e.g. 1–4 Members',
    descLabel: 'Opportunity Summary'
  }
};

function toNormalized(item, kind) {
  if (!item) return null;
  if (kind === 'placements') {
    return {
      ...item,
      _primary: item.company || '',
      _secondary: item.role || '',
      _metric: item.package || '',
      _date: item.date || 'TBA',
      _location: item.location || 'On-Campus',
      _extra: item.eligibility || '',
      _desc: item.about || '',
      _image: item.image || '',
      visibility: item.visibility || 'Public'
    };
  }
  if (kind === 'internships') {
    const skillsStr = Array.isArray(item.skills) ? item.skills.join(', ') : (item.skills || '');
    return {
      ...item,
      _primary: item.company || '',
      _secondary: item.role || '',
      _metric: item.stipend || '',
      _date: item.duration || '3 Months',
      _location: item.location || 'Remote',
      _extra: skillsStr,
      _desc: item.about || '',
      _image: item.image || '',
      visibility: item.visibility || 'Public'
    };
  }
  return {
    ...item,
    _primary: item.organizer || '',
    _secondary: item.title || '',
    _metric: item.prize || '',
    _date: item.deadline || 'TBA',
    _location: item.mode || 'Campus (Hybrid)',
    _extra: item.team || item.category || '',
    _desc: item.summary || '',
    _image: item.image || '',
    visibility: item.visibility || 'Public'
  };
}

function createEmpty(kind) {
  return {
    id: '',
    _primary: '',
    _secondary: '',
    _metric: '',
    _date: kind === 'internships' ? '3 Months' : '',
    _location: kind === 'placements' ? 'On-Campus' : kind === 'internships' ? 'Remote' : 'Campus (Hybrid)',
    _extra: '',
    _desc: '',
    _image: '',
    category: 'hackathon',
    status: 'Registration Active',
    visibility: 'Public',
    scheduledAt: ''
  };
}

function toDomainRecord(form, kind, existing = null) {
  const base = existing ? { ...existing } : {};
  const id = form.id || `${CONFIGS[kind].idPrefix}${Date.now()}`;
  const common = {
    id,
    image: (form._image || '').trim(),
    visibility: form.visibility || 'Public',
    scheduledAt: form.visibility === 'Scheduled' ? (form.scheduledAt || null) : null,
    createdAt: base.createdAt || new Date().toISOString()
  };

  if (kind === 'placements') {
    return {
      ...base,
      ...common,
      company: form._primary.trim(),
      role: form._secondary.trim(),
      package: form._metric.trim() || 'As per norms',
      date: form._date.trim() || 'TBA',
      location: form._location.trim() || 'On-Campus',
      eligibility: form._extra.trim() || 'All eligible students',
      status: form.status || base.status || 'Registration Active',
      about: form._desc.trim()
    };
  }

  if (kind === 'internships') {
    const parsedSkills = form._extra
      ? form._extra.split(',').map(s => s.trim()).filter(Boolean)
      : ['Software Development'];
    return {
      ...base,
      ...common,
      company: form._primary.trim(),
      role: form._secondary.trim(),
      stipend: form._metric.trim() || '₹20,000 / month',
      duration: form._date.trim() || '3 Months',
      location: form._location.trim() || 'Remote',
      skills: parsedSkills,
      about: form._desc.trim() || 'Corporate internship opportunity.'
    };
  }

  return {
    ...base,
    ...common,
    organizer: form._primary.trim(),
    title: form._secondary.trim(),
    category: form.category || base.category || 'hackathon',
    prize: form._metric.trim() || 'Merit Certificate & Awards',
    deadline: form._date.trim() || 'TBA',
    mode: form._location.trim() || 'Campus (Hybrid)',
    team: form._extra.trim() || '1–4 Members',
    summary: form._desc.trim() || 'Competitive student opportunity.'
  };
}

export function CareerAdminStudio({ kind, state, setState, notify }) {
  const cfg = CONFIGS[kind];
  const rawItems = state?.[cfg.stateKey] || [];
  const items = useMemo(() => rawItems.map(i => toNormalized(i, kind)), [rawItems, kind]);

  const [activeModule, setActiveModule] = useState(null); // null | library | drafts | editor | scheduled | analytics | seo
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState('All');
  const [editorItem, setEditorItem] = useState(() => createEmpty(kind));
  const [inlineDates, setInlineDates] = useState({});
  const coverRef = useRef(null);

  const [seo, setSeo] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cfg.seoKey) || 'null');
      if (saved) return saved;
    } catch {}
    return {
      siteTitle: cfg.seoTitle,
      metaDescription: cfg.seoDesc,
      canonicalUrl: cfg.seoUrl,
      schemaEnabled: true
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(cfg.seoKey, JSON.stringify(seo));
    } catch {}
  }, [cfg.seoKey, seo]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && activeModule) setActiveModule(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModule]);

  const kpis = useMemo(() => {
    const total = items.length;
    const published = items.filter(i => i.visibility === 'Public').length;
    const drafts = items.filter(i => i.visibility === 'Draft').length;
    const scheduled = items.filter(i => i.visibility === 'Scheduled').length;
    return { total, published, drafts, scheduled };
  }, [items]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(i => {
      const matchVis = visFilter === 'All' || i.visibility === visFilter;
      const matchSearch = !q
        || i._primary.toLowerCase().includes(q)
        || i._secondary.toLowerCase().includes(q)
        || i._location.toLowerCase().includes(q)
        || i._metric.toLowerCase().includes(q);
      return matchVis && matchSearch;
    });
  }, [items, search, visFilter]);

  const draftItems = useMemo(() => items.filter(i => i.visibility === 'Draft'), [items]);
  const scheduledItems = useMemo(() => items.filter(i => i.visibility === 'Scheduled'), [items]);
  const publicItems = useMemo(() => items.filter(i => i.visibility === 'Public'), [items]);

  const openEditor = (item = null) => {
    setEditorItem(item ? toNormalized(item, kind) : createEmpty(kind));
    setActiveModule('editor');
  };

  const saveItem = (form, overrideVis = null, overrideScheduled = null) => {
    const visibility = overrideVis || form.visibility || 'Public';
    if (!form._primary.trim() || !form._secondary.trim()) {
      notify?.(`Please enter both ${cfg.primaryLabel.replace(' *', '')} and ${cfg.secondaryLabel.replace(' *', '')}.`);
      return;
    }
    if (visibility === 'Scheduled' && !(overrideScheduled || form.scheduledAt)) {
      notify?.('Please choose a scheduled release date and time.');
      return;
    }

    const existing = form.id ? rawItems.find(x => x.id === form.id) : null;
    const nextRecord = toDomainRecord(
      { ...form, visibility, scheduledAt: overrideScheduled ?? form.scheduledAt },
      kind,
      existing
    );

    setState(prev => {
      const list = prev?.[cfg.stateKey] || [];
      const updatedList = existing
        ? list.map(x => (x.id === existing.id ? nextRecord : x))
        : [nextRecord, ...list];
      return { ...prev, [cfg.stateKey]: updatedList };
    });

    notify?.(`${cfg.singular} "${nextRecord.role || nextRecord.title || nextRecord.company}" ${existing ? 'updated' : 'saved'} (${visibility}).`);
    setActiveModule('library');
  };

  const handleDelete = (item) => {
    if (!window.confirm(`Delete "${item._secondary}" (${item._primary})?`)) return;
    setState(prev => ({
      ...prev,
      [cfg.stateKey]: (prev?.[cfg.stateKey] || []).filter(x => x.id !== item.id)
    }));
    notify?.(`${cfg.singular} deleted.`);
  };

  const handleCoverFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setEditorItem(prev => ({ ...prev, _image: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const getReadiness = (item) => {
    const checks = [
      { label: 'Cover', ok: !!item._image },
      { label: 'Details', ok: !!(item._desc && item._desc.trim().length > 10) },
      { label: cfg.metricLabel, ok: !!item._metric },
      { label: cfg.dateLabel, ok: !!item._date && item._date !== 'TBA' }
    ];
    const done = checks.filter(c => c.ok).length;
    return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(c => !c.ok).map(c => c.label) };
  };

  const handleExportCsv = () => {
    const headers = [cfg.primaryLabel.replace(' *', ''), cfg.secondaryLabel.replace(' *', ''), cfg.metricLabel, cfg.dateLabel, cfg.locationLabel, 'Visibility'];
    const rows = items.map(i => [
      `"${i._primary.replace(/"/g, '""')}"`,
      `"${i._secondary.replace(/"/g, '""')}"`,
      `"${i._metric.replace(/"/g, '""')}"`,
      `"${i._date.replace(/"/g, '""')}"`,
      `"${i._location.replace(/"/g, '""')}"`,
      `"${i.visibility}"`
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kind}-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // VIEW 1: HOME TILES HUB
  // =========================================================================
  if (!activeModule) {
    const modules = [
      { id: 'library', title: `All ${cfg.plural}`, desc: `Manage published, unlisted, and archived ${cfg.plural.toLowerCase()} in one table.`, count: items.length, icon: Layers },
      { id: 'drafts', title: 'Drafts', desc: 'Review unpublished drafts with readiness checks and quick publishing.', count: kpis.drafts, icon: FileEdit },
      { id: 'editor', title: `Create / Edit ${cfg.singular}`, desc: 'Split-pane studio with live 16:9 student card preview & cover upload.', count: 'Studio', icon: Plus },
      { id: 'scheduled', title: 'Scheduled Releases', desc: 'Manage queued releases, reschedule dates, or publish immediately.', count: kpis.scheduled, icon: Calendar },
      { id: 'analytics', title: 'Summary & Export', desc: 'Review category distribution, active listings, and export CSV reports.', count: items.length, icon: BarChart3 },
      { id: 'seo', title: 'Google Search & Explore Preview', desc: 'Customize SEO metadata and preview the public student Explore directory.', count: publicItems.length, icon: Globe }
    ];

    return (
      <div className="cas-root">
        <div className="cas-hub">
          <header className="cas-hub-header">
            <div className="cas-hub-title-wrap" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
              <span className="pp-eyebrow">CAREERS &amp; DRIVES</span>
              <h1 className="cas-hub-title">{cfg.studioTitle}</h1>
              <p className="pp-subtitle">Manage listings, schedules, and student explore visibility.</p>
            </div>
            <button type="button" className="cas-btn cas-btn-primary" onClick={() => openEditor(null)}>
              <Plus size={15} strokeWidth={1.5} />
              <span>New {cfg.singular}</span>
            </button>
          </header>

          {/* 4 Clickable KPI Summary Tiles */}
          <section className="cas-kpi-grid" aria-label={`${cfg.plural} KPIs`}>
            <button type="button" className="cas-kpi-tile" onClick={() => { setVisFilter('All'); setActiveModule('library'); }}>
              <span className="cas-kpi-label">Total {cfg.plural}</span>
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

            <button type="button" className="cas-kpi-tile" onClick={() => setActiveModule('scheduled')}>
              <span className="cas-kpi-label">Scheduled</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.scheduled}</span>
                <span className="cas-kpi-delta">Queued</span>
              </div>
            </button>

            <button type="button" className="cas-kpi-tile" onClick={() => setActiveModule('drafts')}>
              <span className="cas-kpi-label">Drafts</span>
              <div className="cas-kpi-value-row">
                <span className="cas-kpi-value">{kpis.drafts}</span>
                <span className="cas-kpi-delta" style={{ color: 'var(--cas-muted)' }}>Queue</span>
              </div>
            </button>
          </section>

          {/* 6 Interactive Module Tiles (3x2 Grid) */}
          <section className="cas-module-grid" aria-label={`${cfg.studioTitle} Modules`}>
            {modules.map(m => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  className="cas-module-tile"
                  onClick={() => (m.id === 'editor' ? openEditor(null) : setActiveModule(m.id))}
                >
                  <div className="cas-module-tile-top">
                    <Icon size={18} strokeWidth={1.5} />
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
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: FULL-SCREEN MODULE WORKSPACE
  // =========================================================================
  const moduleTitles = {
    library: [`All ${cfg.plural}`, filteredLibrary.length],
    drafts: ['Drafts', draftItems.length],
    editor: [editorItem.id ? `Edit ${cfg.singular}` : `Create ${cfg.singular}`, editorItem.visibility],
    scheduled: ['Scheduled Releases', scheduledItems.length],
    analytics: ['Summary & Export', items.length],
    seo: ['Google Search & Explore Preview', publicItems.length]
  };
  const [wsTitle, wsCount] = moduleTitles[activeModule] || [cfg.studioTitle, 0];

  return (
    <div className="cas-root">
      <div className="cas-workspace">
        <header className="cas-topbar">
          <div className="cas-topbar-left">
            <button type="button" className="cas-btn cas-btn-sm" onClick={() => setActiveModule(null)}>
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>Back</span>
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
                <span>New {cfg.singular}</span>
              </button>
            )}
          </div>
        </header>

        <main className="cas-workspace-body">
          {/* MODULE 1: LIBRARY */}
          {activeModule === 'library' && (
            <>
              <div className="cas-filter-bar">
                <div className="cas-search-wrap">
                  <Search size={14} strokeWidth={1.5} />
                  <input
                    className="cas-input"
                    placeholder={`Search ${cfg.plural.toLowerCase()}...`}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <div className="cas-filter-pills">
                  {['All', 'Public', 'Unlisted', 'Draft', 'Scheduled'].map(v => (
                    <button
                      key={v}
                      type="button"
                      className={`cas-pill ${visFilter === v ? 'active' : ''}`}
                      onClick={() => setVisFilter(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cas-table-card">
                <table className="cas-table cas-tabular">
                  <thead>
                    <tr>
                      <th>{cfg.singular}</th>
                      <th>Visibility</th>
                      <th>{cfg.metricLabel}</th>
                      <th>{cfg.dateLabel}</th>
                      <th>{cfg.locationLabel}</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLibrary.length > 0 ? filteredLibrary.map(item => (
                      <tr key={item.id}>
                        <td>
                          <div className="cas-course-cell">
                            {item._image ? (
                              <img className="cas-thumb" src={item._image} alt="" />
                            ) : (
                              <div className="cas-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--cas-muted)' }}>
                                {(item._primary || 'P').slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <span className="cas-course-title">{item._secondary}</span>
                              <span className="cas-course-sub">{item._primary}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="cas-status-pill">
                            <span className={`cas-dot ${STATUS_DOT[item.visibility] || 'cas-dot-zinc'}`} />
                            {item.visibility}
                          </span>
                        </td>
                        <td>{item._metric || '—'}</td>
                        <td>{item._date || 'TBA'}</td>
                        <td>{item._location || '—'}</td>
                        <td>
                          <div className="cas-row-actions">
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => openEditor(item)}>Edit</button>
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => setActiveModule('seo')} title="View on Explore"><ExternalLink size={13} strokeWidth={1.5} /></button>
                            <button type="button" className="cas-btn cas-btn-sm cas-btn-danger" onClick={() => handleDelete(item)} title="Delete"><Trash2 size={13} strokeWidth={1.5} /></button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--cas-muted)' }}>No {cfg.plural.toLowerCase()} match the current filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* MODULE 2: DRAFTS */}
          {activeModule === 'drafts' && (
            <div className="cas-table-card">
              <table className="cas-table cas-tabular">
                <thead>
                  <tr>
                    <th>Draft {cfg.singular}</th>
                    <th>Readiness</th>
                    <th>Missing Items</th>
                    <th>Schedule Release</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {draftItems.length > 0 ? draftItems.map(item => {
                    const ready = getReadiness(item);
                    const dt = inlineDates[item.id] || '';
                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="cas-course-title">{item._secondary}</span>
                          <span className="cas-course-sub">{item._primary}</span>
                        </td>
                        <td>
                          <div className="cas-retention-wrap">
                            <div className="cas-retention-bar"><span style={{ width: `${ready.pct}%` }} /></div>
                            <span>{ready.pct}%</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--cas-muted)', fontSize: 12 }}>
                          {ready.missing.length ? ready.missing.join(', ') : 'Ready to publish'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="datetime-local"
                              className="cas-input"
                              style={{ width: 190, padding: '5px 8px', fontSize: 12 }}
                              value={dt}
                              onChange={e => setInlineDates(prev => ({ ...prev, [item.id]: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="cas-btn cas-btn-sm"
                              onClick={() => saveItem(item, 'Scheduled', dt)}
                            >
                              Schedule
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="cas-row-actions">
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => openEditor(item)}>Resume</button>
                            <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => saveItem(item, 'Public')}>
                              <Check size={13} strokeWidth={1.5} />
                              <span>Publish</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--cas-muted)' }}>No pending drafts.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MODULE 3: CREATE / EDIT SPLIT-PANE STUDIO */}
          {activeModule === 'editor' && (
            <div className="cas-wizard-grid">
              <div className="cas-card">
                <div className="cas-field-row">
                  <div className="cas-field">
                    <label>{cfg.primaryLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.primaryPlaceholder}
                      value={editorItem._primary}
                      onChange={e => setEditorItem(p => ({ ...p, _primary: e.target.value }))}
                    />
                  </div>
                  <div className="cas-field">
                    <label>{cfg.secondaryLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.secondaryPlaceholder}
                      value={editorItem._secondary}
                      onChange={e => setEditorItem(p => ({ ...p, _secondary: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="cas-field-row">
                  <div className="cas-field">
                    <label>{cfg.metricLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.metricPlaceholder}
                      value={editorItem._metric}
                      onChange={e => setEditorItem(p => ({ ...p, _metric: e.target.value }))}
                    />
                  </div>
                  <div className="cas-field">
                    <label>{cfg.dateLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.datePlaceholder}
                      value={editorItem._date}
                      onChange={e => setEditorItem(p => ({ ...p, _date: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="cas-field-row">
                  <div className="cas-field">
                    <label>{cfg.locationLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.locationPlaceholder}
                      value={editorItem._location}
                      onChange={e => setEditorItem(p => ({ ...p, _location: e.target.value }))}
                    />
                  </div>
                  <div className="cas-field">
                    <label>{cfg.extraLabel}</label>
                    <input
                      className="cas-input"
                      placeholder={cfg.extraPlaceholder}
                      value={editorItem._extra}
                      onChange={e => setEditorItem(p => ({ ...p, _extra: e.target.value }))}
                    />
                  </div>
                </div>

                {kind === 'placements' && (
                  <div className="cas-field">
                    <label>Drive Registration Status</label>
                    <select className="cas-select" value={editorItem.status || 'Registration Active'} onChange={e => setEditorItem(p => ({ ...p, status: e.target.value }))}>
                      <option value="Registration Active">Registration Active</option>
                      <option value="Upcoming">Upcoming</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                )}

                {kind === 'opportunities' && (
                  <div className="cas-field">
                    <label>Category</label>
                    <select className="cas-select" value={editorItem.category || 'hackathon'} onChange={e => setEditorItem(p => ({ ...p, category: e.target.value }))}>
                      <option value="hackathon">Hackathon</option>
                      <option value="competition">Competition</option>
                      <option value="fellowship">Fellowship</option>
                      <option value="workshop">Workshop</option>
                    </select>
                  </div>
                )}

                <div className="cas-field">
                  <label>{cfg.descLabel}</label>
                  <textarea
                    className="cas-textarea"
                    rows={3}
                    placeholder="Enter key details, eligibility, and instructions for students..."
                    value={editorItem._desc}
                    onChange={e => setEditorItem(p => ({ ...p, _desc: e.target.value }))}
                  />
                </div>

                <div className="cas-field">
                  <label>Schedule Release Date &amp; Time (optional)</label>
                  <input
                    type="datetime-local"
                    className="cas-input"
                    value={editorItem.scheduledAt || ''}
                    onChange={e => setEditorItem(p => ({ ...p, scheduledAt: e.target.value }))}
                  />
                </div>

                <div className="cas-publish-bar">
                  <button type="button" className="cas-btn" onClick={() => saveItem(editorItem, 'Draft')}>
                    Save as Draft
                  </button>
                  <button type="button" className="cas-btn" onClick={() => saveItem(editorItem, 'Unlisted')}>
                    Save as Unlisted
                  </button>
                  <button type="button" className="cas-btn" onClick={() => saveItem(editorItem, 'Scheduled')}>
                    <Clock size={14} strokeWidth={1.5} />
                    <span>Schedule Release</span>
                  </button>
                  <button type="button" className="cas-btn cas-btn-primary" style={{ marginLeft: 'auto' }} onClick={() => saveItem(editorItem, 'Public')}>
                    Publish Public Now
                  </button>
                </div>
              </div>

              {/* Sticky Right: 16:9 Live Student Card Preview */}
              <aside className="cas-card cas-preview-sticky">
                <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 10 }}>Live 16:9 Student Card Preview</span>
                <input type="file" ref={coverRef} accept="image/*" style={{ display: 'none' }} onChange={handleCoverFile} />
                <div className="cas-preview-cover" onClick={() => coverRef.current?.click()}>
                  {editorItem._image ? (
                    <img src={editorItem._image} alt="Cover preview" />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--cas-muted)', fontSize: 12 }}>
                      <Upload size={18} strokeWidth={1.5} />
                      <span>Click to upload 16:9 cover image</span>
                    </div>
                  )}
                  <div className="cas-preview-overlay">
                    <Upload size={18} strokeWidth={1.5} />
                    <span>{editorItem._image ? 'Change Cover' : 'Upload Cover'}</span>
                  </div>
                </div>
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 4 }}>
                  {editorItem._secondary || `Untitled ${cfg.singular}`}
                </strong>
                <span style={{ fontSize: 12.5, color: 'var(--cas-muted)', display: 'block', marginBottom: 10 }}>
                  {editorItem._primary || 'Organization'} · {editorItem._metric || 'Details'} · {editorItem._location}
                </span>
                <p style={{ fontSize: 12.5, color: 'var(--cas-ink)', margin: 0, lineHeight: 1.5 }}>
                  {editorItem._desc || 'Your student-facing description preview appears here.'}
                </p>
              </aside>
            </div>
          )}

          {/* MODULE 4: SCHEDULED */}
          {activeModule === 'scheduled' && (
            <div className="cas-table-card">
              <table className="cas-table cas-tabular">
                <thead>
                  <tr>
                    <th>{cfg.singular}</th>
                    <th>Scheduled Release</th>
                    <th>Reschedule</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduledItems.length > 0 ? scheduledItems.map(item => {
                    const dt = inlineDates[item.id] ?? item.scheduledAt ?? '';
                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="cas-course-title">{item._secondary}</span>
                          <span className="cas-course-sub">{item._primary}</span>
                        </td>
                        <td>{item.scheduledAt || 'Not set'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              type="datetime-local"
                              className="cas-input"
                              style={{ width: 195, padding: '5px 8px', fontSize: 12 }}
                              value={dt}
                              onChange={e => setInlineDates(prev => ({ ...prev, [item.id]: e.target.value }))}
                            />
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => saveItem(item, 'Scheduled', dt)}>Update</button>
                          </div>
                        </td>
                        <td>
                          <div className="cas-row-actions">
                            <button type="button" className="cas-btn cas-btn-sm cas-btn-primary" onClick={() => saveItem(item, 'Public')}>Publish Now</button>
                            <button type="button" className="cas-btn cas-btn-sm" onClick={() => saveItem(item, 'Draft')}>Move to Draft</button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--cas-muted)' }}>No scheduled {cfg.plural.toLowerCase()} in queue.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MODULE 5: SUMMARY & EXPORT */}
          {activeModule === 'analytics' && (
            <div className="cas-table-card">
              <table className="cas-table cas-tabular">
                <thead>
                  <tr>
                    <th>{cfg.singular}</th>
                    <th>{cfg.primaryLabel.replace(' *', '')}</th>
                    <th>{cfg.metricLabel}</th>
                    <th>{cfg.locationLabel}</th>
                    <th>Visibility</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length > 0 ? items.map(item => (
                    <tr key={item.id}>
                      <td><strong>{item._secondary}</strong></td>
                      <td>{item._primary}</td>
                      <td>{item._metric || '—'}</td>
                      <td>{item._location}</td>
                      <td>
                        <span className="cas-status-pill">
                          <span className={`cas-dot ${STATUS_DOT[item.visibility] || 'cas-dot-zinc'}`} />
                          {item.visibility}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--cas-muted)' }}>No {cfg.plural.toLowerCase()} recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* MODULE 6: GOOGLE SEARCH & EXPLORE PREVIEW */}
          {activeModule === 'seo' && (
            <div className="cas-wizard-grid">
              <div className="cas-card">
                <strong style={{ fontSize: 14, display: 'block', marginBottom: 14 }}>SEO &amp; Schema Metadata</strong>
                <div className="cas-field">
                  <label>Site Title</label>
                  <input className="cas-input" value={seo.siteTitle} onChange={e => setSeo(s => ({ ...s, siteTitle: e.target.value }))} />
                </div>
                <div className="cas-field">
                  <label>Meta Description</label>
                  <textarea className="cas-textarea" rows={3} value={seo.metaDescription} onChange={e => setSeo(s => ({ ...s, metaDescription: e.target.value }))} />
                </div>
                <div className="cas-field">
                  <label>Canonical URL</label>
                  <input className="cas-input" value={seo.canonicalUrl} onChange={e => setSeo(s => ({ ...s, canonicalUrl: e.target.value }))} />
                </div>
              </div>

              <div>
                <div className="cas-serp-card" style={{ marginBottom: 16 }}>
                  <span className="cas-kpi-label" style={{ display: 'block', marginBottom: 10 }}>Google Search Preview</span>
                  <div style={{ fontSize: 12, color: 'var(--cas-muted)', marginBottom: 4 }}>{seo.canonicalUrl}</div>
                  <div style={{ fontSize: 18, color: '#1A0DAB', fontWeight: 500, marginBottom: 4 }}>{seo.siteTitle}</div>
                  <div style={{ fontSize: 13, color: '#4D5156', lineHeight: 1.5 }}>{seo.metaDescription}</div>
                </div>

                <div className="cas-card">
                  <strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>Official Public Explore Directory ({publicItems.length})</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
                    {publicItems.map(item => (
                      <div key={item.id} style={{ border: '1px solid var(--cas-border)', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                        {item._image && <img src={item._image} alt="" style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block' }} />}
                        <div style={{ padding: 10 }}>
                          <strong style={{ fontSize: 13, display: 'block', marginBottom: 2 }}>{item._secondary}</strong>
                          <span style={{ fontSize: 11.5, color: 'var(--cas-muted)' }}>{item._primary} · {item._metric}</span>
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
