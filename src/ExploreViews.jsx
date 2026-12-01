import React, { useState, useMemo } from 'react';
import './styles.css';
import './enrolled-courses.css';
import { matchesSearchFields } from './searchUtils.js';
import {
  Briefcase,
  GraduationCap,
  Building2,
  Search,
  Trophy,
  Check,
  X,
  Sparkles,
  ArrowRight
} from 'lucide-react';

function ExploreSelectorTiles({ activeTab, onChange, appliedLabel, appliedSub, openLabel, openSub, allLabel, allSub, appliedCount, openCount, allCount, AllIcon }) {
  return (
    <>
      <div className="course-selector-tiles" role="tablist" aria-label={allLabel}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'applied'}
          className={`course-selector-tile ${activeTab === 'applied' ? 'active' : ''}`}
          onClick={() => onChange('applied')}
        >
          <div className="course-tile-icon">
            <Check size={20} />
          </div>
          <div className="course-tile-meta">
            <strong>{appliedLabel}</strong>
            <span>{appliedSub}</span>
          </div>
          <span className="course-tile-count">{appliedCount}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'open'}
          className={`course-selector-tile ${activeTab === 'open' ? 'active' : ''}`}
          onClick={() => onChange('open')}
        >
          <div className="course-tile-icon">
            <Sparkles size={20} />
          </div>
          <div className="course-tile-meta">
            <strong>{openLabel}</strong>
            <span>{openSub}</span>
          </div>
          <span className="course-tile-count">{openCount}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`course-selector-tile ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => onChange('all')}
        >
          <div className="course-tile-icon">
            <AllIcon size={20} />
          </div>
          <div className="course-tile-meta">
            <strong>{allLabel}</strong>
            <span>{allSub}</span>
          </div>
          <span className="course-tile-count">{allCount}</span>
        </button>
      </div>

      <h2 className="course-catalog-heading">
        {activeTab === 'applied' ? appliedLabel : activeTab === 'open' ? openLabel : allLabel}
      </h2>
    </>
  );
}

// ========================================================
// SHARED EXPLORE SUBNAV (Removed as per user request)
// ========================================================
export function ExploreSubNav() {
  return null;
}

// ========================================================
// 1. OPPORTUNITIES (Minimal Student View)
// ========================================================
export const OPPORTUNITY_LIST = [
  {
    id: 'opp-1',
    title: 'Smart India Hackathon (SIH 2026)',
    organizer: 'Ministry of Education & AICTE',
    category: 'hackathon',
    prize: '₹1,00,000 / Team',
    deadline: '18 Nov 2026',
    mode: 'Campus (Hybrid)',
    team: '1–6 Members',
    summary: 'Nationwide hackathon addressing technology challenges from ministries and leading industries.'
  },
  {
    id: 'opp-2',
    title: 'Podar Innovation Sandbox 2026',
    organizer: 'Podar Incubation Cell',
    category: 'competition',
    prize: '₹2,50,000 Seed Grant',
    deadline: '10 Dec 2026',
    mode: 'Podar Auditorium',
    team: '1–4 Members',
    summary: 'Pitch practical student venture ideas to institutional investors and industry founders.'
  },
  {
    id: 'opp-3',
    title: 'Google Solution Challenge 2026',
    organizer: 'Google Developer Clubs',
    category: 'hackathon',
    prize: '$4,000 + Google Mentorship',
    deadline: '25 Jan 2027',
    mode: 'Online (Global)',
    team: '1–4 Members',
    summary: 'Engineer technical software solutions addressing UN Sustainable Development Goals.'
  },
  {
    id: 'opp-4',
    title: 'Open Source Engineering Fellowship',
    organizer: 'Open Tech India',
    category: 'fellowship',
    prize: '₹35,000 / month',
    deadline: '20 Nov 2026',
    mode: 'Remote',
    team: 'Individual',
    summary: '6-month mentored engineering fellowship contributing to high-impact production open source.'
  }
];

export function OpportunitiesView({ student, state, notify, navigate }) {
  const rawList = Array.isArray(state?.opportunities) ? state.opportunities : OPPORTUNITY_LIST;
  const currentList = useMemo(() => rawList.filter(i => !i.visibility || i.visibility === 'Public'), [rawList]);
  const [search, setSearch] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'applied' | 'open' | 'all'
  const [appliedIds, setAppliedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('podar-opps-applied') || '[]');
    } catch {
      return [];
    }
  });
  const [selectedOpp, setSelectedOpp] = useState(null);

  const searched = useMemo(() => {
    return currentList.filter(item => matchesSearchFields(item, search, ['title', 'organizer', 'category', 'prize', 'deadline', 'mode', 'team', 'summary', 'image']));
  }, [currentList, search]);

  const appliedList = useMemo(() => searched.filter(item => appliedIds.includes(item.id)), [searched, appliedIds]);
  const openList = useMemo(() => searched.filter(item => !appliedIds.includes(item.id)), [searched, appliedIds]);
  const filtered = viewTab === 'applied' ? appliedList : viewTab === 'open' ? openList : searched;

  const handleApply = (e) => {
    e.preventDefault();
    if (!selectedOpp) return;
    const next = [...new Set([...appliedIds, selectedOpp.id])];
    setAppliedIds(next);
    localStorage.setItem('podar-opps-applied', JSON.stringify(next));
    notify?.(`Registered for ${selectedOpp.title}!`);
    setSelectedOpp(null);
  };

  return (
    <div className="minimal-course-container">
      <div className="minimal-course-header">
        <div>
          <span className="pp-eyebrow">OPPORTUNITIES</span>
          <h1 className="minimal-page-title">Opportunities</h1>
          <p className="minimal-page-subtitle">Hackathons, competitions and external fellowships.</p>
        </div>
        <div className="minimal-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search opportunities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="clear-search-btn" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <ExploreSelectorTiles
        activeTab={viewTab}
        onChange={setViewTab}
        appliedLabel="Registered Opportunities"
        appliedSub="Opportunities you joined"
        openLabel="Open Opportunities"
        openSub="New hackathons & challenges"
        allLabel="All Opportunities"
        allSub="Explore full opportunities catalog"
        appliedCount={appliedList.length}
        openCount={openList.length}
        allCount={searched.length}
        AllIcon={Trophy}
      />

      <section className="minimal-course-grid">
        {filtered.length > 0 ? filtered.map(item => {
          const isApplied = appliedIds.includes(item.id);
          const banner = item.image || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=80';

          return (
            <article key={item.id} className="minimal-course-card">
              <div className="minimal-course-banner">
                <img src={banner} alt={item.title} loading="lazy" />
                {isApplied && (
                  <span className="course-enrolled-badge">
                    <Check size={11} /> Registered
                  </span>
                )}
              </div>

              <div className="minimal-course-body">
                <div className="minimal-course-header-meta">
                  <h3 className="minimal-course-title">{item.title}</h3>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#6b7d8f', lineHeight: 1.4 }}>
                    {item.organizer} · {item.prize} · {item.mode}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7d8f' }}>
                    Closes {item.deadline} · {item.team}
                  </p>
                </div>

                <div className="minimal-course-actions">
                  {isApplied ? (
                    <button type="button" className="button minimal minimal-btn verified" disabled>
                      <Check size={14} />
                      <span>Applied</span>
                    </button>
                  ) : (
                    <button type="button" className="button primary minimal-btn" onClick={() => setSelectedOpp(item)}>
                      <span>Apply Now</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        }) : (
          <div className="minimal-empty-state" style={{ gridColumn: '1 / -1' }}>
            <Trophy size={32} />
            <h3>{search ? 'No matching opportunities' : viewTab === 'applied' ? 'No registered opportunities yet' : 'No opportunities available'}</h3>
            <p>{search ? 'Try another search keyword.' : 'Check All Opportunities to explore and register.'}</p>
          </div>
        )}
      </section>

      {selectedOpp && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{selectedOpp.title}</h3>
              <button className="minimal-close-btn" onClick={() => setSelectedOpp(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleApply}>
              <div className="minimal-modal-body">
                <p style={{ color: '#4b5563', marginBottom: '14px' }}>{selectedOpp.summary}</p>
                <div className="minimal-dialog-meta">
                  <div><strong>Organizer:</strong> {selectedOpp.organizer}</div>
                  <div><strong>Prize / Grant:</strong> {selectedOpp.prize}</div>
                  <div><strong>Deadline:</strong> {selectedOpp.deadline}</div>
                  <div><strong>Format:</strong> {selectedOpp.mode}</div>
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={() => setSelectedOpp(null)}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ========================================================
// 2. INTERNSHIPS (Minimal Student View)
// ========================================================
export const INTERNSHIP_LIST = [
  {
    id: 'int-1',
    company: 'Razorpay Software',
    role: 'Frontend Engineering Intern',
    stipend: '₹25,000 / mo',
    duration: '3 Months',
    location: 'Remote',
    skills: ['React', 'TypeScript', 'Tailwind'],
    about: 'Build user-facing payment checkout interfaces and responsive dashboards.'
  },
  {
    id: 'int-2',
    company: 'DataWave Analytics',
    role: 'Data Science & BI Intern',
    stipend: '₹22,000 / mo',
    duration: '6 Months',
    location: 'Mumbai (BKC)',
    skills: ['Python', 'SQL', 'Pandas'],
    about: 'Process academic datasets, construct regression models and visual executive dashboards.'
  },
  {
    id: 'int-3',
    company: 'CloudScale Infrastructure',
    role: 'DevOps & Systems Intern',
    stipend: '₹30,000 / mo',
    duration: '4 Months',
    location: 'Pune',
    skills: ['Linux', 'Docker', 'AWS'],
    about: 'Maintain Kubernetes clusters and automated CI/CD deployment pipelines.'
  },
  {
    id: 'int-4',
    company: 'Barclays Global Service Centre',
    role: 'Technology Operations Intern',
    stipend: '₹35,000 / mo',
    duration: '6 Months',
    location: 'Mumbai',
    skills: ['Java', 'SQL', 'QA Automation'],
    about: 'Structured banking software internship covering algorithmic reconciliation test suites.'
  }
];

export function InternshipsView({ student, state, notify, navigate }) {
  const rawList = Array.isArray(state?.internships) ? state.internships : INTERNSHIP_LIST;
  const currentList = useMemo(() => rawList.filter(i => !i.visibility || i.visibility === 'Public'), [rawList]);
  const [search, setSearch] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'applied' | 'open' | 'all'
  const [appliedIds, setAppliedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('podar-interns-applied') || '[]');
    } catch {
      return [];
    }
  });
  const [selectedIntern, setSelectedIntern] = useState(null);

  const searched = useMemo(() => {
    return currentList.filter(item => matchesSearchFields(item, search, ['company', 'role', 'stipend', 'duration', 'location', 'skills', 'about', 'image']));
  }, [currentList, search]);

  const appliedList = useMemo(() => searched.filter(item => appliedIds.includes(item.id)), [searched, appliedIds]);
  const openList = useMemo(() => searched.filter(item => !appliedIds.includes(item.id)), [searched, appliedIds]);
  const filtered = viewTab === 'applied' ? appliedList : viewTab === 'open' ? openList : searched;

  const handleApply = (e) => {
    e.preventDefault();
    if (!selectedIntern) return;
    const next = [...new Set([...appliedIds, selectedIntern.id])];
    setAppliedIds(next);
    localStorage.setItem('podar-interns-applied', JSON.stringify(next));
    notify?.(`Application submitted to ${selectedIntern.company}!`);
    setSelectedIntern(null);
  };

  return (
    <div className="minimal-course-container">
      <div className="minimal-course-header">
        <div>
          <span className="pp-eyebrow">CAREER TRACKS</span>
          <h1 className="minimal-page-title">Internships</h1>
          <p className="minimal-page-subtitle">Verified corporate internships with official stipends.</p>
        </div>
        <div className="minimal-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search internships..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="clear-search-btn" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <ExploreSelectorTiles
        activeTab={viewTab}
        onChange={setViewTab}
        appliedLabel="Applied Internships"
        appliedSub="Internships you applied for"
        openLabel="Open Internships"
        openSub="New roles to apply"
        allLabel="All Internships"
        allSub="Explore full internships catalog"
        appliedCount={appliedList.length}
        openCount={openList.length}
        allCount={searched.length}
        AllIcon={Briefcase}
      />

      <section className="minimal-course-grid">
        {filtered.length > 0 ? filtered.map(item => {
          const isApplied = appliedIds.includes(item.id);
          const banner = item.image || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80';

          return (
            <article key={item.id} className="minimal-course-card">
              <div className="minimal-course-banner">
                <img src={banner} alt={item.role} loading="lazy" />
                {isApplied && (
                  <span className="course-enrolled-badge">
                    <Check size={11} /> Applied
                  </span>
                )}
              </div>

              <div className="minimal-course-body">
                <div className="minimal-course-header-meta">
                  <h3 className="minimal-course-title">{item.role}</h3>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#6b7d8f', lineHeight: 1.4 }}>
                    {item.company} · {item.stipend}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7d8f' }}>
                    {item.duration} · {item.location}
                  </p>
                </div>

                <div className="minimal-course-actions">
                  {isApplied ? (
                    <button type="button" className="button minimal minimal-btn verified" disabled>
                      <Check size={14} />
                      <span>Applied</span>
                    </button>
                  ) : (
                    <button type="button" className="button primary minimal-btn" onClick={() => setSelectedIntern(item)}>
                      <span>Apply</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        }) : (
          <div className="minimal-empty-state" style={{ gridColumn: '1 / -1' }}>
            <GraduationCap size={32} />
            <h3>{search ? 'No matching internships' : viewTab === 'applied' ? 'No applied internships yet' : 'No internships available'}</h3>
            <p>{search ? 'Try another search keyword.' : 'Check All Internships to explore and apply.'}</p>
          </div>
        )}
      </section>

      {selectedIntern && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{selectedIntern.role}</h3>
              <button className="minimal-close-btn" onClick={() => setSelectedIntern(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleApply}>
              <div className="minimal-modal-body">
                <p style={{ color: '#4b5563', marginBottom: '14px' }}>{selectedIntern.about}</p>
                <div className="minimal-dialog-meta">
                  <div><strong>Company:</strong> {selectedIntern.company}</div>
                  <div><strong>Stipend:</strong> {selectedIntern.stipend}</div>
                  <div><strong>Duration:</strong> {selectedIntern.duration}</div>
                  <div><strong>Location:</strong> {selectedIntern.location}</div>
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={() => setSelectedIntern(null)}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ========================================================
// 3. PLACEMENTS (Minimal Student View)
// ========================================================
export const PLACEMENT_DRIVES = [
  {
    id: 'dr-1',
    company: 'Tata Consultancy Services',
    role: 'Digital & Ninja Developer',
    package: '₹4.50 – ₹9.00 LPA',
    date: '15 Nov 2026',
    eligibility: 'BCA / BSc IT / MCA (Min 60% with no backlogs)',
    location: 'Podar Campus'
  },
  {
    id: 'dr-2',
    company: 'Infosys Limited',
    role: 'Specialist Programmer & Systems Engineer',
    package: '₹4.00 – ₹9.50 LPA',
    date: '22 Nov 2026',
    eligibility: 'Final Year Students (Min 65% aggregate)',
    location: 'Virtual + Campus'
  },
  {
    id: 'dr-3',
    company: 'Deloitte USI',
    role: 'Technology Advisory Analyst',
    package: '₹7.60 LPA',
    date: '28 Nov 2026',
    eligibility: 'Min 65% aggregate throughout graduation',
    location: 'Podar Auditorium'
  },
  {
    id: 'dr-4',
    company: 'Barclays Global Service Centre',
    role: 'Technology Associate',
    package: '₹11.50 – ₹14.00 LPA',
    date: '12 Dec 2026',
    eligibility: 'Min 70% or 7.5 CGPA; strong OOP skills',
    location: 'Virtual + On-Site'
  }
];

export function PlacementsView({ student, state, notify, navigate }) {
  const rawList = Array.isArray(state?.placements) ? state.placements : PLACEMENT_DRIVES;
  const currentList = useMemo(() => rawList.filter(i => !i.visibility || i.visibility === 'Public'), [rawList]);
  const [search, setSearch] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'applied' | 'open' | 'all'
  const [registeredIds, setRegisteredIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('podar-real-drives-registered') || '[]');
    } catch {
      return [];
    }
  });
  const [selectedDrive, setSelectedDrive] = useState(null);

  const searched = useMemo(() => {
    return currentList.filter(drive => matchesSearchFields(drive, search, ['company', 'role', 'package', 'date', 'eligibility', 'location', 'status', 'about', 'image']));
  }, [currentList, search]);

  const appliedList = useMemo(() => searched.filter(drive => registeredIds.includes(drive.id)), [searched, registeredIds]);
  const openList = useMemo(() => searched.filter(drive => !registeredIds.includes(drive.id)), [searched, registeredIds]);
  const filtered = viewTab === 'applied' ? appliedList : viewTab === 'open' ? openList : searched;

  const handleRegister = (e) => {
    e.preventDefault();
    if (!selectedDrive) return;
    const next = [...new Set([...registeredIds, selectedDrive.id])];
    setRegisteredIds(next);
    localStorage.setItem('podar-real-drives-registered', JSON.stringify(next));
    notify?.(`Registered for ${selectedDrive.company} drive!`);
    setSelectedDrive(null);
  };

  return (
    <div className="minimal-course-container">
      <div className="minimal-course-header">
        <div>
          <span className="pp-eyebrow">CAMPUS RECRUITMENT</span>
          <h1 className="minimal-page-title">Placements</h1>
          <p className="minimal-page-subtitle">Campus recruitment drives and company visits.</p>
        </div>
        <div className="minimal-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search drives..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="clear-search-btn" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <ExploreSelectorTiles
        activeTab={viewTab}
        onChange={setViewTab}
        appliedLabel="Registered Drives"
        appliedSub="Drives you registered for"
        openLabel="Open Drives"
        openSub="Upcoming drives to join"
        allLabel="All Placement Drives"
        allSub="Explore all campus drives"
        appliedCount={appliedList.length}
        openCount={openList.length}
        allCount={searched.length}
        AllIcon={Building2}
      />

      <section className="minimal-course-grid">
        {filtered.length > 0 ? filtered.map(drive => {
          const isRegistered = registeredIds.includes(drive.id);
          const banner = drive.image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80';

          return (
            <article key={drive.id} className="minimal-course-card">
              <div className="minimal-course-banner">
                <img src={banner} alt={drive.company} loading="lazy" />
                {isRegistered && (
                  <span className="course-enrolled-badge">
                    <Check size={11} /> Registered
                  </span>
                )}
              </div>

              <div className="minimal-course-body">
                <div className="minimal-course-header-meta">
                  <h3 className="minimal-course-title">{drive.company} — {drive.role}</h3>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#6b7d8f', lineHeight: 1.4 }}>
                    {drive.package} · {drive.location}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7d8f' }}>
                    Date: {drive.date} · {drive.eligibility}
                  </p>
                </div>

                <div className="minimal-course-actions">
                  {isRegistered ? (
                    <button type="button" className="button minimal minimal-btn verified" disabled>
                      <Check size={14} />
                      <span>Registered</span>
                    </button>
                  ) : (
                    <button type="button" className="button primary minimal-btn" onClick={() => setSelectedDrive(drive)}>
                      <span>Register</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        }) : (
          <div className="minimal-empty-state" style={{ gridColumn: '1 / -1' }}>
            <Building2 size={32} />
            <h3>{search ? 'No matching placement drives' : viewTab === 'applied' ? 'No registered drives yet' : 'No placement drives scheduled'}</h3>
            <p>{search ? 'Try another search keyword.' : 'Check All Placement Drives to view and register.'}</p>
          </div>
        )}
      </section>

      {selectedDrive && (
        <div className="minimal-modal-backdrop">
          <div className="minimal-modal-dialog" onClick={e => e.stopPropagation()}>
            <div className="minimal-modal-header">
              <h3>{selectedDrive.company}</h3>
              <button className="minimal-close-btn" onClick={() => setSelectedDrive(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleRegister}>
              <div className="minimal-modal-body">
                <div className="minimal-dialog-meta">
                  <div><strong>Position:</strong> {selectedDrive.role}</div>
                  <div><strong>Package:</strong> {selectedDrive.package}</div>
                  <div><strong>Drive Date:</strong> {selectedDrive.date}</div>
                  <div><strong>Venue:</strong> {selectedDrive.location}</div>
                  <div><strong>Eligibility:</strong> {selectedDrive.eligibility}</div>
                </div>
              </div>
              <div className="minimal-modal-footer">
                <button type="button" className="minimal-btn-secondary" onClick={() => setSelectedDrive(null)}>
                  Cancel
                </button>
                <button type="submit" className="minimal-btn-primary">
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
