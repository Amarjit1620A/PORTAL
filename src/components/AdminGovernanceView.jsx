import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  FileText,
  History,
  Sliders,
  CheckCircle2,
  XCircle,
  KeyRound,
  Ban,
  Trash2,
  UserPlus,
  Award,
  Search,
  Download,
  Wifi,
  RefreshCw
} from 'lucide-react';
import {
  fetchAdminUsers,
  fetchNetworkDevices,
  createTeacherAccount,
  updateTeacherByAdmin,
  toggleManagedUserStatus,
  resetTeacherPasswordByAdmin,
  deleteManagedUser
} from '../utils/authClient';

export default function AdminGovernanceView({
  courses = [],
  sections = [],
  students = [],
  teachers = [],
  departments = [],
  academicSessions = ['Fall 2026', 'Spring 2027 (Future)', 'Academic Year 2026-27'],
  onAddAcademicSession,
  onRemoveAcademicSession,
  onAddClass,
  onAddSubjectCourse,
  onAssignCourseTeacher,
  systemLimits = { maxAdmins: 30, maxTeachers: 160, maxStudentsPerSubjectSession: 1600, maxStudentsPerClass: 1600, customClassCapacities: {} },
  onUpdateSystemLimits,
  mentorAssignments = {},
  onAssignMentor,
  teacherRequests = [],
  onReviewTeacherRequest,
  activityLogs = [],
  studentMarksheets = [],
  onUploadMarksheet,
  adminUser,
  onLogActivity,
  showToast
}) {
  const [newGovSession, setNewGovSession] = useState('');
  const [newGovClass, setNewGovClass] = useState('');
  const [newGovRoom, setNewGovRoom] = useState('');
  const [newGovSubject, setNewGovSubject] = useState({
    name: '',
    code: '',
    department: departments[0] || 'Computer Science',
    teacher: '',
    credits: 4
  });
  const [subTab, setSubTab] = useState('teachers'); // 'teachers' | 'requests' | 'classes' | 'marksheets' | 'logs'
  const [accounts, setAccounts] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [editTeacherForm, setEditTeacherForm] = useState({
    name: '',
    department: '',
    assignedClass: '',
    subject: '',
    specialCode: ''
  });
  const [newTeacherForm, setNewTeacherForm] = useState({
    name: '',
    regNo: '',
    email: '',
    department: departments[0] || 'Mathematics',
    assignedClass: 'Grade 10-A',
    subject: 'Mathematics',
    password: ''
  });
  const [sessionFilter, setSessionFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [logSearch, setLogSearch] = useState('');
  const [msForm, setMsForm] = useState({ studentName: '', studentRegNo: '', className: 'Grade 10-A', session: 'Fall 2026', summary: '' });
  const [networkInfo, setNetworkInfo] = useState({ lanUrls: [], devices: [] });

  const loadNetworkDevices = useCallback(async () => {
    try {
      const res = await fetchNetworkDevices();
      if (res.ok && res.data?.success) {
        setNetworkInfo({
          lanUrls: res.data.lanUrls || [],
          devices: res.data.devices || []
        });
      }
    } catch {
      // ignore offline
    }
  }, []);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await fetchAdminUsers();
      if (res.ok && res.data?.success) {
        setAccounts(res.data.users || []);
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    loadAccounts();
    loadNetworkDevices();
  }, [loadAccounts, loadNetworkDevices]);

  const teacherAccounts = accounts.filter((u) => u.role === 'Teacher');
  const selectedTeacher = teacherAccounts.find((t) => t.id === selectedTeacherId) || teacherAccounts[0] || null;

  useEffect(() => {
    if (selectedTeacher) {
      setEditTeacherForm({
        name: selectedTeacher.name || '',
        department: selectedTeacher.department || '',
        assignedClass: selectedTeacher.assignedClass || '',
        subject: selectedTeacher.subject || '',
        specialCode: selectedTeacher.specialCode || ''
      });
    }
  }, [selectedTeacher]);

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    const res = await createTeacherAccount(newTeacherForm);
    if (res.ok && res.data?.success) {
      showToast(res.data.message);
      if (onLogActivity) onLogActivity('Create Teacher Account', newTeacherForm.name, `Reg: ${res.data.user?.regNo}`);
      setNewTeacherForm({ name: '', regNo: '', email: '', department: departments[0] || 'Mathematics', assignedClass: 'Grade 10-A', subject: '', password: '' });
      await loadAccounts();
    } else {
      showToast(res.data?.error || 'Could not create teacher account.');
    }
  };

  const handleSaveTeacherDetails = async (e) => {
    e.preventDefault();
    if (!selectedTeacher) return;
    const res = await updateTeacherByAdmin({ userId: selectedTeacher.id, ...editTeacherForm });
    if (res.ok && res.data?.success) {
      showToast(res.data.message);
      if (onLogActivity) onLogActivity('Update Teacher Details', editTeacherForm.name, `Special Code: ${editTeacherForm.specialCode}`);
      await loadAccounts();
    } else {
      showToast(res.data?.error || 'Could not update teacher.');
    }
  };

  const uniqueClasses = Array.from(
    new Set(['Grade 10-A', 'Grade 10-B', 'Grade 11-A', ...sections.map((s) => s.title || s.name || s.id).filter(Boolean), ...students.map((s) => s.section).filter(Boolean)])
  );

  // Admin sees only student names grouped by class/session with Roll No & immutable Reg No (no grade editing)
  const rosterStudents = students.filter((st) => {
    const stSession = st.session || 'Fall 2026';
    const stClass = st.section || 'Grade 10-A';
    if (sessionFilter !== 'All' && stSession !== sessionFilter) return false;
    if (classFilter !== 'All' && stClass !== classFilter) return false;
    return true;
  });

  const filteredLogs = activityLogs.filter((l) => {
    if (!logSearch.trim()) return true;
    const q = logSearch.toLowerCase();
    return (
      (l.actorName || '').toLowerCase().includes(q) ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.target || '').toLowerCase().includes(q) ||
      (l.details || '').toLowerCase().includes(q)
    );
  });

  const pendingReqCount = teacherRequests.filter((r) => r.status === 'pending').length;

  const handleAdminUploadMarksheet = (e) => {
    e.preventDefault();
    if (!msForm.studentName.trim()) return;
    if (onUploadMarksheet) {
      onUploadMarksheet({
        id: `ms_${Date.now()}`,
        studentName: msForm.studentName.trim(),
        studentRegNo: msForm.studentRegNo.trim() || 'STU-2026-0001',
        className: msForm.className,
        session: msForm.session,
        uploadedBy: adminUser?.name || 'Admin',
        role: 'Admin',
        summary: msForm.summary.trim() || 'Official Completed Class Marksheet',
        releasedToStudent: true,
        uploadedAt: new Date().toISOString()
      });
      setMsForm({ ...msForm, studentName: '', studentRegNo: '', summary: '' });
      showToast('Uploaded official marksheet.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', paddingBottom: '32px' }}>
      <div className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Admin Governance, Requests &amp; Audit Logs</h1>
          <p className="view-subtitle">
            Control Teacher accounts, special codes, capacity limits, mentors, class rosters, and live audit trails.
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'teachers', label: `Teacher Control (${teacherAccounts.length})`, icon: Users },
          { id: 'requests', label: `Teacher Requests (${pendingReqCount} Pending)`, icon: FileText },
          { id: 'classes', label: 'Class Capacities, Mentors & Session Roster', icon: Sliders },
          { id: 'marksheets', label: `Marksheet Uploads (${studentMarksheets.length})`, icon: Award },
          { id: 'logs', label: `Audit Activity Log (${activityLogs.length})`, icon: History },
          { id: 'network', label: 'Network Devices', icon: Wifi }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`btn btn-sm ${subTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSubTab(tab.id)}
              style={{ gap: '6px' }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. FULL TEACHER INSPECTOR, SPECIAL CODE & PROVISIONING */}
      {subTab === 'teachers' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '16px' }}>
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Registered Teachers ({teacherAccounts.length} / Max {systemLimits.maxTeachers})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
              {teacherAccounts.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setSelectedTeacherId(tc.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: selectedTeacher?.id === tc.id ? '1.5px solid var(--primary-600)' : '1px solid var(--border-light)',
                    background: selectedTeacher?.id === tc.id ? 'rgba(79,70,229,0.08)' : 'var(--slate-50)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '13.5px', color: 'var(--slate-900)' }}>{tc.name}</strong>
                    <span className={`badge ${tc.status === 'active' ? 'badge-active' : tc.status === 'disabled' ? 'badge-inactive' : 'badge-purple'}`}>
                      {tc.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '3px' }}>
                    Reg: {tc.regNo} · Dept: {tc.department || 'General'} · Code: <strong>{tc.specialCode}</strong>
                  </div>
                </button>
              ))}
              {teacherAccounts.length === 0 && <div style={{ fontSize: '12.5px', color: 'var(--slate-500)' }}>No Teacher accounts provisioned yet.</div>}
            </div>

            <form onSubmit={handleCreateTeacher} style={{ borderTop: '1px solid var(--border-light)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <UserPlus size={14} /> <span>Create Teacher Account</span>
              </div>
              <input className="text-input" placeholder="Teacher Full Name" value={newTeacherForm.name} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, name: e.target.value })} required />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="text-input" inputMode="numeric" maxLength={10} placeholder="10-Digit Reg No (auto if blank)" value={newTeacherForm.regNo} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, regNo: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                <input className="text-input" type="email" placeholder="Teacher Email *" value={newTeacherForm.email} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, email: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="text-input" placeholder="Department" value={newTeacherForm.department} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, department: e.target.value })} />
                <input className="text-input" placeholder="Subject" value={newTeacherForm.subject} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, subject: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="text-input" placeholder="Class (e.g. Grade 10-A)" value={newTeacherForm.assignedClass} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, assignedClass: e.target.value })} />
                <input className="text-input" type="password" placeholder="Initial Pwd (optional)" value={newTeacherForm.password} onChange={(e) => setNewTeacherForm({ ...newTeacherForm, password: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">Create Teacher &amp; Issue Special Code</button>
            </form>
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {selectedTeacher ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>{selectedTeacher.name} — Full Inspector</h3>
                    <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
                      Immutable Reg No: <strong>{selectedTeacher.regNo}</strong> · Subject Auth Code: <strong>{selectedTeacher.specialCode}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        const r = await toggleManagedUserStatus({ userId: selectedTeacher.id });
                        showToast(r.data?.message || 'Status updated');
                        if (onLogActivity) onLogActivity('Toggle Teacher Status', selectedTeacher.name, r.data?.status || '');
                        loadAccounts();
                      }}
                    >
                      <Ban size={13} /> <span>{selectedTeacher.status === 'disabled' ? 'Enable' : 'Disable'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        const r = await resetTeacherPasswordByAdmin({ userId: selectedTeacher.id });
                        showToast(r.data?.message || 'Password reset');
                        if (onLogActivity) onLogActivity('Reset Teacher Password', selectedTeacher.name, selectedTeacher.regNo);
                        loadAccounts();
                      }}
                    >
                      <KeyRound size={13} /> <span>Reset Pwd</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={async () => {
                        if (!window.confirm(`Delete Teacher ${selectedTeacher.name}?`)) return;
                        const r = await deleteManagedUser({ userId: selectedTeacher.id });
                        showToast(r.data?.message || 'Deleted');
                        if (onLogActivity) onLogActivity('Delete Teacher Account', selectedTeacher.name, selectedTeacher.regNo);
                        loadAccounts();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSaveTeacherDetails} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="field-label">Full Name</label>
                    <input className="text-input" value={editTeacherForm.name} onChange={(e) => setEditTeacherForm({ ...editTeacherForm, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Special Code (For Subject Change)</label>
                    <input className="text-input" value={editTeacherForm.specialCode} onChange={(e) => setEditTeacherForm({ ...editTeacherForm, specialCode: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Department</label>
                    <input className="text-input" value={editTeacherForm.department} onChange={(e) => setEditTeacherForm({ ...editTeacherForm, department: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Assigned Class</label>
                    <input className="text-input" value={editTeacherForm.assignedClass} onChange={(e) => setEditTeacherForm({ ...editTeacherForm, assignedClass: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Primary Subject</label>
                    <input className="text-input" value={editTeacherForm.subject} onChange={(e) => setEditTeacherForm({ ...editTeacherForm, subject: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Registration No. (Locked)</label>
                    <input className="text-input" value={selectedTeacher.regNo || ''} disabled />
                  </div>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
                      Courses Assigned: {courses.filter((c) => c.teacher === selectedTeacher.name).length} · Last Login: {selectedTeacher.lastLoginAt ? new Date(selectedTeacher.lastLoginAt).toLocaleString() : 'Never'}
                    </span>
                    <button type="submit" className="btn btn-primary btn-sm">Save Teacher Changes</button>
                  </div>
                </form>
              </>
            ) : (
              <div style={{ fontSize: '13px', color: 'var(--slate-500)' }}>Select a Teacher to inspect and edit all details.</div>
            )}
          </div>
        </div>
      )}

      {/* 2. TEACHER LETTERS & REQUESTS */}
      {subTab === 'requests' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Teacher Letters &amp; Approval Queue</h3>
          {teacherRequests.length === 0 && (
            <div style={{ fontSize: '13px', color: 'var(--slate-500)' }}>No teacher letters or requests submitted yet.</div>
          )}
          {teacherRequests.map((req) => (
            <div key={req.id} style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <strong>{req.subject}</strong>
                  <span className="badge badge-purple">{req.type || 'Letter'}</span>
                  <span className={`badge ${req.status === 'accepted' ? 'badge-active' : req.status === 'rejected' ? 'badge-inactive' : 'badge-draft'}`}>
                    {req.status}
                  </span>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--slate-700)', marginTop: '4px' }}>{req.message}</div>
                <div style={{ fontSize: '11px', color: 'var(--slate-500)', marginTop: '4px' }}>
                  From: {req.teacherName} ({req.teacherRegNo || 'Teacher'}) · {new Date(req.createdAt).toLocaleString()}
                </div>
              </div>
              {req.status === 'pending' && (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onReviewTeacherRequest && onReviewTeacherRequest(req.id, 'accepted')}>
                    <CheckCircle2 size={13} /> <span>Accept</span>
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => onReviewTeacherRequest && onReviewTeacherRequest(req.id, 'rejected')}>
                    <XCircle size={13} /> <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 3. CLASS CAPACITIES, MENTOR TEACHERS & SESSION ROSTER (STUDENT NAMES ONLY) */}
      {subTab === 'classes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>All Account &amp; Capacity Limits (Admin Controlled)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label className="field-label">Max Admin Accounts</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="text-input"
                    value={systemLimits.maxAdmins ?? 10}
                    onChange={(e) => onUpdateSystemLimits({ ...systemLimits, maxAdmins: Math.max(1, Number(e.target.value) || 1) })}
                  />
                </div>
                <div>
                  <label className="field-label">Max Teacher Accounts</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    className="text-input"
                    value={systemLimits.maxTeachers ?? 30}
                    onChange={(e) => onUpdateSystemLimits({ ...systemLimits, maxTeachers: Math.max(1, Number(e.target.value) || 1) })}
                  />
                </div>
                <div>
                  <label className="field-label">Max Students / Session &amp; Subject</label>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    className="text-input"
                    value={systemLimits.maxStudentsPerSubjectSession ?? 64}
                    onChange={(e) => onUpdateSystemLimits({ ...systemLimits, maxStudentsPerSubjectSession: Math.max(1, Number(e.target.value) || 1) })}
                  />
                </div>
                <div>
                  <label className="field-label">Default Max Students / Class</label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    className="text-input"
                    value={systemLimits.maxStudentsPerClass ?? 64}
                    onChange={(e) => onUpdateSystemLimits({ ...systemLimits, maxStudentsPerClass: Math.max(1, Number(e.target.value) || 1) })}
                  />
                </div>
              </div>
            </div>

            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Class Mentor Teachers &amp; Class Limits</h3>
              {uniqueClasses.map((cls) => (
                <div key={cls} style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 80px', gap: '8px', alignItems: 'center' }}>
                  <strong style={{ fontSize: '12.5px' }}>{cls}</strong>
                  <select
                    className="select-input"
                    value={mentorAssignments[cls] || ''}
                    onChange={(e) => onAssignMentor && onAssignMentor(cls, e.target.value)}
                  >
                    <option value="">Assign Mentor...</option>
                    {Array.from(new Set([...teacherAccounts.map((t) => t.name), ...teachers.map((t) => t.name)].filter(Boolean))).map((tName) => (
                      <option key={tName} value={tName}>{tName}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    className="text-input"
                    title="Class max students"
                    value={systemLimits.customClassCapacities?.[cls] ?? systemLimits.maxStudentsPerClass}
                    onChange={(e) =>
                      onUpdateSystemLimits({
                        ...systemLimits,
                        customClassCapacities: {
                          ...(systemLimits.customClassCapacities || {}),
                          [cls]: Math.max(1, Number(e.target.value) || 1)
                        }
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Admin Full Control: Add Academic Sessions, Classes, Subjects & Assign Teachers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '14px' }}>
            {/* Manage Academic Sessions */}
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Academic Sessions (Admin Editable)</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onAddAcademicSession && newGovSession.trim()) {
                    onAddAcademicSession(newGovSession.trim());
                    setNewGovSession('');
                  }
                }}
                style={{ display: 'flex', gap: '8px' }}
              >
                <input
                  className="text-input"
                  style={{ flex: 1 }}
                  placeholder="e.g. Spring 2027"
                  value={newGovSession}
                  onChange={(e) => setNewGovSession(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">Add Session</button>
              </form>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {academicSessions.map((ses) => (
                  <span key={ses} className="badge badge-purple" style={{ gap: '6px' }}>
                    <span>{ses}</span>
                    {onRemoveAcademicSession && academicSessions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveAcademicSession(ses)}
                        title="Remove session"
                        style={{ color: 'inherit', fontWeight: 800, padding: '0 2px' }}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {/* Add Class Section */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onAddClass && newGovClass.trim()) {
                    onAddClass(newGovClass.trim(), newGovRoom.trim() || 'Room 101');
                    setNewGovClass('');
                    setNewGovRoom('');
                  }
                }}
                style={{ borderTop: '1px solid var(--border-light)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700 }}>Add Class / Section</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr auto', gap: '6px' }}>
                  <input className="text-input" placeholder="Class (e.g. Grade 12-A)" value={newGovClass} onChange={(e) => setNewGovClass(e.target.value)} />
                  <input className="text-input" placeholder="Room" value={newGovRoom} onChange={(e) => setNewGovRoom(e.target.value)} />
                  <button type="submit" className="btn btn-secondary btn-sm">Add</button>
                </div>
              </form>
            </div>

            {/* Add Subjects & Assign Teachers */}
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Subjects &amp; Teacher Assignments (Admin)</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onAddSubjectCourse && newGovSubject.name.trim()) {
                    onAddSubjectCourse(newGovSubject);
                    setNewGovSubject({
                      name: '',
                      code: '',
                      department: departments[0] || 'Computer Science',
                      teacher: '',
                      credits: 4
                    });
                  }
                }}
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}
              >
                <input className="text-input" placeholder="Subject Name *" value={newGovSubject.name} onChange={(e) => setNewGovSubject({ ...newGovSubject, name: e.target.value })} required />
                <input className="text-input" placeholder="Code (e.g. CSC-301)" value={newGovSubject.code} onChange={(e) => setNewGovSubject({ ...newGovSubject, code: e.target.value })} />
                <input className="text-input" placeholder="Department" value={newGovSubject.department} onChange={(e) => setNewGovSubject({ ...newGovSubject, department: e.target.value })} />
                <select
                  className="select-input"
                  value={newGovSubject.teacher}
                  onChange={(e) => setNewGovSubject({ ...newGovSubject, teacher: e.target.value })}
                >
                  <option value="">Assign Teacher...</option>
                  {Array.from(new Set([...teacherAccounts.map((t) => t.name), ...teachers.map((t) => t.name)].filter(Boolean))).map((tName) => (
                    <option key={tName} value={tName}>{tName}</option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>Add Subject &amp; Assign Teacher</button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '190px', overflowY: 'auto' }}>
                {courses.map((c) => (
                  <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '8px', alignItems: 'center', padding: '7px 10px', borderRadius: '8px', background: 'var(--slate-50)', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.code || c.id} · {c.name || c.title}
                    </div>
                    <select
                      className="select-input"
                      value={c.teacher || ''}
                      onChange={(e) => onAssignCourseTeacher && onAssignCourseTeacher(c.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {Array.from(new Set([...teacherAccounts.map((t) => t.name), ...teachers.map((t) => t.name), c.teacher].filter(Boolean))).map((tName) => (
                        <option key={tName} value={tName}>{tName}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Read-only Student Directory by Session & Class (No Admin Grade Access per Part 1 iv) */}
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Students by Session &amp; Class (Name, Roll &amp; Reg No. Only)</h3>
                <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>Admin sees student roster names per class; academic editing belongs strictly to Teachers.</div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select className="select-input" value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)}>
                  <option value="All">All Sessions</option>
                  {academicSessions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="select-input" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                  <option value="All">All Classes</option>
                  {uniqueClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '8px' }}>
              {rosterStudents.map((st, idx) => (
                <div key={st.id} style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{st.name}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '2px' }}>
                    {st.section || 'Grade 10-A'} · Session: {st.session || 'Fall 2026'}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-600)', marginTop: '2px' }}>
                    Roll: <strong>{st.rollNo || String(idx + 1).padStart(2, '0')}</strong> · Reg: <strong>{st.regNo || st.id}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. MARKSHEET UPLOADS (ADMIN) */}
      {subTab === 'marksheets' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Upload Completed Class Marksheets (Shown by Teacher to Student)</h3>
          <form onSubmit={handleAdminUploadMarksheet} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
            <input className="text-input" placeholder="Student Name" value={msForm.studentName} onChange={(e) => setMsForm({ ...msForm, studentName: e.target.value })} required />
            <input className="text-input" placeholder="Reg No (STU-...)" value={msForm.studentRegNo} onChange={(e) => setMsForm({ ...msForm, studentRegNo: e.target.value })} />
            <input className="text-input" placeholder="Completed Class" value={msForm.className} onChange={(e) => setMsForm({ ...msForm, className: e.target.value })} />
            <input className="text-input" placeholder="Session" value={msForm.session} onChange={(e) => setMsForm({ ...msForm, session: e.target.value })} />
            <input className="text-input" placeholder="Marks Summary / Notes" value={msForm.summary} onChange={(e) => setMsForm({ ...msForm, summary: e.target.value })} />
            <button type="submit" className="btn btn-primary btn-sm">Upload Marksheet</button>
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {studentMarksheets.map((m) => (
              <div key={m.id} style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{m.studentName}</strong> ({m.studentRegNo}) — {m.className} ({m.session})
                  <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>{m.summary} · Uploaded by {m.uploadedBy} ({m.role})</div>
                </div>
                <span className={`badge ${m.releasedToStudent ? 'badge-active' : 'badge-draft'}`}>
                  {m.releasedToStudent ? 'Visible to Student' : 'Hidden until Teacher Shows'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. PERMANENT AUDIT ACTIVITY LOG */}
      {subTab === 'logs' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Permanent System Activity Log</h3>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--slate-50)', padding: '5px 10px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                <Search size={13} />
                <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="Search actions..." style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '12px' }} />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(activityLogs, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `audit_logs_${Date.now()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download size={13} /> <span>Export Logs</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '420px', overflowY: 'auto' }}>
            {filteredLogs.length === 0 && <div style={{ fontSize: '13px', color: 'var(--slate-500)' }}>No activity logs recorded yet.</div>}
            {filteredLogs.map((log) => (
              <div key={log.id} style={{ padding: '9px 12px', borderRadius: '9px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', fontSize: '12.5px' }}>
                <div>
                  <span className="badge badge-purple" style={{ marginRight: '6px' }}>{log.actorRole}</span>
                  <strong>{log.actorName}</strong> — {log.action} {log.target ? `(${log.target})` : ''}
                  {log.details && <span style={{ color: 'var(--slate-500)' }}> · {log.details}</span>}
                </div>
                <span style={{ fontSize: '11px', color: 'var(--slate-400)', whiteSpace: 'nowrap' }}>
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. SAME-NETWORK CONNECTED DEVICES & LAN ACCESS */}
      {subTab === 'network' && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Same-Network Devices ({networkInfo.devices.length})</h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--slate-500)' }}>
                Devices connected on the same Wi-Fi / LAN when running <strong>start.bat</strong>.
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadNetworkDevices}>
              <RefreshCw size={13} /> <span>Refresh Devices</span>
            </button>
          </div>

          {networkInfo.lanUrls.length > 0 && (
            <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', fontSize: '12.5px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <strong>Open on Another Device (Same Wi-Fi / LAN):</strong>
              {networkInfo.lanUrls.map((u) => (
                <a
                  key={u}
                  href={u}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--primary-600)', wordBreak: 'break-all' }}
                >
                  {u}
                </a>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {networkInfo.devices.length === 0 && (
              <div style={{ fontSize: '13px', color: 'var(--slate-500)' }}>No network devices recorded yet.</div>
            )}
            {networkInfo.devices.map((dev) => (
              <div key={dev.id} style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '12.5px' }}>
                <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                  <span className={`badge ${dev.isHost ? 'badge-active' : 'badge-blue'}`} style={{ marginRight: '8px' }}>
                    {dev.isHost ? 'Host PC' : 'LAN Device'}
                  </span>
                  <strong>{dev.device}</strong> · <code style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{dev.ip}</code>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                    User: {dev.userName} ({dev.userRole})
                  </div>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--slate-500)', whiteSpace: 'nowrap' }}>
                  {new Date(dev.lastSeen).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
