import React, { useState, useEffect, useMemo } from 'react';
import './PreLoginPortal.css';
import {
  Sparkles,
  Sun,
  Moon,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  FileText,
  BellRing,
  ClipboardCheck,
  Award,
  CalendarDays,
  FileCheck2,
  ScrollText,
  Lock,
  CheckCircle2,
  X,
  Building2,
  ExternalLink
} from 'lucide-react';

const UNIVERSITY_GALLERY_SLIDES = [
  {
    id: 'campus-main',
    tag: 'University Campus',
    title: 'GLOBAL IALSD · Affiliated University Wing',
    description: 'Central examination & academic portal integrating continuous internal evaluations, attendance, timetables, and encrypted marksheets.',
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=85',
    ctaLabel: 'Open Student Portal',
    targetRole: 'Student'
  },
  {
    id: 'exam-center',
    tag: 'Pre-Exam & Post-Exam Hub',
    title: 'Online Examination Form Fill-Up & Grade Cards',
    description: 'Role-gated portal for form verification, admit card schedules, PPR/PPS applications, and semester result publishing.',
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=85',
    ctaLabel: 'Teacher Log in',
    targetRole: 'Teacher'
  },
  {
    id: 'research-labs',
    tag: 'Department Governance',
    title: 'Multi-Department Academic Controls',
    description: 'Dynamic session management, faculty allocations, capacity governance, and real-time analytics across every department.',
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1600&q=85',
    ctaLabel: 'Admin Log in',
    targetRole: 'Admin'
  },
  {
    id: 'convocation-library',
    tag: 'Student Services',
    title: 'Transcripts, Provisional Certificates & Archive Vault',
    description: 'Guided student requests for certificates, duplicate grade cards, and syllabus access backed by encrypted local storage.',
    image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1600&q=85',
    ctaLabel: 'Enter Members Area',
    targetRole: 'Student'
  }
];

const DEFAULT_UNIVERSITY_NOTICES = [
  {
    id: 'not-exam-form',
    refNo: 'COE/EXM/2026-104',
    category: 'Examination',
    date: 'Nov 2026',
    isNew: true,
    issuer: 'Controller of Examinations',
    title: 'Notice for Semester Examination Form Fill-Up & Continuous Internal Assessment Submission',
    summary: 'All students and department faculty must verify attendance compliance and internal marks before the examination portal lock date.',
    actionRole: 'Student'
  },
  {
    id: 'not-ppr-pps',
    refNo: 'COE/PPR/2026-089',
    category: 'Circular / Letter',
    date: 'Nov 2026',
    isNew: true,
    issuer: 'Academic Registry Wing',
    title: 'Guidelines for Post Publication Review (PPR) & Post Publication Scrutiny (PPS) Applications',
    summary: 'Eligible candidates can review published semester results inside their private Student Portal and submit review requests through department coordinators.',
    actionRole: 'Student'
  },
  {
    id: 'not-teacher-sched',
    refNo: 'ACAD/TT/2026-062',
    category: 'Schedule',
    date: 'Nov 2026',
    isNew: false,
    issuer: 'Faculty Examination Cell',
    title: 'Faculty Circular: Timetable Publishing & Practical Lab Assessment Windows',
    summary: 'Department teachers can configure class schedules by academic session and upload verified evaluation marksheets directly from Teacher Portal.',
    actionRole: 'Teacher'
  },
  {
    id: 'not-nep-syllabi',
    refNo: 'REG/NEP/2026-041',
    category: 'Circular / Letter',
    date: 'Oct 2026',
    isNew: false,
    issuer: 'Board of Studies',
    title: 'Updated AICTE & NEP-2020 Credit Structure and Course Code Mapping Letter',
    summary: 'Review updated subject credits, pass thresholds, and academic session limits configured under Governance.',
    actionRole: 'Admin'
  }
];

const UNIVERSITY_APPLICATIONS = [
  {
    id: 'app-provisional',
    title: 'Provisional Certificate',
    subtitle: 'Apply after final semester clearance & marksheet release.',
    icon: Award,
    checklist: [
      'Student Registration Number (STU-...) verified in session roster',
      'All semester grades and credit requirements cleared',
      'Upload verification request from Student Portal Hub'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-transcript',
    title: 'Official Transcripts',
    subtitle: 'Academic transcript issuance & verification courier norms.',
    icon: ScrollText,
    checklist: [
      'Complete semester grade cards available inside Student Results',
      'Include institution destination & valid Registration No.',
      'Faculty/Admin verification logged with audit timestamp'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-duplicate-grade',
    title: 'Duplicate Grade Card',
    subtitle: 'Re-issue request for damaged or lost semester grade sheets.',
    icon: FileCheck2,
    checklist: [
      'Download digital released marksheet PDF anytime inside Student Hub',
      'Use Student Registration Number for verified duplicate copy',
      'Subject to Teacher/Admin authorization clearance'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-ppr-pps',
    title: 'PPR / PPS Scrutiny',
    subtitle: 'Post-publication review and answer script scrutiny notice.',
    icon: ClipboardCheck,
    checklist: [
      'Open your private semester result breakdown in Student Log in',
      'Submit scrutiny request to Department Teacher within deadline',
      'Track updated evaluation score after faculty review'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-exam-form',
    title: 'Online Exam Form Fill-Up',
    subtitle: 'Pre-exam semester form fill-up, subject verification & admit eligibility.',
    icon: CalendarDays,
    isInteractiveExamForm: true,
    checklist: [
      'Select semester session, department, and examination category',
      'Verify subject papers & continuous assessment eligibility',
      'Generate exam form reference ticket & sign in via Student Portal'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-admit-card',
    title: 'Admit Card & Schedule',
    subtitle: 'Download examination routines, seating & hall allocation.',
    icon: ClipboardCheck,
    checklist: [
      'Check class timetable and hall allocation under Schedule',
      'Verify minimum attendance percentage recorded by Faculty',
      'Confirm academic session & subject enrollment details'
    ],
    targetRole: 'Student'
  },
  {
    id: 'app-syllabus',
    title: 'NEP 2020 & Exam Syllabus',
    subtitle: 'Access course curriculum, credits, and internal policy docs.',
    icon: BookOpen,
    checklist: [
      'Browse active courses, credits, and study resources in Student Hub',
      'Teachers publish study notes & assignments directly per session',
      'Admin manages university governance limits & departments'
    ],
    targetRole: 'Teacher'
  }
];

export default function PreLoginPortal({
  branding = { name: 'GLOBAL', tagline: 'IALSD' },
  theme = 'light',
  onToggleTheme,
  isColorFlowActive = true,
  onToggleColorFlow,
  academicTerm = 'Fall 2026',
  upcomingNotice = '',
  announcements = [],
  coursesCount = 0,
  courses = [],
  departments = ['Mathematics', 'Science', 'Technology', 'Humanities', 'Arts'],
  hasExistingUsers = true,
  lastPortalRole = '',
  onEnterAuth
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [slideImgFailed, setSlideImgFailed] = useState({});
  const [noticeCategory, setNoticeCategory] = useState('All');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);

  // Interactive Online Examination Form Fill-Up Modal State
  const [isExamFormOpen, setIsExamFormOpen] = useState(false);
  const [examRegNo, setExamRegNo] = useState('');
  const [examCandidateName, setExamCandidateName] = useState('');
  const [examDepartment, setExamDepartment] = useState(() => departments[0] || 'Computer Science');
  const [examType, setExamType] = useState('Regular Semester Exam');
  const [selectedPaperIds, setSelectedPaperIds] = useState(() =>
    (Array.isArray(courses) ? courses.slice(0, 4).map((c) => c.id || c.code) : [])
  );
  const [examDeclared, setExamDeclared] = useState(false);
  const [examReceiptRef, setExamReceiptRef] = useState('');

  const availableCourses = useMemo(() => {
    if (Array.isArray(courses) && courses.length > 0) return courses;
    return [
      { id: 'MAT-101', code: 'MAT-101', title: 'Engineering Mathematics I', credits: 4 },
      { id: 'CSC-201', code: 'CSC-201', title: 'Data Structures & Algorithms', credits: 4 },
      { id: 'PHY-102', code: 'PHY-102', title: 'Applied Physics', credits: 3 },
      { id: 'HUM-105', code: 'HUM-105', title: 'Technical Communication', credits: 2 }
    ];
  }, [courses]);

  const toggleExamPaper = (paperId) => {
    setSelectedPaperIds((prev) =>
      prev.includes(paperId) ? prev.filter((id) => id !== paperId) : [...prev, paperId]
    );
  };

  const handleOpenExamForm = () => {
    setExamReceiptRef('');
    setSelectedPaperIds((prev) =>
      prev.length > 0 ? prev : availableCourses.slice(0, 4).map((c) => c.id || c.code)
    );
    setIsExamFormOpen(true);
  };

  const handleSubmitExamForm = (e) => {
    e.preventDefault();
    if (!examRegNo.trim() || !examCandidateName.trim() || selectedPaperIds.length === 0 || !examDeclared) return;
    const code = `FRM-${academicTerm.replace(/[^0-9]/g, '') || '2026'}-${Math.floor(1000 + Math.random() * 9000)}`;
    setExamReceiptRef(code);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % UNIVERSITY_GALLERY_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const combinedNotices = useMemo(() => {
    const dynamicItems = (Array.isArray(announcements) ? announcements : []).slice(0, 6).map((a, idx) => ({
      id: `dyn_${a.id || idx}`,
      refNo: `PORTAL/${academicTerm.replace(/\s+/g, '')}/${String(idx + 1).padStart(2, '0')}`,
      category: a.priority === 'high' ? 'Examination' : 'Circular / Letter',
      date: a.date || 'Recent',
      isNew: idx === 0,
      issuer: a.author || 'Academic Office',
      title: a.title || 'Portal Announcement',
      summary: a.message || a.description || upcomingNotice || 'Official update published from the institutional portal.',
      actionRole: 'Student'
    }));
    const merged = [...dynamicItems, ...DEFAULT_UNIVERSITY_NOTICES];
    return merged.filter((item) => {
      const catMatch = noticeCategory === 'All' || item.category === noticeCategory;
      const q = noticeQuery.trim().toLowerCase();
      const qMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.refNo.toLowerCase().includes(q) ||
        item.issuer.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [announcements, academicTerm, upcomingNotice, noticeCategory, noticeQuery]);

  const activeSlide = UNIVERSITY_GALLERY_SLIDES[slideIdx];
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`prelogin-shell ${isColorFlowActive ? 'color-flow-active' : ''}`}>
      <div className={`ambient-full-backdrop ${isColorFlowActive ? 'active' : ''}`} />

      {/* Top Navigation Bar */}
      <header className="prelogin-navbar">
        <div className="prelogin-brand">
          <div className="prelogin-logo-wrap">
            <img
              src={branding.logoUrl || '/makaut-logo.svg'}
              alt={`${branding.name || 'GLOBAL'} Logo`}
            />
          </div>
          <div className="prelogin-brand-text">
            <div className="prelogin-brand-title">
              {branding.name || 'GLOBAL'} · {branding.tagline || 'IALSD'}
            </div>
            <div className="prelogin-brand-sub">
              University Examination & Academic Portal · {academicTerm}
            </div>
          </div>
        </div>

        <nav className="prelogin-nav-links" aria-label="Portal sections">
          <button type="button" className="prelogin-nav-pill" onClick={() => scrollToSection('university-gallery')}>
            University Images
          </button>
          <button type="button" className="prelogin-nav-pill" onClick={() => scrollToSection('members-area')}>
            Members Area
          </button>
          <button type="button" className="prelogin-nav-pill" onClick={() => scrollToSection('letters-notices')}>
            Letters & Notices
          </button>
          <button type="button" className="prelogin-nav-pill" onClick={() => scrollToSection('applications-area')}>
            Applications
          </button>
        </nav>

        <div className="prelogin-nav-actions">
          {onToggleColorFlow && (
            <button
              type="button"
              className={`auth-icon-pill ${isColorFlowActive ? 'active' : ''}`}
              onClick={onToggleColorFlow}
              title={isColorFlowActive ? '10-bit Color Flow: ON' : '10-bit Color Flow: OFF'}
              aria-label="Toggle Color Flow"
            >
              <Sparkles size={15} />
            </button>
          )}
          <button
            type="button"
            className="auth-icon-pill"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* Official Notice Ticker (MAKAUT Style) */}
      <div className="prelogin-ticker-bar" role="region" aria-label="Latest notices ticker">
        <div className="prelogin-ticker-label">
          <BellRing size={13} />
          <span>Exam Updates</span>
        </div>
        <div className="prelogin-ticker-track-wrap">
          <div className="prelogin-ticker-track">
            {[...combinedNotices.slice(0, 4), ...combinedNotices.slice(0, 4)].map((notice, i) => (
              <span
                key={`${notice.id}_${i}`}
                className="prelogin-ticker-item"
                onClick={() => setSelectedNotice(notice)}
              >
                <span className="prelogin-ticker-dot" />
                <span>
                  [{notice.refNo}] {notice.title}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="prelogin-content">
        {/* SECTION 1: UNIVERSITY IMAGE AREA + QUICK SUMMARY */}
        <section id="university-gallery" className="prelogin-hero-grid" aria-label="University Image Showcase">
          <div className="university-gallery-card">
            {!slideImgFailed[activeSlide.id] ? (
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                className="university-slide-bg"
                loading="eager"
                onError={() => setSlideImgFailed((prev) => ({ ...prev, [activeSlide.id]: true }))}
              />
            ) : (
              <div
                className="university-slide-bg"
                style={{
                  background:
                    'linear-gradient(135deg, #1e1b4b 0%, #312e81 45%, #4f46e5 100%)'
                }}
              />
            )}
            <div className="university-slide-scrim" />

            <div className="university-slide-top">
              <span className="university-campus-badge">
                <Building2 size={13} />
                <span>{activeSlide.tag}</span>
              </span>
              <div className="university-slide-controls">
                <button
                  type="button"
                  className="university-arrow-btn"
                  onClick={() =>
                    setSlideIdx((prev) => (prev - 1 + UNIVERSITY_GALLERY_SLIDES.length) % UNIVERSITY_GALLERY_SLIDES.length)
                  }
                  aria-label="Previous campus image"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="university-arrow-btn"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % UNIVERSITY_GALLERY_SLIDES.length)}
                  aria-label="Next campus image"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="university-slide-body">
              <h2>{activeSlide.title}</h2>
              <p>{activeSlide.description}</p>
              <div className="university-slide-footer">
                <div className="university-slide-dots">
                  {UNIVERSITY_GALLERY_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`university-dot ${idx === slideIdx ? 'active' : ''}`}
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`View slide ${idx + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onEnterAuth('signin', activeSlide.targetRole)}
                >
                  <span>{activeSlide.ctaLabel}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>

          <aside className="university-overview-card">
            <div className="overview-card-header">
              <h3>Examination & Academic Command Center</h3>
              <p>
                Unified university gateway before portal authentication. Inspect official notices, certificates, and select your role below.
              </p>
            </div>

            <div className="university-stats-mini">
              <div className="uni-mini-tile">
                <div className="uni-mini-value">{academicTerm}</div>
                <div className="uni-mini-label">Active Session</div>
              </div>
              <div className="uni-mini-tile">
                <div className="uni-mini-value">{Math.max(coursesCount, 6)}</div>
                <div className="uni-mini-label">Examination Subjects</div>
              </div>
              <div className="uni-mini-tile">
                <div className="uni-mini-value">{combinedNotices.length}</div>
                <div className="uni-mini-label">Letters & Circulars</div>
              </div>
              <button
                type="button"
                className="uni-mini-tile"
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={handleOpenExamForm}
              >
                <div className="uni-mini-value">Form Fill-Up</div>
                <div className="uni-mini-label">Open Online Exam Form</div>
              </button>
            </div>

            {upcomingNotice && (
              <div className="auth-helper-box">
                <strong>Upcoming Assessment:</strong> {upcomingNotice}
              </div>
            )}

            <div className="university-quick-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleOpenExamForm}
              >
                <CalendarDays size={14} />
                <span>Online Exam Form Fill-Up</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEnterAuth('signin', 'Student')}
              >
                <BookOpen size={14} />
                <span>Student Results & Log in</span>
              </button>
            </div>
          </aside>
        </section>

        {/* SECTION 2: MEMBERS AREA — STUDENT / TEACHER / ADMIN PORTALS */}
        <section id="members-area" aria-label="Members Area Login Options">
          <div className="prelogin-section-head">
            <div className="prelogin-section-title-group">
              <span className="prelogin-section-icon">
                <Lock size={17} />
              </span>
              <div>
                <h2>Members Area</h2>
                <p>Select your portal to open the secure authentication screen (Student, Teacher, or Admin Log in).</p>
              </div>
            </div>
            {!hasExistingUsers && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEnterAuth('signup', 'Admin')}
              >
                <span>First-Time Admin Vault Setup</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          <div className="members-area-grid">
            {/* Student Portal */}
            <article className="member-portal-card">
              <div>
                <div className="member-card-top">
                  <span className="member-role-badge student">
                    <BookOpen size={20} />
                  </span>
                  <span className="member-tag">
                    {lastPortalRole === 'Student' ? 'Last Logged-In Portal' : 'Candidates & Exam'}
                  </span>
                </div>
                <h3>Student Portal · Log in</h3>
                <p>
                  Private dashboard strictly scoped to your own semester results, digital ID, homework submissions, and marksheets.
                </p>
              </div>
              <ul className="member-features-list">
                <li><CheckCircle2 size={13} /> View private results & released marksheet PDFs</li>
                <li><CheckCircle2 size={13} /> Check attendance, schedules & study notes</li>
                <li><CheckCircle2 size={13} /> Log in with Teacher-issued 10-digit Reg No. &amp; Email</li>
              </ul>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onEnterAuth('signin', 'Student')}
              >
                <span>Open Student Log in</span>
                <ArrowRight size={14} />
              </button>
            </article>

            {/* Teacher Portal */}
            <article className="member-portal-card">
              <div>
                <div className="member-card-top">
                  <span className="member-role-badge teacher">
                    <GraduationCap size={20} />
                  </span>
                  <span className="member-tag">
                    {lastPortalRole === 'Teacher' ? 'Last Logged-In Portal' : 'Faculty & Evaluation'}
                  </span>
                </div>
                <h3>Teacher Portal · Log in</h3>
                <p>
                  Conduct session evaluations, manage class schedules & attendance, enroll students, and publish exam marksheets.
                </p>
              </div>
              <ul className="member-features-list">
                <li><CheckCircle2 size={13} /> Session-wise class results & marks entry</li>
                <li><CheckCircle2 size={13} /> Timetable scheduling & student permissions</li>
                <li><CheckCircle2 size={13} /> Official letters & Special Code verification</li>
              </ul>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onEnterAuth('signin', 'Teacher')}
              >
                <span>Open Teacher Log in</span>
                <ArrowRight size={14} />
              </button>
            </article>

            {/* Admin Portal */}
            <article className="member-portal-card">
              <div>
                <div className="member-card-top">
                  <span className="member-role-badge admin">
                    <ShieldCheck size={20} />
                  </span>
                  <span className="member-tag">
                    {lastPortalRole === 'Admin' ? 'Last Logged-In Portal' : 'University Governance'}
                  </span>
                </div>
                <h3>Admin Portal · Log in</h3>
                <p>
                  Manage departments, academic limits, faculty appointments, student enrollment caps, and encrypted vault persistence.
                </p>
              </div>
              <ul className="member-features-list">
                <li><CheckCircle2 size={13} /> Department, subject credits &amp; faculty governance</li>
                <li><CheckCircle2 size={13} /> Account capacity caps &amp; teacher requests inbox</li>
                <li><CheckCircle2 size={13} /> Manual Save-as-Default portal configuration</li>
              </ul>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onEnterAuth(hasExistingUsers ? 'signin' : 'signup', 'Admin')}
              >
                <span>{hasExistingUsers ? 'Open Admin Log in' : 'Setup Admin Account'}</span>
                <ArrowRight size={14} />
              </button>
            </article>
          </div>
        </section>

        {/* SECTION 3: LETTERS & NOTICES + APPLICATIONS */}
        <section className="prelogin-board-grid">
          {/* Letters & Notices Area */}
          <div id="letters-notices" className="glass-board-panel">
            <div className="prelogin-section-head">
              <div className="prelogin-section-title-group">
                <span className="prelogin-section-icon">
                  <BellRing size={17} />
                </span>
                <div>
                  <h2>Letters & Notices</h2>
                  <p>Official university circulars, exam schedules & form notifications.</p>
                </div>
              </div>
            </div>

            <div className="board-filter-row">
              <div className="board-filter-tabs">
                {['All', 'Examination', 'Circular / Letter', 'Schedule'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`board-filter-chip ${noticeCategory === cat ? 'active' : ''}`}
                    onClick={() => setNoticeCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="board-search-input"
                value={noticeQuery}
                onChange={(e) => setNoticeQuery(e.target.value)}
                placeholder="Search circulars..."
                aria-label="Search letters and notices"
              />
            </div>

            <div className="notices-feed-list">
              {combinedNotices.length === 0 ? (
                <div className="auth-helper-box">No notices match your filter.</div>
              ) : (
                combinedNotices.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    className="notice-row-btn"
                    onClick={() => setSelectedNotice(notice)}
                  >
                    <div className="notice-meta-line">
                      <span>
                        <strong>{notice.refNo}</strong> · {notice.category}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {notice.isNew && <span className="notice-badge-new">NEW</span>}
                        <span>{notice.date}</span>
                      </span>
                    </div>
                    <div className="notice-title-text">{notice.title}</div>
                    <div className="notice-ref-line">Issued by: {notice.issuer}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Applications & Services Area */}
          <div id="applications-area" className="glass-board-panel">
            <div className="prelogin-section-head">
              <div className="prelogin-section-title-group">
                <span className="prelogin-section-icon">
                  <FileText size={17} />
                </span>
                <div>
                  <h2>Applications & Exam Services</h2>
                  <p>Certificates, transcripts, PPR/PPS scrutiny & pre-exam forms.</p>
                </div>
              </div>
            </div>

            <div className="applications-cards-grid">
              {UNIVERSITY_APPLICATIONS.map((appItem) => {
                const IconComp = appItem.icon;
                return (
                  <button
                    key={appItem.id}
                    type="button"
                    className="application-service-card"
                    onClick={() => {
                      if (appItem.isInteractiveExamForm) {
                        handleOpenExamForm();
                      } else {
                        setSelectedApp(appItem);
                      }
                    }}
                  >
                    <span className="application-icon-chip">
                      <IconComp size={17} />
                    </span>
                    <h4>{appItem.title}</h4>
                    <p>{appItem.subtitle}</p>
                    <span className="application-status-tag">
                      <span>View Application Steps</span>
                      <ExternalLink size={12} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer Quick Links */}
      <footer className="prelogin-footer">
        <span>
          © {new Date().getFullYear()} {branding.name || 'GLOBAL'} {branding.tagline || 'IALSD'} · Affiliated University Portal
        </span>
        <div className="prelogin-footer-links">
          <button type="button" onClick={() => onEnterAuth('signin', 'Student')}>Student Log in</button>
          <button type="button" onClick={() => onEnterAuth('signin', 'Teacher')}>Teacher Log in</button>
          <button type="button" onClick={() => onEnterAuth('signin', 'Admin')}>Admin Log in</button>
        </div>
      </footer>

      {/* Notice Reader Modal */}
      {selectedNotice && (
        <div className="modal-backdrop" onClick={() => setSelectedNotice(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">{selectedNotice.title}</h2>
                <p className="modal-subtitle">
                  {selectedNotice.refNo} · {selectedNotice.issuer} · {selectedNotice.date}
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedNotice(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="auth-helper-box">{selectedNotice.summary}</div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedNotice(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const role = selectedNotice.actionRole || 'Student';
                    setSelectedNotice(null);
                    onEnterAuth('signin', role);
                  }}
                >
                  <span>Log in as {selectedNotice.actionRole || 'Student'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Application Guidelines Modal */}
      {selectedApp && (
        <div className="modal-backdrop" onClick={() => setSelectedApp(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">{selectedApp.title}</h2>
                <p className="modal-subtitle">{selectedApp.subtitle}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedApp(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <ul className="member-features-list">
                {selectedApp.checklist.map((step, idx) => (
                  <li key={idx}>
                    <CheckCircle2 size={14} />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedApp(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const role = selectedApp.targetRole || 'Student';
                    setSelectedApp(null);
                    onEnterAuth('signin', role);
                  }}
                >
                  <span>Proceed to {selectedApp.targetRole || 'Student'} Log in</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Online Examination Form Fill-Up Modal */}
      {isExamFormOpen && (
        <div className="modal-backdrop" onClick={() => setIsExamFormOpen(false)}>
          <div className="modal-dialog modal-dialog-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Online Examination Form Fill-Up ({academicTerm})</h2>
                <p className="modal-subtitle">
                  Verify registration details, select examination papers, and generate your pre-exam reference.
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setIsExamFormOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            {examReceiptRef ? (
              <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="auth-alert auth-alert-success">
                  <CheckCircle2 size={16} />
                  <span>
                    Pre-Exam Form Preview Prepared · Reference <strong>{examReceiptRef}</strong>
                  </span>
                </div>
                <div className="auth-helper-box">
                  <div><strong>Candidate:</strong> {examCandidateName} ({examRegNo})</div>
                  <div><strong>Department &amp; Type:</strong> {examDepartment} · {examType}</div>
                  <div><strong>Selected Subjects:</strong> {selectedPaperIds.length} paper(s)</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setExamReceiptRef('')}>
                    Edit Form Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setIsExamFormOpen(false);
                      onEnterAuth('signin', 'Student');
                    }}
                  >
                    <span>Confirm via Student Log in</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitExamForm} style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  <div>
                    <label className="auth-label" htmlFor="exam-form-regno">University Reg. / Roll No. *</label>
                    <input
                      id="exam-form-regno"
                      type="text"
                      className="text-input"
                      style={{ width: '100%', marginTop: 4 }}
                      value={examRegNo}
                      onChange={(e) => setExamRegNo(e.target.value)}
                      placeholder="e.g. STU-2026-0001"
                      required
                    />
                  </div>
                  <div>
                    <label className="auth-label" htmlFor="exam-form-name">Candidate Full Name *</label>
                    <input
                      id="exam-form-name"
                      type="text"
                      className="text-input"
                      style={{ width: '100%', marginTop: 4 }}
                      value={examCandidateName}
                      onChange={(e) => setExamCandidateName(e.target.value)}
                      placeholder="Enter candidate name"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  <div>
                    <label className="auth-label" htmlFor="exam-form-dept">Department / Stream</label>
                    <select
                      id="exam-form-dept"
                      className="select-input"
                      style={{ width: '100%', marginTop: 4 }}
                      value={examDepartment}
                      onChange={(e) => setExamDepartment(e.target.value)}
                    >
                      {departments.map((dep) => (
                        <option key={dep} value={dep}>{dep}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="auth-label" htmlFor="exam-form-type">Examination Type</label>
                    <select
                      id="exam-form-type"
                      className="select-input"
                      style={{ width: '100%', marginTop: 4 }}
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                    >
                      <option value="Regular Semester Exam">Regular Semester Exam</option>
                      <option value="Supplementary / Backlog">Supplementary / Backlog</option>
                      <option value="PPR / PPS Scrutiny">PPR / PPS Scrutiny</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="auth-label" style={{ marginBottom: 6 }}>Select Examination Papers ({selectedPaperIds.length} selected)</div>
                  <div style={{ maxHeight: 165, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: 8, borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--slate-50)' }}>
                    {availableCourses.map((course) => {
                      const pid = course.id || course.code;
                      const checked = selectedPaperIds.includes(pid);
                      return (
                        <label key={pid} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 12.5, cursor: 'pointer', padding: '4px 6px', borderRadius: 8 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExamPaper(pid)}
                            />
                            <strong>{course.code || pid}</strong> — {course.title || course.name}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--slate-500)' }}>{course.credits || 3} Cr</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--slate-600)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={examDeclared}
                    onChange={(e) => setExamDeclared(e.target.checked)}
                    required
                  />
                  <span>I verify that my attendance and continuous internal assessments qualify for this examination form submission.</span>
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsExamFormOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={selectedPaperIds.length === 0}>
                    <span>Generate Form Reference</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
