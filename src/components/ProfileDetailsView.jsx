import React from 'react';
import {
  User,
  Mail,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Calendar,
  Award,
  CheckCircle2,
  Edit2,
  KeyRound,
  Layers,
  Clock,
  FileText,
  Sparkles,
  Copy
} from 'lucide-react';

export default function ProfileDetailsView({
  workspace = 'admin',
  authUser,
  adminUser,
  teacherUser,
  studentUser,
  students = [],
  teachers = [],
  courses = [],
  departments = [],
  academicTerm = 'Fall 2026',
  academicSessions = [],
  teacherRequests = [],
  studentSubmissions = [],
  studentMarksheets = [],
  onOpenEditProfile,
  onSaveProfile,
  onNavigate,
  showToast
}) {
  const [isInlineEditing, setIsInlineEditing] = React.useState(false);
  const [draftName, setDraftName] = React.useState('');
  const [draftEmail, setDraftEmail] = React.useState('');
  const [draftDepartment, setDraftDepartment] = React.useState('');
  const [draftSubject, setDraftSubject] = React.useState('');
  const isStudent = workspace === 'student' || authUser?.role === 'Student';
  const isTeacher = workspace === 'teacher' && !isStudent;
  const isAdmin = !isStudent && !isTeacher;
  const activeProfile = isStudent ? studentUser : isTeacher ? teacherUser : adminUser;

  const matchedStudent = isStudent
    ? students.find(
        (s) =>
          (authUser?.regNo && s.regNo && String(s.regNo).toLowerCase() === String(authUser.regNo).toLowerCase()) ||
          (activeProfile?.regNo && s.regNo && String(s.regNo).toLowerCase() === String(activeProfile.regNo).toLowerCase()) ||
          (authUser?.email && s.email && s.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (activeProfile?.email && s.email && s.email.toLowerCase() === activeProfile.email.toLowerCase()) ||
          (activeProfile?.name && s.name && s.name.toLowerCase() === activeProfile.name.toLowerCase())
      )
    : null;

  const matchedTeacher = isTeacher
    ? teachers.find(
        (t) =>
          (authUser?.regNo && t.regNo && String(t.regNo).toLowerCase() === String(authUser.regNo).toLowerCase()) ||
          (activeProfile?.regNo && t.regNo && String(t.regNo).toLowerCase() === String(activeProfile.regNo).toLowerCase()) ||
          (authUser?.email && t.email && t.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (activeProfile?.email && t.email && sEmailEq(t.email, activeProfile.email)) ||
          (activeProfile?.name && t.name && t.name.toLowerCase() === activeProfile.name.toLowerCase())
      )
    : null;

  function sEmailEq(a, b) {
    return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  }

  const displayName =
    activeProfile?.name || authUser?.name || (isStudent ? 'Student' : isTeacher ? 'Class Teacher' : 'Administrator');
  const displayEmail = activeProfile?.email || authUser?.email || 'Not linked';
  const displayRegNo =
    authUser?.regNo ||
    activeProfile?.regNo ||
    matchedStudent?.regNo ||
    matchedTeacher?.regNo ||
    'Assigned on Next Sync';
  const displayDepartment =
    activeProfile?.department ||
    authUser?.department ||
    matchedStudent?.department ||
    matchedTeacher?.department ||
    (isStudent || isTeacher ? 'Computer Science' : 'Administration');
  const displayPhoto =
    activeProfile?.photo || matchedStudent?.photo || matchedTeacher?.photo || '';
  const displayInitials =
    activeProfile?.initials ||
    displayName
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const ownSubmissions = isStudent
    ? studentSubmissions.filter(
        (sub) =>
          sub.studentId === matchedStudent?.id ||
          (authUser?.regNo && sub.regNo === authUser.regNo)
      )
    : [];
  const ownMarksheets = isStudent
    ? studentMarksheets.filter(
        (m) =>
          m.studentId === matchedStudent?.id ||
          (authUser?.regNo && m.regNo === authUser.regNo)
      )
    : [];

  const studentMarksEntries =
    isStudent && matchedStudent?.subjectMarks && typeof matchedStudent.subjectMarks === 'object'
      ? Object.entries(matchedStudent.subjectMarks)
      : [];

  const copyRegNo = () => {
    if (!displayRegNo || displayRegNo === 'Assigned on Next Sync') return;
    navigator.clipboard?.writeText(String(displayRegNo)).catch(() => {});
    if (showToast) showToast(`Copied Registration No: ${displayRegNo}`);
  };

  const startInlineEdit = () => {
    setDraftName(displayName);
    setDraftEmail(displayEmail === 'Not linked' ? '' : displayEmail);
    setDraftDepartment(displayDepartment);
    setDraftSubject(matchedTeacher?.subject || activeProfile?.subject || '');
    setIsInlineEditing(true);
  };

  const handleSaveInline = (e) => {
    e.preventDefault();
    if (!draftName.trim() || !onSaveProfile) return;
    const initials = draftName
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
    onSaveProfile({
      ...activeProfile,
      name: draftName.trim(),
      email: draftEmail.trim() || displayEmail,
      department: isStudent ? displayDepartment : (draftDepartment.trim() || displayDepartment),
      subject: isTeacher ? (draftSubject.trim() || activeProfile?.subject || '') : activeProfile?.subject,
      initials: initials || displayInitials
    });
    setIsInlineEditing(false);
  };

  const roleAccent = isStudent ? '#2563eb' : isTeacher ? '#059669' : '#6366f1';
  const roleTitle = isStudent ? 'Student Details' : isTeacher ? 'Teacher Details' : 'Admin Details';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Apple Liquid Crystal Hero Identity Banner */}
      <section
        className="stu-welcome-banner"
        style={{
          borderRadius: '24px',
          padding: '24px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '18px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '74px',
              height: '74px',
              borderRadius: '22px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: `linear-gradient(135deg, ${roleAccent}, var(--primary-600))`,
              color: '#ffffff',
              fontFamily: 'var(--font-heading)',
              fontSize: '24px',
              fontWeight: 800,
              boxShadow: '0 14px 28px -10px color-mix(in srgb, var(--primary-600) 55%, transparent)',
              border: '2px solid rgba(255, 255, 255, 0.7)'
            }}
          >
            {displayPhoto ? (
              <img src={displayPhoto} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span>{displayInitials}</span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span className="badge badge-purple" style={{ fontWeight: 700 }}>
                {isStudent ? <BookOpen size={12} /> : isTeacher ? <GraduationCap size={12} /> : <ShieldCheck size={12} />}
                <span>{roleTitle}</span>
              </span>
              <span className="badge badge-active">
                <CheckCircle2 size={12} />
                <span>Verified Session</span>
              </span>
            </div>

            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(22px, 2.8vw, 28px)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                color: 'var(--slate-900)'
              }}
            >
              {displayName}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px', fontSize: '13px', color: 'var(--slate-600)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={14} style={{ color: 'var(--primary-600)' }} />
                <span>{displayEmail}</span>
              </span>
              <button
                type="button"
                onClick={copyRegNo}
                title="Copy Registration Number"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  background: 'var(--primary-50)',
                  color: 'var(--primary-700)',
                  border: '1px solid var(--primary-200)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700
                }}
              >
                <ShieldCheck size={13} />
                <span>Reg: {displayRegNo}</span>
                <Copy size={11} />
              </button>
              {isAdmin && authUser?.specialCode && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(String(authUser.specialCode)).catch(() => {});
                    if (showToast) showToast(`Copied Admin Special Code: ${authUser.specialCode}`);
                  }}
                  title="Click to copy Admin Special Code"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 11px',
                    borderRadius: '9999px',
                    background: 'var(--emerald-50)',
                    color: 'var(--emerald-700)',
                    border: '1px solid var(--emerald-100)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 700
                  }}
                >
                  <KeyRound size={13} />
                  <span>Special Code: {authUser.specialCode}</span>
                  <Copy size={11} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenEditProfile && onOpenEditProfile('security')}
          >
            <KeyRound size={15} />
            <span>Change Password</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => (isInlineEditing ? setIsInlineEditing(false) : startInlineEdit())}
          >
            <Edit2 size={15} />
            <span>{isInlineEditing ? 'Cancel Quick Edit' : 'Update Inline'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenEditProfile && onOpenEditProfile('persona')}
          >
            <User size={15} />
            <span>Photo &amp; Full Modal</span>
          </button>
        </div>
      </section>

      {/* Inline Workspace Details Editor */}
      {isInlineEditing && (
        <form
          onSubmit={handleSaveInline}
          className="stu-panel"
          style={{
            padding: '18px 20px',
            borderRadius: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 800 }}>
              Update {roleTitle} Directly
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
              Changes apply immediately in workspace (use Save as Default in header to lock to disk)
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
            <div>
              <label className="auth-label" htmlFor="inline-profile-name">Full Name *</label>
              <input
                id="inline-profile-name"
                type="text"
                className="text-input"
                style={{ width: '100%', marginTop: 4 }}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="auth-label" htmlFor="inline-profile-email">Registered Email ID *</label>
              <input
                id="inline-profile-email"
                type="email"
                className="text-input"
                style={{ width: '100%', marginTop: 4 }}
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                required
              />
            </div>
            {!isStudent && (
              <div>
                <label className="auth-label" htmlFor="inline-profile-dept">Department</label>
                <input
                  id="inline-profile-dept"
                  type="text"
                  className="text-input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={draftDepartment}
                  onChange={(e) => setDraftDepartment(e.target.value)}
                />
              </div>
            )}
            {isTeacher && (
              <div>
                <label className="auth-label" htmlFor="inline-profile-subj">Primary Subject</label>
                <input
                  id="inline-profile-subj"
                  type="text"
                  className="text-input"
                  style={{ width: '100%', marginTop: 4 }}
                  value={draftSubject}
                  onChange={(e) => setDraftSubject(e.target.value)}
                />
              </div>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsInlineEditing(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <CheckCircle2 size={14} />
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      )}

      {/* Live Key Metrics Row */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '14px'
        }}
      >
        {isStudent ? (
          <>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Attendance Rate</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#059669', marginTop: '4px' }}>
                {matchedStudent?.attendance ?? activeProfile?.attendance ?? 94}%
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Class {matchedStudent?.assignedClass || activeProfile?.assignedClass || 'Grade 10-A'}</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Cumulative GPA</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--primary-600)', marginTop: '4px' }}>
                {matchedStudent?.gpa ?? activeProfile?.gpa ?? '3.85'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Roll #{matchedStudent?.rollNo || activeProfile?.rollNo || '01'}</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Assignments Uploaded</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {ownSubmissions.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Reviewed &amp; tracked</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Released Marksheets</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {ownMarksheets.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Session {matchedStudent?.academicSession || academicTerm}</div>
            </div>
          </>
        ) : isTeacher ? (
          <>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Primary Subject</div>
              <div style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--primary-600)', marginTop: '4px' }}>
                {matchedTeacher?.subject || activeProfile?.subject || displayDepartment}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Department: {displayDepartment}</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Students Taught</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {students.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Across assigned classes</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Assigned Sessions</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#059669', marginTop: '4px' }}>
                {(matchedTeacher?.assignedSessions?.length || 1)}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Current: {academicTerm}</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Student Uploads</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {studentSubmissions.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Submitted for evaluation</div>
            </div>
          </>
        ) : (
          <>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Active Courses</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--primary-600)', marginTop: '4px' }}>
                {courses.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>{departments.length} departments configured</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Faculty Members</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {teachers.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Admin-provisioned educators</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Enrolled Students</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#059669', marginTop: '4px' }}>
                {students.length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>Term {academicTerm}</div>
            </div>
            <div className="stat-card" style={{ padding: '18px', borderRadius: '18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)' }}>Pending Requests</div>
              <div style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--slate-900)', marginTop: '4px' }}>
                {teacherRequests.filter((r) => r.status === 'pending').length}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-400)', marginTop: '2px' }}>{academicSessions.length || 4} academic sessions</div>
            </div>
          </>
        )}
      </section>

      {/* Main Details Structured Card */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '16px'
        }}
      >
        <div className="stu-panel" style={{ padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 800, color: 'var(--slate-900)' }}>
              {roleTitle} · Core Account Record
            </h2>
            <Sparkles size={16} style={{ color: 'var(--primary-600)' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
            <DetailCell icon={User} label="Full Name" value={displayName} />
            <DetailCell icon={Mail} label="Registered Email ID" value={displayEmail} />
            <DetailCell icon={ShieldCheck} label="10-Digit Reg. No." value={displayRegNo} mono />
            <DetailCell icon={Layers} label="Department" value={displayDepartment} />
            <DetailCell icon={Calendar} label="Academic Session" value={(isStudent && matchedStudent?.academicSession) || academicTerm} />

            {isStudent && (
              <>
                <DetailCell icon={BookOpen} label="Assigned Class" value={matchedStudent?.assignedClass || activeProfile?.assignedClass || 'Grade 10-A'} />
                <DetailCell icon={FileText} label="Class Roll Number" value={`#${matchedStudent?.rollNo || activeProfile?.rollNo || '01'}`} />
                <DetailCell icon={Award} label="Academic Standing" value={Number(matchedStudent?.gpa || 3.8) >= 3.5 ? 'Honors / Active' : 'Good Standing'} />
              </>
            )}

            {isTeacher && (
              <>
                <DetailCell
                  icon={BookOpen}
                  label="Subjects & Specialties"
                  value={
                    matchedTeacher?.subjects?.length
                      ? matchedTeacher.subjects.join(', ')
                      : matchedTeacher?.subject || activeProfile?.subject || displayDepartment
                  }
                />
                <DetailCell
                  icon={Layers}
                  label="Assigned Classes"
                  value={
                    matchedTeacher?.assignedClasses?.length
                      ? matchedTeacher.assignedClasses.join(', ')
                      : activeProfile?.assignedClass || 'Grade 10-A'
                  }
                />
                <DetailCell
                  icon={KeyRound}
                  label="Special Auth Code"
                  value={authUser?.specialCode || matchedTeacher?.specialCode || 'Issued by Admin'}
                  mono
                />
              </>
            )}

            {!isStudent && !isTeacher && (
              <>
                <DetailCell
                  icon={ShieldCheck}
                  label="Governance Role"
                  value={authUser?.isOwner ? 'Primary Institute Admin (Owner)' : (activeProfile?.role || 'Institute Administrator')}
                />
                <DetailCell
                  icon={KeyRound}
                  label="Special 6-Char Code (ABC-123)"
                  value={authUser?.specialCode || 'ADM-206'}
                  mono
                />
                <DetailCell
                  icon={Clock}
                  label="Last Authenticated"
                  value={authUser?.lastLoginAt ? new Date(authUser.lastLoginAt).toLocaleString() : 'Active Current Session'}
                />
              </>
            )}
          </div>
        </div>

        {/* Role Quick Actions / Subject Performance Panel */}
        <div className="stu-panel" style={{ padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 800, color: 'var(--slate-900)' }}>
            {isStudent ? 'My Personal Subject Performance' : isTeacher ? 'Teaching Quick Shortcuts' : 'Admin Governance Shortcuts'}
          </h2>

          {isStudent && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {studentMarksEntries.length === 0 ? (
                <div className="auth-helper-box">
                  Private subject grades will appear here once published by your subject teacher.
                </div>
              ) : (
                studentMarksEntries.map(([subjectName, score]) => (
                  <div
                    key={subjectName}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: '12px',
                      background: 'var(--slate-50)',
                      border: '1px solid var(--border-light)'
                    }}
                  >
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--slate-800)' }}>{subjectName}</span>
                    <span className="badge badge-blue" style={{ fontFamily: 'var(--font-mono)' }}>{String(score)}%</span>
                  </div>
                ))
              )}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate && onNavigate('students')}>
                <span>Open Full My Results</span>
              </button>
            </div>
          )}

          {isTeacher && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--slate-500)' }}>
                Manage student accounts, publish marksheets, and configure class schedules from your workspace.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate && onNavigate('resources')}>
                  <span>Open Teacher Controls</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('schedule')}>
                  <span>Manage Schedules</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('students')}>
                  <span>Students &amp; Results</span>
                </button>
              </div>
            </div>
          )}

          {!isStudent && !isTeacher && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--slate-500)' }}>
                Administer departments, faculty accounts, system limits, and institutional records.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate && onNavigate('governance')}>
                  <span>Open Governance &amp; Logs</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('teachers')}>
                  <span>Faculty Directory</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('courses')}>
                  <span>Courses &amp; Sections</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DetailCell({ icon: Icon, label, value, mono = false }) {
  return (
    <div
      style={{
        padding: '11px 13px',
        borderRadius: '14px',
        background: 'var(--slate-50)',
        border: '1px solid var(--border-light)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
        {Icon && <Icon size={12} style={{ color: 'var(--primary-500)' }} />}
        <span>{label}</span>
      </div>
      <div
        style={{
          fontSize: '13.5px',
          fontWeight: 700,
          color: 'var(--slate-900)',
          fontFamily: mono ? 'var(--font-mono)' : 'inherit',
          wordBreak: 'break-word'
        }}
      >
        {value || '—'}
      </div>
    </div>
  );
}
