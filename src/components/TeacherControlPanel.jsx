import React, { useState } from 'react';
import {
  UserPlus,
  Shield,
  FileText,
  Upload,
  CheckCircle2,
  Send,
  Calendar,
  Award,
  KeyRound,
  Lock
} from 'lucide-react';
import { createStudentAccount, verifyTeacherSubjectCode } from '../utils/authClient';
import { buildAcademicYearGroups } from '../utils/academicYears';

export default function TeacherControlPanel({
  teacherUser,
  onUpdateTeacherUser,
  students = [],
  departments = [],
  onAddDepartment,
  sections = [],
  academicSessions = [],
  onAddAcademicSession,
  selectedSession = 'Fall 2026',
  onSelectSession,
  studentSubmissions = [],
  onGradeSubmission,
  studentMarksheets = [],
  onUploadMarksheet,
  onToggleMarksheetVisibility,
  studentPermissions = {},
  onToggleStudentPermission,
  teacherRequests = [],
  onSubmitTeacherRequest,
  onNavigate,
  onStudentProvisioned,
  onLogActivity,
  showToast
}) {
  const [tab, setTab] = useState('students'); // 'students' | 'uploads' | 'sessions' | 'subject' | 'letters'
  const [newStudent, setNewStudent] = useState({
    name: '',
    regNo: '',
    email: '',
    department: teacherUser?.department || departments[0] || 'Computer Science',
    assignedClass: teacherUser?.assignedClass || 'Grade 10-A',
    session: selectedSession || 'Fall 2026',
    rollNo: '',
    password: ''
  });
  const [gradeInputs, setGradeInputs] = useState({});
  const [msForm, setMsForm] = useState({ studentName: '', studentRegNo: '', className: 'Grade 10-A', session: selectedSession || 'Fall 2026', summary: '' });
  const [subjectForm, setSubjectForm] = useState({
    name: teacherUser?.name || '',
    assignedClass: teacherUser?.assignedClass || 'Grade 10-A',
    subject: teacherUser?.department || 'Mathematics',
    authCodeOrAdmin: ''
  });
  const [letterForm, setLetterForm] = useState({ type: 'Leave / Schedule Request', subject: '', message: '' });

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    const res = await createStudentAccount(newStudent);
    if (res.ok && res.data?.success) {
      if (onStudentProvisioned && res.data.studentEntry) {
        onStudentProvisioned(res.data.studentEntry);
      }
      showToast(res.data.message);
      if (onLogActivity) onLogActivity('Teacher Created Student', newStudent.name, `Reg: ${res.data.user?.regNo} | Roll: ${res.data.user?.rollNo || newStudent.rollNo || 'Auto'} (${newStudent.assignedClass})`);
      setNewStudent({ ...newStudent, name: '', regNo: '', email: '', rollNo: '', password: '', documents: undefined });
    } else {
      showToast(res.data?.error || 'Could not create student account.');
    }
  };

  const handleSaveSubjectAndProfile = async (e) => {
    e.preventDefault();
    const currentSubj = (teacherUser?.department || '').trim().toLowerCase();
    const nextSubj = subjectForm.subject.trim().toLowerCase();
    if (currentSubj !== nextSubj) {
      const verifyRes = await verifyTeacherSubjectCode({ codeOrAdminName: subjectForm.authCodeOrAdmin });
      if (!verifyRes.ok || !verifyRes.data?.verified) {
        showToast(verifyRes.data?.error || 'Enter Admin Name or your Special Code to change subject.');
        return;
      }
    }
    if (onUpdateTeacherUser) {
      onUpdateTeacherUser({
        ...teacherUser,
        name: subjectForm.name.trim() || teacherUser.name,
        department: subjectForm.subject.trim() || teacherUser.department,
        assignedClass: subjectForm.assignedClass.trim() || teacherUser.assignedClass,
        role: `${subjectForm.subject.trim()} faculty · ${subjectForm.assignedClass.trim()}`
      });
    }
    if (onLogActivity) onLogActivity('Update Teacher Details / Subject', subjectForm.name, `Subject: ${subjectForm.subject}`);
    showToast('Teacher details updated!');
    setSubjectForm((prev) => ({ ...prev, authCodeOrAdmin: '' }));
  };

  const handleTeacherSendLetter = (e) => {
    e.preventDefault();
    if (!letterForm.subject.trim() || !letterForm.message.trim()) return;
    if (onSubmitTeacherRequest) {
      onSubmitTeacherRequest({
        id: `req_${Date.now()}`,
        teacherName: teacherUser?.name || 'Class Teacher',
        teacherEmail: teacherUser?.email || '',
        teacherRegNo: teacherUser?.regNo || 'TCH-LOCAL',
        type: letterForm.type,
        subject: letterForm.subject.trim(),
        message: letterForm.message.trim(),
        status: 'pending',
        createdAt: new Date().toISOString()
      });
    }
    if (onLogActivity) onLogActivity('Submit Letter to Admin', letterForm.subject, letterForm.type);
    setLetterForm({ ...letterForm, subject: '', message: '' });
    showToast('Letter / Request sent to Admin!');
  };

  const handleUploadMarksheet = (e) => {
    e.preventDefault();
    if (!msForm.studentName.trim() || !onUploadMarksheet) return;
    onUploadMarksheet({
      id: `ms_${Date.now()}`,
      studentName: msForm.studentName.trim(),
      studentRegNo: msForm.studentRegNo.trim() || 'STU-2026-0001',
      className: msForm.className,
      session: msForm.session,
      uploadedBy: teacherUser?.name || 'Teacher',
      role: 'Teacher',
      summary: msForm.summary.trim() || 'Completed Class Marksheet',
      releasedToStudent: true,
      uploadedAt: new Date().toISOString()
    });
    setMsForm({ ...msForm, studentName: '', studentRegNo: '', summary: '' });
    showToast('Marksheet uploaded & shown to student!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '32px' }}>
      <div className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Teacher Control Hub</h1>
          <p className="view-subtitle">
            Provision students, grant student permissions, grade uploads, manage sessions/classes, and request Admin approvals.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'students', label: 'Create Students & Permissions', icon: UserPlus },
          { id: 'uploads', label: `Student Uploads (${studentSubmissions.length}) & Marksheets`, icon: Upload },
          { id: 'sessions', label: 'Sessions, Classes & Schedule', icon: Calendar },
          { id: 'subject', label: 'Edit Profile / Change Subject', icon: KeyRound },
          { id: 'letters', label: `Letters to Admin (${teacherRequests.length})`, icon: Send }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.id)}
              style={{ gap: '6px' }}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. CREATE STUDENT + PERMISSIONS */}
      {tab === 'students' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          <form onSubmit={handleCreateStudent} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Create Student Login Account</h3>
            <input className="text-input" placeholder="Student Full Name" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} required />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="text-input" inputMode="numeric" maxLength={10} placeholder="Custom 10-Digit Reg No (auto if blank)" value={newStudent.regNo} onChange={(e) => setNewStudent({ ...newStudent, regNo: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
              <input className="text-input" type="email" placeholder="Student Email *" value={newStudent.email} onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="text-input" placeholder="Department" value={newStudent.department} onChange={(e) => setNewStudent({ ...newStudent, department: e.target.value })} />
              <input className="text-input" placeholder="Class (e.g. Grade 10-A)" value={newStudent.assignedClass} onChange={(e) => setNewStudent({ ...newStudent, assignedClass: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <input className="text-input" placeholder="Session" value={newStudent.session} onChange={(e) => setNewStudent({ ...newStudent, session: e.target.value })} />
              <input className="text-input" placeholder="Roll No." value={newStudent.rollNo} onChange={(e) => setNewStudent({ ...newStudent, rollNo: e.target.value })} />
              <input className="text-input" type="password" placeholder="Init Password" value={newStudent.password} onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label style={{ fontSize: '11.5px', color: 'var(--slate-600)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>Upload Aadhar Card (PDF / Image)</span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setNewStudent((prev) => ({
                        ...prev,
                        documents: {
                          ...(prev.documents || {}),
                          aadharCard: { name: file.name, dataUrl: String(reader.result || '') }
                        }
                      }));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              <label style={{ fontSize: '11.5px', color: 'var(--slate-600)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span>Upload Admit Card (PDF / Image)</span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setNewStudent((prev) => ({
                        ...prev,
                        documents: {
                          ...(prev.documents || {}),
                          admitCard: { name: file.name, dataUrl: String(reader.result || '') }
                        }
                      }));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Create Student Account (Random 10-Digit Reg No)</button>
          </form>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Shield size={15} /> <span>Student Portal Permissions (Required for Student Actions)</span>
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '280px', overflowY: 'auto' }}>
              {students.map((st) => {
                const perm = studentPermissions[st.id] || { canUpload: true, canEditUploads: true };
                return (
                  <div key={st.id} style={{ padding: '9px 12px', borderRadius: '9px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <div>
                      <strong style={{ fontSize: '13px' }}>{st.name}</strong>
                      <div style={{ fontSize: '11px', color: 'var(--slate-500)' }}>{st.section} · Reg: {st.regNo || st.id}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${perm.canUpload ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => onToggleStudentPermission && onToggleStudentPermission(st.id, 'canUpload')}
                      >
                        Upload: {perm.canUpload ? 'Allowed' : 'Locked'}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${perm.canEditUploads ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => onToggleStudentPermission && onToggleStudentPermission(st.id, 'canEditUploads')}
                      >
                        Edit: {perm.canEditUploads ? 'Allowed' : 'Locked'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. GRADE STUDENT UPLOADS & RELEASE MARKSHEETS */}
      {tab === 'uploads' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Items Uploaded by Students</h3>
            {studentSubmissions.length === 0 && <div style={{ fontSize: '13px', color: 'var(--slate-500)' }}>No student uploads yet.</div>}
            {studentSubmissions.map((sub) => (
              <div key={sub.id} style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{sub.title}</strong>
                  <span className={`badge ${sub.status === 'graded' ? 'badge-blue' : 'badge-purple'}`}>{sub.status}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
                  By {sub.studentName} ({sub.studentClass}) · {sub.type}: {sub.fileName || 'Attached Note'}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <input
                    type="number"
                    min="0"
                    max={sub.maxMarks || 100}
                    className="text-input"
                    style={{ width: '90px' }}
                    placeholder="Score"
                    value={gradeInputs[sub.id]?.score ?? sub.score ?? ''}
                    onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.id]: { ...gradeInputs[sub.id], score: e.target.value } })}
                  />
                  <input
                    className="text-input"
                    placeholder="Remarks for student"
                    value={gradeInputs[sub.id]?.remarks ?? sub.remarks ?? ''}
                    onChange={(e) => setGradeInputs({ ...gradeInputs, [sub.id]: { ...gradeInputs[sub.id], remarks: e.target.value } })}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const entry = gradeInputs[sub.id] || {};
                      if (onGradeSubmission) onGradeSubmission(sub.id, Number(entry.score ?? sub.score ?? 85), entry.remarks ?? sub.remarks ?? 'Checked');
                      showToast(`Scored ${sub.studentName}'s upload!`);
                    }}
                  >
                    <CheckCircle2 size={13} /> <span>Save</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Class Marksheets (Upload or Show to Student)</h3>
            <form onSubmit={handleUploadMarksheet} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="text-input" placeholder="Student Name" value={msForm.studentName} onChange={(e) => setMsForm({ ...msForm, studentName: e.target.value })} required />
              <input className="text-input" placeholder="Completed Class" value={msForm.className} onChange={(e) => setMsForm({ ...msForm, className: e.target.value })} />
              <input className="text-input" placeholder="Session" value={msForm.session} onChange={(e) => setMsForm({ ...msForm, session: e.target.value })} />
              <input className="text-input" placeholder="Result Summary / GPA" value={msForm.summary} onChange={(e) => setMsForm({ ...msForm, summary: e.target.value })} />
              <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>
                <Award size={13} /> <span>Upload &amp; Show Marksheet</span>
              </button>
            </form>
            {studentMarksheets.map((m) => (
              <div key={m.id} style={{ padding: '9px 12px', borderRadius: '9px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: '13px' }}>{m.studentName} — {m.className}</strong>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>{m.summary} · By {m.uploadedBy}</div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${m.releasedToStudent ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => onToggleMarksheetVisibility && onToggleMarksheetVisibility(m.id)}
                >
                  {m.releasedToStudent ? 'Shown to Student' : 'Hidden (Click to Show)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ACADEMIC YEARS & SESSIONS (SELECT ONLY — ADMIN MANAGES EDITING) */}
      {tab === 'sessions' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Select Academic Year / Session</h3>
            <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
              Teachers and Students can select an Academic Year (`2026-27`–`2050-51` &amp; 50-year reverse). Adding or editing sessions is restricted to Admin.
            </div>
            <select
              className="select-input"
              value={selectedSession}
              onChange={(e) => onSelectSession && onSelectSession(e.target.value)}
            >
              {academicSessions.map((ses) => (
                <option key={ses} value={ses}>{ses}</option>
              ))}
              {buildAcademicYearGroups().forwardYears.slice(0, 25).map((yr) => (
                !academicSessions.includes(yr) ? <option key={yr} value={yr}>{yr}</option> : null
              ))}
              {buildAcademicYearGroups().reverseYears.map((yr) => (
                !academicSessions.includes(yr) ? <option key={yr} value={yr}>{yr}</option> : null
              ))}
            </select>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('schedule')}>
              <Calendar size={14} /> <span>Open Class Schedule for {selectedSession}</span>
            </button>
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Departments &amp; Classes (View Only)</h3>
            <div style={{ fontSize: '12.5px', color: 'var(--slate-600)' }}>
              Adding or editing Departments, Classes, and Subjects belongs to Admin Governance.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {departments.map((d) => (
                <span key={d} className="badge badge-purple">{d}</span>
              ))}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
              Total Active Sections: <strong>{sections.length}</strong>
            </div>
          </div>
        </div>
      )}

      {/* 4. EDIT TEACHER DETAILS & SUBJECT CHANGE WITH ADMIN NAME OR SPECIAL CODE */}
      {tab === 'subject' && (
        <form onSubmit={handleSaveSubjectAndProfile} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', maxWidth: '720px' }}>
          <h3 style={{ gridColumn: '1 / -1', margin: 0, fontSize: '15px', fontWeight: 700 }}>Edit Teacher Profile &amp; Subject Authorization</h3>
          <div>
            <label className="field-label">Full Name</label>
            <input className="text-input" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} />
          </div>
          <div>
            <label className="field-label">Assigned Class</label>
            <input className="text-input" value={subjectForm.assignedClass} onChange={(e) => setSubjectForm({ ...subjectForm, assignedClass: e.target.value })} />
          </div>
          <div>
            <label className="field-label">Subject / Department</label>
            <input className="text-input" value={subjectForm.subject} onChange={(e) => setSubjectForm({ ...subjectForm, subject: e.target.value })} />
          </div>
          <div>
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Lock size={12} /> <span>Admin Name or Teacher Special Code (Required if changing Subject)</span>
            </label>
            <input className="text-input" placeholder="Enter Admin Name or TC-XXXXXX" value={subjectForm.authCodeOrAdmin} onChange={(e) => setSubjectForm({ ...subjectForm, authCodeOrAdmin: e.target.value })} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="btn btn-primary btn-sm">Verify &amp; Save Teacher Details</button>
          </div>
        </form>
      )}

      {/* 5. SUBMIT LETTERS / REQUESTS TO ADMIN */}
      {tab === 'letters' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <form onSubmit={handleTeacherSendLetter} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Send Letter / Request to Admin</h3>
            <select className="select-input" value={letterForm.type} onChange={(e) => setLetterForm({ ...letterForm, type: e.target.value })}>
              <option value="Leave / Schedule Request">Leave / Schedule Request</option>
              <option value="Subject / Class Change Request">Subject / Class Change Request</option>
              <option value="Student Capacity Increase Request">Student Capacity Increase Request</option>
              <option value="Official Letter">Official Letter</option>
            </select>
            <input className="text-input" placeholder="Request Subject" value={letterForm.subject} onChange={(e) => setLetterForm({ ...letterForm, subject: e.target.value })} required />
            <textarea className="text-input" rows={4} placeholder="Write full letter or request to Admin..." value={letterForm.message} onChange={(e) => setLetterForm({ ...letterForm, message: e.target.value })} required />
            <button type="submit" className="btn btn-primary btn-sm">
              <Send size={13} /> <span>Submit to Admin</span>
            </button>
          </form>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Sent Letters &amp; Admin Decision</h3>
            {teacherRequests.map((r) => (
              <div key={r.id} style={{ padding: '10px 12px', borderRadius: '9px', background: 'var(--slate-50)', border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{r.subject}</strong>
                  <span className={`badge ${r.status === 'accepted' ? 'badge-active' : r.status === 'rejected' ? 'badge-inactive' : 'badge-draft'}`}>{r.status}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--slate-600)', marginTop: '3px' }}>{r.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
