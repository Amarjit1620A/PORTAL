import React, { useState, useMemo, useEffect } from 'react';
import './StudentHubView.css';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Calculator,
  Sparkles,
  Upload,
  ShieldCheck,
  Search,
  Bell
} from 'lucide-react';
import { encryptLocalJson, decryptLocalJson } from '../utils/clientVaultCrypto';
import { updateStudentClassAndSubjects } from '../utils/authClient';

const DEFAULT_ASSIGNMENTS = [
  { id: 'asg-1', subject: 'Mathematics', title: 'Quadratic Calculus Problem Set #4', due: '10 Oct 2026', maxMarks: 25, status: 'pending' },
  { id: 'asg-2', subject: 'Physics', title: 'Optics & Wave Lab Report', due: '12 Oct 2026', maxMarks: 30, status: 'submitted', submittedAt: '05 Oct' },
  { id: 'asg-3', subject: 'Computer Science', title: 'Binary Search Tree Lab Implementation', due: '14 Oct 2026', maxMarks: 40, status: 'pending' },
  { id: 'asg-4', subject: 'English', title: 'Analytical Essay: Modern Literature', due: '02 Oct 2026', maxMarks: 20, status: 'graded', grade: '19/20' }
];

const DEFAULT_MATERIALS = [
  { id: 'mat-1', subject: 'Mathematics', title: 'Unit 3: Derivatives & Integrals Handbook', type: 'PDF Notes', size: '2.4 MB', updated: '2d ago' },
  { id: 'mat-2', subject: 'Physics', title: 'Solved Midterm Question Bank (2022–2025)', type: 'Past Papers', size: '1.8 MB', updated: '5d ago' },
  { id: 'mat-3', subject: 'Computer Science', title: 'Data Structures & Recursion Cheat Sheet', type: 'Quick Guide', size: '940 KB', updated: '1w ago' },
  { id: 'mat-4', subject: 'Chemistry', title: 'Organic Reaction Mechanisms Summary', type: 'Revision Sheet', size: '1.5 MB', updated: '3d ago' }
];

const DEFAULT_EXAMS = [
  { id: 'ex-1', subject: 'Mathematics Midterm', date: '12 Oct 2026', time: '09:30 AM – 12:00 PM', hall: 'Hall B · Seat 14' },
  { id: 'ex-2', subject: 'Physics Practical & Theory', date: '15 Oct 2026', time: '10:00 AM – 12:30 PM', hall: 'Lab 3 · Station 06' },
  { id: 'ex-3', subject: 'Computer Science Evaluation', date: '18 Oct 2026', time: '01:30 PM – 03:30 PM', hall: 'CS Lab 1 · PC 12' }
];

export default function StudentHubView({
  initialSection = 'all',
  branding = { name: 'GLOBAL', tagline: 'IALSD' },
  academicTerm = 'Fall 2026',
  studentUser,
  students = [],
  courses = [],
  sections = [],
  announcements = [],
  upcomingNotice = '',
  studentSubmissions = [],
  onUploadStudentItem,
  onEditStudentItem,
  studentMarksheets = [],
  studentPermissions = {},
  onStudentClassUp,
  onNavigate,
  showToast
}) {
  const [activeTab, setActiveTab] = useState(
    initialSection === 'attendance' ? 'attendance' : initialSection === 'resources' ? 'resources' : 'overview'
  );
  const [resourceSearch, setResourceSearch] = useState('');
  const [targetFinalScore, setTargetFinalScore] = useState(90);
  const [uploadForm, setUploadForm] = useState({ title: '', type: 'Assignment', fileName: '' });
  const [editingSubId, setEditingSubId] = useState(null);
  const [editSubTitle, setEditSubTitle] = useState('');

  const [assignments, setAssignments] = useState(() =>
    decryptLocalJson('portal_student_assignments_enc_v1', DEFAULT_ASSIGNMENTS)
  );

  useEffect(() => {
    if (initialSection === 'attendance') setActiveTab('attendance');
    else if (initialSection === 'resources') setActiveTab('resources');
    else setActiveTab('overview');
  }, [initialSection]);

  useEffect(() => {
    encryptLocalJson('portal_student_assignments_enc_v1', assignments);
  }, [assignments]);

  // Match logged-in registered student record strictly (never fall back to unrelated students)
  const matchedStudent = useMemo(() => {
    if (!students.length) return null;
    const uReg = (studentUser?.regNo || '').trim().toLowerCase();
    const uEmail = (studentUser?.email || '').trim().toLowerCase();
    const uname = (studentUser?.name || '').trim().toLowerCase();
    return (
      students.find((s) => uReg && String(s.regNo || s.id || '').trim().toLowerCase() === uReg) ||
      students.find((s) => uEmail && String(s.email || '').trim().toLowerCase() === uEmail) ||
      students.find((s) => uname && s.name?.toLowerCase() === uname) ||
      null
    );
  }, [students, studentUser]);

  const studentName = studentUser?.name || matchedStudent?.name || 'Student';
  const studentId = matchedStudent?.id || 'UNREGISTERED';
  const studentRegNo = studentUser?.regNo || matchedStudent?.regNo || '';
  const isRegisteredStudent = Boolean(
    matchedStudent &&
      /^\d{10}$/.test(String(studentRegNo).trim()) &&
      matchedStudent.onAttendanceSheet !== false
  );
  const studentSection = studentUser?.assignedClass || matchedStudent?.section || 'Grade 10-A';

  const classUpOptions = useMemo(() => {
    const base = sections.map((s) => s.name || s.section).filter(Boolean);
    const higherDefaults = ['Class 5-A', 'Class 5-B', 'Class 5-C', 'Class 6-A', 'Class 6-B', 'Class 6-C', 'Class 7-A', 'Class 7-B', 'Class 7-C', 'Class 8-A', 'Class 8-B', 'Class 8-C', 'Class 9-A', 'Class 9-B', 'Class 9-C', 'Class 10-A', 'Class 10-B', 'Class 10-C'];
    return Array.from(new Set([studentSection, ...base, ...higherDefaults].filter(Boolean)));
  }, [sections, studentSection]);

  const selectableCourses = useMemo(
    () => (courses.length > 0 ? courses : []),
    [courses]
  );

  const [classUpTarget, setClassUpTarget] = useState(studentSection);
  const [selectedSubjects, setSelectedSubjects] = useState(() => {
    const initial = studentUser?.selectedSubjects || matchedStudent?.selectedSubjects;
    if (Array.isArray(initial) && initial.length > 0) return initial;
    return courses.filter((c) => c.status === 'Active').slice(0, 4).map((c) => c.code || c.name);
  });
  const [savingClassUp, setSavingClassUp] = useState(false);

  useEffect(() => {
    setClassUpTarget(studentSection);
  }, [studentSection]);

  const toggleSelfSubject = (subjCode) => {
    setSelectedSubjects((prev) =>
      prev.includes(subjCode) ? prev.filter((s) => s !== subjCode) : [...prev, subjCode]
    );
  };

  const handleClassUpSubmit = async (e) => {
    e.preventDefault();
    if (!classUpTarget) {
      if (showToast) showToast('Select a class to advance to.');
      return;
    }
    if (selectedSubjects.length === 0) {
      if (showToast) showToast('Choose at least one subject for your promoted class.');
      return;
    }
    setSavingClassUp(true);
    try {
      const res = await updateStudentClassAndSubjects({ nextClass: classUpTarget, selectedSubjects });
      if (res.ok && res.data?.success) {
        if (onStudentClassUp) onStudentClassUp(classUpTarget, selectedSubjects);
        if (showToast) showToast(res.data.message || `Advanced to ${classUpTarget} with ${selectedSubjects.length} subjects.`);
      } else {
        // Fallback local update in demo/preview mode
        if (onStudentClassUp) onStudentClassUp(classUpTarget, selectedSubjects);
        if (showToast) showToast(res.data?.error || `Updated class to ${classUpTarget} with ${selectedSubjects.length} selected subjects.`);
      }
    } finally {
      setSavingClassUp(false);
    }
  };
  const perm = studentPermissions[studentId] || studentPermissions[studentRegNo] || { canUpload: true, canEditUploads: true };
  const mySubmissions = studentSubmissions.filter(
    (s) => s.studentId === studentId || s.studentRegNo === studentRegNo || (s.studentName || '').toLowerCase() === studentName.toLowerCase()
  );
  const myMarksheets = studentMarksheets.filter(
    (m) =>
      m.releasedToStudent &&
      (!m.studentName || m.studentName.toLowerCase() === studentName.toLowerCase() || m.studentRegNo === studentRegNo)
  );
  const attendancePct = matchedStudent?.attendance ?? 92;
  const currentScore = matchedStudent?.score ?? 88;
  const gpa = ((currentScore / 100) * 4).toFixed(2);
  const completedCount = assignments.filter((a) => a.status !== 'pending').length;

  // Dynamic subject attendance breakdown derived cleanly
  const subjectAttendance = useMemo(() => {
    const activeCourses = courses.filter((c) => c.status === 'Active').slice(0, 5);
    return activeCourses.map((c, idx) => {
      const pct = Math.max(68, Math.min(99, attendancePct + ((idx % 3) - 1) * 4));
      return { id: c.id, name: c.name, code: c.code, pct };
    });
  }, [courses, attendancePct]);

  // GPA Target Projection (60% current internal + 40% upcoming final)
  const projectedScore = Math.round(currentScore * 0.6 + targetFinalScore * 0.4);
  const projectedGpa = ((projectedScore / 100) * 4).toFixed(2);

  const handleToggleSubmitAssignment = (id) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== id || a.status === 'graded') return a;
        const nextStatus = a.status === 'pending' ? 'submitted' : 'pending';
        return {
          ...a,
          status: nextStatus,
          submittedAt: nextStatus === 'submitted' ? 'Just now' : undefined
        };
      })
    );
    if (showToast) showToast('Assignment submission status updated!');
  };

  const handleDownloadNote = (item) => {
    const content = [
      `${branding.name} ${branding.tagline} — Study Vault`,
      `Title: ${item.title}`,
      `Subject: ${item.subject} (${item.type})`,
      `Term: ${academicTerm}`,
      `Student: ${studentName} (${studentId})`,
      '',
      'Summary Sheet:',
      '- Key concepts, solved examples, and midterm revision checkpoints.',
      '- Prepare formulas & lab observations ahead of schedule.'
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.subject.replace(/\s+/g, '_')}_Notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (showToast) showToast(`Downloaded ${item.title}`);
  };

  const handlePrintAdmitCard = () => {
    if (!isRegisteredStudent) {
      if (showToast) showToast('Registration required: Ask your Teacher to register you before downloading an Admit Card.');
      return;
    }
    const content = [
      `========================================`,
      `   ${branding.name} ${branding.tagline} - EXAM ADMIT CARD`,
      `========================================`,
      `Student Name : ${studentName}`,
      `Roll / ID    : ${studentId}`,
      `Class/Section: ${studentSection}`,
      `Academic Term: ${academicTerm}`,
      `Attendance   : ${attendancePct}% (${attendancePct >= 75 ? 'ELIGIBLE' : 'LOW'})`,
      `----------------------------------------`,
      `EXAM SCHEDULE:`,
      ...DEFAULT_EXAMS.map((ex) => `- ${ex.date} | ${ex.time} | ${ex.subject} (${ex.hall})`),
      `========================================`
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${studentName.replace(/\s+/g, '_')}_Admit_Card.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (showToast) showToast('Downloaded Exam Admit & Hall Ticket!');
  };

  const filteredMaterials = DEFAULT_MATERIALS.filter(
    (m) =>
      !resourceSearch.trim() ||
      m.title.toLowerCase().includes(resourceSearch.toLowerCase()) ||
      m.subject.toLowerCase().includes(resourceSearch.toLowerCase())
  );

  const ringOffset = 251 - (251 * Math.min(100, attendancePct)) / 100;

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    if (!perm.canUpload) {
      if (showToast) showToast('Teacher permission is required before uploading items.');
      return;
    }
    if (!uploadForm.title.trim()) return;
    if (onUploadStudentItem) {
      onUploadStudentItem({
        id: `sub_${Date.now()}`,
        studentId,
        studentRegNo,
        studentName,
        studentClass: studentSection,
        title: uploadForm.title.trim(),
        type: uploadForm.type,
        fileName: uploadForm.fileName.trim() || 'student_upload.pdf',
        maxMarks: 100,
        status: 'submitted',
        submittedAt: new Date().toISOString()
      });
    }
    setUploadForm({ title: '', type: 'Assignment', fileName: '' });
    if (showToast) showToast('Uploaded assignment/note for Teacher review!');
  };

  const handleDownloadMarksheet = (ms) => {
    const text = [
      `${branding.name} ${branding.tagline} — OFFICIAL MARKSHEET`,
      `Student: ${ms.studentName} (${ms.studentRegNo})`,
      `Completed Class: ${ms.className} | Session: ${ms.session}`,
      `Result Summary: ${ms.summary}`,
      `Uploaded by: ${ms.uploadedBy} (${ms.role})`
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ms.studentName.replace(/\s+/g, '_')}_${ms.className.replace(/\s+/g, '_')}_Marksheet.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (showToast) showToast('Downloaded official marksheet!');
  };

  return (
    <div className="student-hub-layout">
      {/* Top Hero + Digital Student ID */}
      <div className="stu-hero-grid">
        <div className="stu-welcome-banner stu-anim-card stu-delay-1">
          <div className="stu-welcome-top">
            <div>
              <h1 className="stu-welcome-title">Welcome back, {studentName.split(' ')[0]}</h1>
              <p className="stu-welcome-sub">
                {studentSection} · {academicTerm} · {upcomingNotice || 'All classes running on regular schedule.'}
              </p>
            </div>
            {onNavigate && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('students')}>
                  <Award size={14} />
                  <span>My Marks</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const doc = matchedStudent?.documents?.aadharCard;
                    if (doc?.dataUrl) {
                      const a = document.createElement('a');
                      a.href = doc.dataUrl;
                      a.download = doc.name || `${studentName.replace(/\s+/g, '_')}_Aadhar_Card.pdf`;
                      a.click();
                      if (showToast) showToast('Downloaded Aadhar Card!');
                    } else {
                      const blob = new Blob([`${branding.name} ${branding.tagline}\nStudent ID / Aadhar Record\nName: ${studentName}\nReg No: ${studentRegNo}\nClass: ${studentSection}`], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${studentName.replace(/\s+/g, '_')}_Aadhar_Record.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                      if (showToast) showToast('Downloaded Aadhar Record!');
                    }
                  }}
                >
                  <Download size={14} />
                  <span>Aadhar Card</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const doc = matchedStudent?.documents?.admitCard;
                    if (doc?.dataUrl) {
                      const a = document.createElement('a');
                      a.href = doc.dataUrl;
                      a.download = doc.name || `${studentName.replace(/\s+/g, '_')}_Admit_Card.pdf`;
                      a.click();
                      if (showToast) showToast('Downloaded uploaded Admit Card!');
                    } else {
                      handlePrintAdmitCard();
                    }
                  }}
                >
                  <Download size={14} />
                  <span>Admit Card</span>
                </button>
              </div>
            )}
          </div>

          <div className="stu-kpi-strip">
            <div className="stu-kpi-tile">
              <div className="stu-kpi-label">Cumulative GPA</div>
              <div className="stu-kpi-val">{gpa} / 4.0</div>
            </div>
            <div className="stu-kpi-tile">
              <div className="stu-kpi-label">Overall Score</div>
              <div className="stu-kpi-val">{currentScore}%</div>
            </div>
            <div className="stu-kpi-tile">
              <div className="stu-kpi-label">Attendance</div>
              <div className="stu-kpi-val" style={{ color: attendancePct >= 75 ? '#10b981' : '#ef4444' }}>
                {attendancePct}%
              </div>
            </div>
            <div className="stu-kpi-tile">
              <div className="stu-kpi-label">Assignments</div>
              <div className="stu-kpi-val">{completedCount}/{assignments.length} Done</div>
            </div>
          </div>
        </div>

        {/* Digital ID Card */}
        <div className="stu-id-card stu-anim-card stu-delay-2">
          <div className="stu-id-head">
            <span className="stu-id-chip">{branding.name} · DIGITAL ID</span>
            <span className="stu-id-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={12} /> Verified
            </span>
          </div>
          <div className="stu-id-profile">
            <div className="stu-id-avatar">
              {matchedStudent?.photo ? (
                <img src={matchedStudent.photo} alt={studentName} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              ) : (
                (studentUser?.initials || 'ST')
              )}
            </div>
            <div>
              <div style={{ fontSize: '17px', fontWeight: 800 }}>{studentName}</div>
              <div style={{ fontSize: '12px', opacity: 0.85 }}>{studentSection} · ID: {studentId}</div>
            </div>
          </div>
          <div className="stu-id-meta">
            <span>Term: {academicTerm}</span>
            <span>Exam Status: {attendancePct >= 75 ? 'Eligible' : 'Review Required'}</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div className="stu-tabs-bar stu-anim-card stu-delay-2">
        {[
          { id: 'overview', label: 'All Student Tools', icon: Sparkles },
          { id: 'resources', label: `Assignments & Notes (${assignments.length})`, icon: BookOpen },
          { id: 'attendance', label: 'Attendance & Exam Routine', icon: Calendar },
          { id: 'calculator', label: 'GPA Target Calculator', icon: Calculator }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`stu-tab-pill ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Assignments + Study Notes + Student Permission Uploads & Marksheets */}
      {(activeTab === 'overview' || activeTab === 'resources') && (
        <div className="stu-content-grid">
          {/* Class Up & Independent Subject Selection */}
          <div className="stu-panel stu-anim-card stu-delay-3">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <GraduationCap size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Class Up &amp; Self Subject Selection</span>
              </h2>
              <span className="badge badge-blue">Class: {studentSection}</span>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '12.5px', color: 'var(--slate-500)' }}>
              When advancing to a higher class, choose your promoted class and pick your own subjects. Updates sync directly to your Teacher&apos;s Students Details &amp; Attendance Sheet.
            </p>
            <form onSubmit={handleClassUpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center' }}>
                <select
                  className="select-input"
                  value={classUpTarget}
                  onChange={(e) => setClassUpTarget(e.target.value)}
                  aria-label="Promoted or Target Class"
                >
                  {classUpOptions.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingClassUp}>
                  <CheckCircle2 size={13} />
                  <span>{savingClassUp ? 'Saving...' : 'Confirm Class & Subjects'}</span>
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {selectableCourses.map((c) => {
                  const key = c.code || c.name || c.id;
                  const checked = selectedSubjects.includes(key);
                  return (
                    <button
                      key={c.id || key}
                      type="button"
                      onClick={() => toggleSelfSubject(key)}
                      className={`badge ${checked ? 'badge-active' : 'badge-archived'}`}
                      style={{
                        cursor: 'pointer',
                        border: checked ? '1px solid var(--primary-500)' : '1px solid var(--border-light)',
                        padding: '6px 10px',
                        fontSize: '11.5px',
                        fontWeight: 600
                      }}
                    >
                      {checked ? '✓ ' : '+ '}
                      {c.code ? `${c.code} · ` : ''}{c.name || c.title}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>
                Selected ({selectedSubjects.length}): <strong>{selectedSubjects.join(', ') || 'None selected'}</strong>
              </div>
            </form>
          </div>

          {/* Upload Assignment / Notes (Gated by Teacher Permission) & Graded Submissions */}
          <div className="stu-panel stu-anim-card stu-delay-3">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <Upload size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Upload Assignments &amp; Notes</span>
              </h2>
              <span className={`badge ${perm.canUpload ? 'badge-active' : 'badge-inactive'}`}>
                {perm.canUpload ? 'Teacher Permitted' : 'Teacher Permission Required'}
              </span>
            </div>

            <form onSubmit={handleUploadSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                className="text-input"
                placeholder="Assignment / Note title"
                value={uploadForm.title}
                onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                disabled={!perm.canUpload}
                required
              />
              <select
                className="select-input"
                value={uploadForm.type}
                onChange={(e) => setUploadForm({ ...uploadForm, type: e.target.value })}
                disabled={!perm.canUpload}
              >
                <option value="Assignment">Assignment</option>
                <option value="Note">Study Note</option>
              </select>
              <input
                className="text-input"
                placeholder="File / Document name (e.g. Lab4.pdf)"
                value={uploadForm.fileName}
                onChange={(e) => setUploadForm({ ...uploadForm, fileName: e.target.value })}
                disabled={!perm.canUpload}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={!perm.canUpload}>
                <Upload size={13} /> <span>Upload Item</span>
              </button>
            </form>

            {mySubmissions.length > 0 && (
              <div className="stu-list">
                {mySubmissions.map((sub) => (
                  <div key={sub.id} className="stu-row-card">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {editingSubId === sub.id ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input className="text-input" value={editSubTitle} onChange={(e) => setEditSubTitle(e.target.value)} />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              if (onEditStudentItem) onEditStudentItem(sub.id, editSubTitle);
                              setEditingSubId(null);
                            }}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <>
                          <div style={{ fontSize: '13px', fontWeight: 700 }}>{sub.title}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>
                            {sub.type}: {sub.fileName} {sub.status === 'graded' ? `· Score: ${sub.score}/${sub.maxMarks} (${sub.remarks})` : '· Waiting for Teacher review'}
                          </div>
                        </>
                      )}
                    </div>
                    {sub.status === 'graded' ? (
                      <span className="badge badge-blue">Score {sub.score}%</span>
                    ) : perm.canEditUploads && editingSubId !== sub.id ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingSubId(sub.id);
                          setEditSubTitle(sub.title);
                        }}
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {/* Download Completed Class Marksheets Uploaded by Admin/Teacher & Shown by Teacher */}
            {myMarksheets.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <strong style={{ fontSize: '13px' }}>Official Marksheets (Completed Classes)</strong>
                {myMarksheets.map((ms) => (
                  <div key={ms.id} className="stu-row-card">
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700 }}>{ms.className} ({ms.session})</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>{ms.summary} · By {ms.uploadedBy}</div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleDownloadMarksheet(ms)}>
                      <Download size={13} /> <span>Marksheet</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assignments Tracker */}
          <div className="stu-panel stu-anim-card stu-delay-3">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <FileText size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Homework &amp; Assignments</span>
              </h2>
              <span className="badge badge-purple">{completedCount}/{assignments.length} Completed</span>
            </div>
            <div className="stu-list">
              {assignments.map((asg) => (
                <div key={asg.id} className="stu-row-card">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--slate-900)' }}>{asg.title}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '2px' }}>
                      {asg.subject} · Due {asg.due} · {asg.maxMarks} pts
                      {asg.grade ? ` · Score: ${asg.grade}` : ''}
                    </div>
                  </div>
                  {asg.status === 'graded' ? (
                    <span className="badge badge-blue">Graded {asg.grade}</span>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-sm ${asg.status === 'submitted' ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => handleToggleSubmitAssignment(asg.id)}
                    >
                      {asg.status === 'submitted' ? <CheckCircle2 size={13} /> : <Upload size={13} />}
                      <span>{asg.status === 'submitted' ? 'Submitted' : 'Submit'}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Study Vault */}
          <div className="stu-panel stu-anim-card stu-delay-4">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <BookOpen size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Study Vault &amp; Notes</span>
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--slate-50)', padding: '4px 10px', borderRadius: '999px', border: '1px solid var(--border-light)' }}>
                <Search size={13} style={{ color: 'var(--slate-400)' }} />
                <input
                  type="text"
                  value={resourceSearch}
                  onChange={(e) => setResourceSearch(e.target.value)}
                  placeholder="Filter notes..."
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '12px', width: '110px', color: 'var(--slate-800)' }}
                />
              </div>
            </div>
            <div className="stu-list">
              {filteredMaterials.map((mat) => (
                <div key={mat.id} className="stu-row-card">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--slate-900)' }}>{mat.title}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '2px' }}>
                      {mat.subject} · {mat.type} · {mat.size} · {mat.updated}
                    </div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDownloadNote(mat)}>
                    <Download size={13} />
                    <span>Save</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Attendance + Exam Routine */}
      {(activeTab === 'overview' || activeTab === 'attendance') && (
        <div className="stu-content-grid">
          <div className="stu-panel stu-anim-card stu-delay-3">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <GraduationCap size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Subject Attendance Tracker</span>
              </h2>
              <span className={`badge ${attendancePct >= 75 ? 'badge-active' : 'badge-draft'}`}>
                {attendancePct >= 75 ? '75%+ Eligible' : 'Below 75%'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="stu-ring-wrap">
                <svg className="stu-ring-svg" width="92" height="92" viewBox="0 0 92 92">
                  <circle cx="46" cy="46" r="40" fill="none" stroke="var(--slate-200)" strokeWidth="8" />
                  <circle
                    className="ring-progress"
                    cx="46"
                    cy="46"
                    r="40"
                    fill="none"
                    stroke="var(--primary-600)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray="251"
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 46 46)"
                  />
                </svg>
                <span style={{ position: 'absolute', fontWeight: 800, fontSize: '16px', color: 'var(--slate-900)' }}>
                  {attendancePct}%
                </span>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {subjectAttendance.map((sub) => (
                  <div key={sub.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600 }}>
                      <span>{sub.name}</span>
                      <span>{sub.pct}%</span>
                    </div>
                    <div className="stu-bar-track">
                      <div className="stu-bar-fill" style={{ width: `${sub.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Exam Routine & Campus Notices */}
          <div className="stu-panel stu-anim-card stu-delay-4">
            <div className="stu-panel-head">
              <h2 className="stu-panel-title">
                <Clock size={16} style={{ color: 'var(--primary-600)' }} />
                <span>Upcoming Exams &amp; Notices</span>
              </h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handlePrintAdmitCard}>
                <Download size={13} />
                <span>Hall Ticket</span>
              </button>
            </div>
            <div className="stu-list">
              {DEFAULT_EXAMS.map((ex) => (
                <div key={ex.id} className="stu-row-card">
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--slate-900)' }}>{ex.subject}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>{ex.date} · {ex.time}</div>
                  </div>
                  <span className="badge badge-purple">{ex.hall}</span>
                </div>
              ))}
              {announcements.slice(0, 2).map((ann) => (
                <div key={ann.id} className="stu-row-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Bell size={14} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>{ann.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--slate-500)' }}>{ann.date} · {ann.author}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GPA Target Calculator */}
      {(activeTab === 'overview' || activeTab === 'calculator') && (
        <div className="stu-panel stu-anim-card stu-delay-4">
          <div className="stu-panel-head">
            <h2 className="stu-panel-title">
              <Calculator size={16} style={{ color: 'var(--primary-600)' }} />
              <span>Final Exam GPA Predictor</span>
            </h2>
            <span className="badge badge-blue">Projected: {projectedScore}% ({projectedGpa} GPA)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '220px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 600, marginBottom: '6px' }}>
                <span>Target Final Exam Score:</span>
                <strong>{targetFinalScore}%</strong>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                value={targetFinalScore}
                onChange={(e) => setTargetFinalScore(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary-600)', cursor: 'pointer' }}
              />
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--slate-600)' }}>
              With current average <strong>{currentScore}%</strong> (60% weight) + final target <strong>{targetFinalScore}%</strong> (40% weight), final term grade projects to <strong>{projectedScore}%</strong>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
