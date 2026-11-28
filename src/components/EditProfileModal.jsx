import React, { useState, useEffect } from 'react';
import './Modals.css';
import {
  X,
  Check,
  User,
  ShieldCheck,
  GraduationCap,
  KeyRound,
  Lock,
  HardDrive,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  UserPlus,
  Trash2,
  RefreshCw,
  RotateCcw,
  BookOpen
} from 'lucide-react';
import PhotoUploader from './PhotoUploader';
import { SAMPLE_TEACHER_PHOTOS } from '../data/portalData';
import {
  changeUserPassword,
  fetchVaultStatus,
  fetchAdminUsers,
  createTeacherAccount,
  createAdminAccount,
  resetTeacherPasswordByAdmin,
  deleteManagedUser
} from '../utils/authClient';

export default function EditProfileModal({
  isOpen,
  onClose,
  initialTab = 'persona',
  workspace,
  userProfile,
  onSaveProfile,
  departments = ['Mathematics', 'Science', 'Technology', 'Humanities', 'Arts'],
  sections = [],
  students = [],
  teachers = [],
  courses = [],
  academicTerm = 'Fall 2026',
  studentSubmissions = [],
  studentMarksheets = [],
  authUser,
  onTeacherProvisioned,
  onLogout
}) {
  const isAdminAccount = authUser?.role === 'Admin';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    department: '',
    assignedClass: '',
    email: '',
    initials: '',
    photo: ''
  });

  // Password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [securityBusy, setSecurityBusy] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState('');

  // Admin Team & Roles state
  const [managedUsers, setManagedUsers] = useState([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [createRoleType, setCreateRoleType] = useState('Teacher'); // 'Teacher' | 'Admin'
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountEmail, setNewAccountEmail] = useState('');
  const [newTeacherDept, setNewTeacherDept] = useState(departments[0] || 'Mathematics');
  const [newTeacherClass, setNewTeacherClass] = useState('Grade 10-A');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [teamCreating, setTeamCreating] = useState(false);
  const [teamMsg, setTeamMsg] = useState('');
  const [teamErr, setTeamErr] = useState('');

  // Local Encrypted Vault state
  const [vaultDetails, setVaultDetails] = useState(null);

  useEffect(() => {
    if (isOpen) {
      if (!isAdminAccount && (initialTab === 'team' || initialTab === 'vault')) {
        setActiveTab('persona');
      } else {
        setActiveTab(initialTab || 'persona');
      }
    }
  }, [isOpen, initialTab, isAdminAccount]);

  useEffect(() => {
    if (userProfile) {
      setFormData({
        name: userProfile.name || (workspace === 'admin' ? 'Administrator' : 'Class Teacher'),
        role: userProfile.role || (workspace === 'admin' ? 'Institute administrator' : 'Faculty member'),
        department: userProfile.department || (workspace === 'admin' ? 'Administration' : 'Mathematics'),
        assignedClass: userProfile.assignedClass || 'Grade 10-A',
        email: userProfile.email || '',
        initials: userProfile.initials || (workspace === 'admin' ? 'AD' : 'CT'),
        photo: userProfile.photo || ''
      });
    }
  }, [userProfile, workspace]);

  const loadManagedUsers = async () => {
    if (!isAdminAccount) return;
    setTeamLoading(true);
    try {
      const res = await fetchAdminUsers();
      if (res.ok && res.data?.success) {
        setManagedUsers(res.data.users || []);
      }
    } finally {
      setTeamLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setSecurityError('');
    setSecuritySuccess('');
    setTeamMsg('');
    setTeamErr('');
    if (activeTab === 'vault' && isAdminAccount) {
      fetchVaultStatus().then((res) => {
        if (res.ok && res.data?.success) {
          setVaultDetails(res.data.vault);
        }
      });
    }
    if (activeTab === 'team' && isAdminAccount) {
      loadManagedUsers();
    }
  }, [isOpen, activeTab, isAdminAccount]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name) return;

    const autoInitials = formData.name
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    onSaveProfile({
      ...userProfile,
      name: formData.name,
      role: formData.role,
      department: formData.department,
      assignedClass: formData.assignedClass,
      email: formData.email,
      initials: formData.initials || autoInitials,
      photo: formData.photo || ''
    });
    onClose();
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSecurityError('');
    setSecuritySuccess('');
    if (newPassword !== confirmNewPassword) {
      setSecurityError('New password and Confirm password do not match.');
      return;
    }

    setSecurityBusy(true);
    try {
      const res = await changeUserPassword({
        currentPassword,
        newPassword
      });
      if (!res.ok || !res.data?.success) {
        setSecurityError(res.data?.error || 'Could not update password.');
      } else {
        setSecuritySuccess(res.data.message || 'Custom password updated in encrypted vault!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } catch (err) {
      setSecurityError(err?.message || 'Error updating password.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setTeamErr('');
    setTeamMsg('');
    setTeamCreating(true);
    try {
      if (createRoleType === 'Teacher') {
        const res = await createTeacherAccount({
          name: newAccountName.trim(),
          email: newAccountEmail.trim(),
          department: newTeacherDept,
          assignedClass: newTeacherClass
        });
        if (!res.ok || !res.data?.success) {
          setTeamErr(res.data?.error || 'Could not create Teacher account.');
          setTeamCreating(false);
          return;
        }
        setTeamMsg(res.data.message || 'Teacher account created locally!');
        if (onTeacherProvisioned && res.data.user) {
          onTeacherProvisioned(res.data.user);
        }
      } else {
        const res = await createAdminAccount({
          name: newAccountName.trim(),
          email: newAccountEmail.trim(),
          password: newAdminPassword
        });
        if (!res.ok || !res.data?.success) {
          setTeamErr(res.data?.error || 'Could not create Admin account.');
          setTeamCreating(false);
          return;
        }
        setTeamMsg(res.data.message || 'Admin account saved locally in encrypted vault!');
      }

      setNewAccountName('');
      setNewAccountEmail('');
      setNewAdminPassword('');
      await loadManagedUsers();
    } catch (err) {
      setTeamErr(err?.message || 'Failed to create account.');
    } finally {
      setTeamCreating(false);
    }
  };

  const handleResetTeacherPassword = async (user) => {
    if (!window.confirm(`Reset password for Teacher ${user.name}? They will set a new password under Teacher setup.`)) {
      return;
    }
    setTeamErr('');
    setTeamMsg('');
    const res = await resetTeacherPasswordByAdmin({ userId: user.id });
    if (!res.ok || !res.data?.success) {
      setTeamErr(res.data?.error || 'Could not reset Teacher password.');
    } else {
      setTeamMsg(res.data.message || 'Teacher password reset.');
      await loadManagedUsers();
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Remove ${user.role} account (${user.name})?`)) return;
    setTeamErr('');
    setTeamMsg('');
    const res = await deleteManagedUser({ userId: user.id });
    if (!res.ok || !res.data?.success) {
      setTeamErr(res.data?.error || 'Could not remove account.');
    } else {
      setTeamMsg(res.data.message || 'Account removed.');
      await loadManagedUsers();
    }
  };

  const isTeacher = workspace === 'teacher';
  const isStudent = workspace === 'student' || authUser?.role === 'Student';

  const matchedStudentRecord = isStudent
    ? students.find(
        (s) =>
          (authUser?.regNo && s.regNo && s.regNo.toLowerCase() === authUser.regNo.toLowerCase()) ||
          (userProfile?.regNo && s.regNo && s.regNo.toLowerCase() === userProfile.regNo.toLowerCase()) ||
          (authUser?.email && s.email && s.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (userProfile?.email && s.email && s.email.toLowerCase() === userProfile.email.toLowerCase()) ||
          (userProfile?.name && s.name && s.name.toLowerCase() === userProfile.name.toLowerCase())
      )
    : null;

  const matchedTeacherRecord = isTeacher
    ? teachers.find(
        (t) =>
          (authUser?.regNo && t.regNo && t.regNo.toLowerCase() === authUser.regNo.toLowerCase()) ||
          (userProfile?.regNo && t.regNo && t.regNo.toLowerCase() === userProfile.regNo.toLowerCase()) ||
          (authUser?.email && t.email && t.email.toLowerCase() === authUser.email.toLowerCase()) ||
          (userProfile?.email && t.email && t.email.toLowerCase() === userProfile.email.toLowerCase()) ||
          (userProfile?.name && t.name && t.name.toLowerCase() === userProfile.name.toLowerCase())
      )
    : null;

  const studentOwnSubmissionsCount = isStudent
    ? studentSubmissions.filter(
        (sub) =>
          sub.studentId === matchedStudentRecord?.id ||
          (authUser?.regNo && sub.regNo === authUser.regNo)
      ).length
    : 0;

  const studentOwnMarksheetsCount = isStudent
    ? studentMarksheets.filter(
        (m) =>
          m.studentId === matchedStudentRecord?.id ||
          (authUser?.regNo && m.regNo === authUser.regNo)
      ).length
    : 0;

  const displayRegNo =
    authUser?.regNo ||
    userProfile?.regNo ||
    matchedStudentRecord?.regNo ||
    matchedTeacherRecord?.regNo ||
    'Not Assigned';

  const sectionOptions = Array.from(
    new Set([
      ...sections.map((s) => s.section || s.name).filter(Boolean),
      'Grade 10-A',
      'Grade 10-B',
      'Grade 11-A',
      'Grade 11-B'
    ])
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog modal-dialog-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              {isStudent ? <BookOpen size={18} /> : isTeacher ? <GraduationCap size={18} /> : <ShieldCheck size={18} />}
            </div>
            <div>
              <h2 className="modal-title">
                {activeTab === 'persona'
                  ? isStudent
                    ? 'My Student Profile'
                    : `Edit ${isTeacher ? 'Class Teacher' : 'Administrator'} Profile`
                  : activeTab === 'security'
                  ? 'Password & Account Security'
                  : activeTab === 'team'
                  ? 'Admin & Teacher Accounts'
                  : 'Encrypted Local Vault'}
              </h2>
              <p className="modal-subtitle">
                {activeTab === 'persona'
                  ? isStudent
                    ? 'Your Registration No., session records, attendance, GPA, and account details.'
                    : 'Update account identity, profile photo, and institutional details.'
                  : activeTab === 'security'
                  ? 'Update your 6-bit encrypted custom password or lock your session.'
                  : activeTab === 'team'
                  ? 'Only Admins can create Teacher or additional Admin accounts.'
                  : 'Inspect AES-256-GCM + 6-bit Base64 encrypted local storage files.'}
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className={`modal-tabs-bar ${isAdminAccount ? 'modal-tabs-bar-4' : 'modal-tabs-bar-2'}`}>
          <button
            type="button"
            className={`modal-tab-btn ${activeTab === 'persona' ? 'active' : ''}`}
            onClick={() => setActiveTab('persona')}
          >
            <User size={14} />
            <span>Persona</span>
          </button>
          <button
            type="button"
            className={`modal-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <KeyRound size={14} />
            <span>Password</span>
          </button>
          {isAdminAccount && (
            <button
              type="button"
              className={`modal-tab-btn ${activeTab === 'team' ? 'active' : ''}`}
              onClick={() => setActiveTab('team')}
            >
              <Users size={14} />
              <span>Team &amp; Roles</span>
            </button>
          )}
          {isAdminAccount && (
            <button
              type="button"
              className={`modal-tab-btn ${activeTab === 'vault' ? 'active' : ''}`}
              onClick={() => setActiveTab('vault')}
            >
              <HardDrive size={14} />
              <span>Local Vault</span>
            </button>
          )}
        </div>

        {/* TAB 1: PROFILE PERSONA */}
        {activeTab === 'persona' && (
          <form onSubmit={handleSubmit} className="modal-form">
            <PhotoUploader
              photo={formData.photo || matchedStudentRecord?.photo || matchedTeacherRecord?.photo || ''}
              onPhotoChange={(newPhoto) => setFormData((prev) => ({ ...prev, photo: newPhoto }))}
              initials={formData.initials || (isStudent ? 'ST' : isTeacher ? 'CT' : 'AD')}
              label="Profile Photo"
              presetPhotos={SAMPLE_TEACHER_PHOTOS}
              idPrefix="persona-edit"
            />

            {/* Live Role-Specific Account Data Snapshot */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: 8,
                padding: '10px 12px',
                borderRadius: 12,
                background: 'var(--slate-50)',
                border: '1px solid var(--border-light)'
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Reg. Number</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary-600)' }}>{displayRegNo}</div>
              </div>
              {isStudent && (
                <>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Class / Roll</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>
                      {matchedStudentRecord?.assignedClass || formData.assignedClass || '—'} · #{matchedStudentRecord?.rollNo || userProfile?.rollNo || '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Attendance / GPA</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#059669' }}>
                      {matchedStudentRecord?.attendance ?? userProfile?.attendance ?? '—'}% · GPA {matchedStudentRecord?.gpa ?? userProfile?.gpa ?? '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Uploads / Marksheets</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>
                      {studentOwnSubmissionsCount} / {studentOwnMarksheetsCount}
                    </div>
                  </div>
                </>
              )}
              {isTeacher && (
                <>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Subjects</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>
                      {(matchedTeacherRecord?.subjects?.length
                        ? matchedTeacherRecord.subjects.join(', ')
                        : matchedTeacherRecord?.subject || userProfile?.subject || formData.department || '—')}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Assigned Classes</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>
                      {(matchedTeacherRecord?.assignedClasses?.length
                        ? matchedTeacherRecord.assignedClasses.join(', ')
                        : formData.assignedClass || '—')}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Active Students</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>{students.length}</div>
                  </div>
                </>
              )}
              {!isStudent && !isTeacher && (
                <>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Academic Term</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>{academicTerm}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Subjects / Faculty</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>{courses.length} / {teachers.length}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Enrolled Students</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--slate-800)' }}>{students.length}</div>
                  </div>
                </>
              )}
            </div>

            <div className="form-row-2col">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className="text-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Avatar Initials</label>
                <input
                  type="text"
                  maxLength={3}
                  className="text-input"
                  value={formData.initials}
                  onChange={(e) => setFormData({ ...formData, initials: e.target.value.toUpperCase() })}
                  placeholder={isTeacher ? 'CT' : 'AD'}
                />
              </div>
            </div>

            <div className="form-row-2col">
              <div className="form-group">
                <label className="form-label">Role / Title *</label>
                <input
                  type="text"
                  className="text-input"
                  value={isStudent ? 'Student' : formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  disabled={isStudent}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department / Unit</label>
                <input
                  type="text"
                  list="persona-departments-list"
                  className="text-input"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                />
                <datalist id="persona-departments-list">
                  <option value="Administration" />
                  {departments.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
            </div>

            {isTeacher && (
              <div className="form-group">
                <label className="form-label">Assigned Head Class</label>
                <select
                  className="select-input"
                  value={formData.assignedClass}
                  onChange={(e) => setFormData({ ...formData, assignedClass: e.target.value })}
                  disabled={!isAdminAccount}
                >
                  {sectionOptions.map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Official Email</label>
              <input
                type="email"
                className="text-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={16} />
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CUSTOM PASSWORD UPDATE */}
        {activeTab === 'security' && (
          <div className="modal-form">
            <div className="security-status-card">
              <div className="security-user-meta">
                <span className="security-user-email">{authUser?.email || 'Authenticated User'}</span>
                <span className="security-user-sub">
                  Account: {authUser?.name || 'Portal User'} · Role: {authUser?.role}
                  {authUser?.regNo ? ` · Reg: ${authUser.regNo}` : ''}
                  {authUser?.isOwner ? ' (Owner)' : ''}
                </span>
              </div>
              <span className="security-verified-pill">
                <CheckCircle2 size={13} />
                <span>6-Bit Vault Encrypted</span>
              </span>
            </div>

            <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Current Custom Password *</label>
                <input
                  type="password"
                  className="text-input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  required
                />
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label className="form-label">New Custom Password *</label>
                  <input
                    type="password"
                    className="text-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, letters & numbers"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password *</label>
                  <input
                    type="password"
                    className="text-input"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                  />
                </div>
              </div>

              {securityError && (
                <div className="auth-alert auth-alert-error">
                  <AlertCircle size={15} />
                  <span>{securityError}</span>
                </div>
              )}
              {securitySuccess && (
                <div className="auth-alert auth-alert-success">
                  <CheckCircle2 size={15} />
                  <span>{securitySuccess}</span>
                </div>
              )}

              <div className="modal-footer" style={{ padding: '12px 0 0', background: 'transparent', borderTop: '1px solid var(--border-light)' }}>
                {onLogout && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                  >
                    <LogOut size={14} />
                    <span>Sign Out &amp; Lock</span>
                  </button>
                )}
                <button type="submit" className="btn btn-primary" disabled={securityBusy}>
                  {securityBusy ? <Loader2 size={15} className="spin-icon" /> : <Lock size={15} />}
                  <span>Update Custom Password</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: ADMIN ONLY - TEAM, TEACHER & ADMIN PROVISIONING */}
        {activeTab === 'team' && isAdminAccount && (
          <div className="modal-form">
            <form onSubmit={handleCreateAccount} className="team-create-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div className="team-box-title">
                  <UserPlus size={15} />
                  <span>Create {createRoleType} Account</span>
                </div>
                <div style={{ display: 'inline-flex', gap: '4px', padding: '3px', borderRadius: '8px', background: 'var(--bg-surface)', border: '1px solid var(--border-light)' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${createRoleType === 'Teacher' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => {
                      setCreateRoleType('Teacher');
                      setTeamErr('');
                      setTeamMsg('');
                    }}
                  >
                    Teacher
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${createRoleType === 'Admin' ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => {
                      setCreateRoleType('Admin');
                      setTeamErr('');
                      setTeamMsg('');
                    }}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="text-input"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                    placeholder={createRoleType === 'Teacher' ? 'Teacher full name' : 'Admin full name'}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="text-input"
                    value={newAccountEmail}
                    onChange={(e) => setNewAccountEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              {createRoleType === 'Teacher' ? (
                <div className="form-row-2col">
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select
                      className="select-input"
                      value={newTeacherDept}
                      onChange={(e) => setNewTeacherDept(e.target.value)}
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Class Section</label>
                    <select
                      className="select-input"
                      value={newTeacherClass}
                      onChange={(e) => setNewTeacherClass(e.target.value)}
                    >
                      {sectionOptions.map((sec) => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Admin Custom Password *</label>
                  <input
                    type="password"
                    className="text-input"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Min 8 chars, letters & numbers"
                    required
                  />
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-sm" disabled={teamCreating} style={{ alignSelf: 'flex-start' }}>
                {teamCreating ? <Loader2 size={14} className="spin-icon" /> : <UserPlus size={14} />}
                <span>
                  {createRoleType === 'Teacher'
                    ? 'Create Teacher Role Account'
                    : 'Create Admin Role Account'}
                </span>
              </button>
            </form>

            {teamErr && (
              <div className="auth-alert auth-alert-error">
                <AlertCircle size={15} />
                <span>{teamErr}</span>
              </div>
            )}
            {teamMsg && (
              <div className="auth-alert auth-alert-success">
                <CheckCircle2 size={15} />
                <span>{teamMsg}</span>
              </div>
            )}

            <div className="team-list-header">
              <span>
                Teachers with Access: {managedUsers.filter((u) => u.role === 'Teacher' && u.status === 'active').length} / {managedUsers.filter((u) => u.role === 'Teacher').length} · Total Accounts ({managedUsers.length})
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadManagedUsers} disabled={teamLoading}>
                <RefreshCw size={13} className={teamLoading ? 'spin-icon' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="team-users-list">
              {managedUsers.map((u) => (
                <div key={u.id} className="team-user-card">
                  <div className="team-user-info">
                    <div className="team-user-top">
                      <strong>{u.name}</strong>
                      <span className={`role-pill ${u.role === 'Admin' ? 'admin' : 'teacher'}`}>
                        {u.isOwner ? 'Owner Admin' : u.role}
                      </span>
                      <span className={`status-pill ${u.status === 'pending_password' ? 'pending' : 'active'}`}>
                        {u.status === 'pending_password' ? 'Needs Password' : 'Active'}
                      </span>
                    </div>
                    <div className="team-user-sub">
                      {u.role === 'Teacher'
                        ? [u.department, u.assignedClass].filter(Boolean).join(' · ') || 'Teacher Access'
                        : 'Portal Administrator'}
                    </div>
                  </div>

                  <div className="team-user-actions">
                    {u.role === 'Teacher' && u.status === 'active' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleResetTeacherPassword(u)}
                        title="Reset Teacher password so they can set a new one"
                      >
                        <RotateCcw size={12} />
                        <span>Reset Password</span>
                      </button>
                    )}
                    {!u.isOwner && u.id !== authUser?.id && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteUser(u)}
                        title="Remove account"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN ONLY - ENCRYPTED LOCAL VAULT */}
        {activeTab === 'vault' && isAdminAccount && (
          <div className="modal-form">
            <div className="security-status-card">
              <div className="security-user-meta">
                <span className="security-user-email">Local Encrypted Vault Ready</span>
                <span className="security-user-sub">
                  Zero external OTP dependencies · All credentials &amp; data stay encrypted on this device.
                </span>
              </div>
              <span className="security-verified-pill">
                <CheckCircle2 size={13} />
                <span>Auto-Decrypt Active</span>
              </span>
            </div>

            <div className="auth-helper-box">
              <strong>Encrypted Local Storage:</strong> All portal data, user accounts, and sessions are encrypted with{' '}
              <strong>{vaultDetails?.algorithm || 'AES-256-GCM + HKDF-SHA256'}</strong> and{' '}
              <strong>{vaultDetails?.encodingFormat || '6-bit Base64 Armored'}</strong> inside{' '}
              <code>{vaultDetails?.vaultFolder || 'encrypted-vault'}/</code>, and automatically decrypted when you sign in.
            </div>

            {vaultDetails?.files && (
              <div className="vault-files-grid">
                {vaultDetails.files.map((file) => (
                  <div key={file.name} className="vault-file-row">
                    <span className="vault-file-name">
                      {vaultDetails.vaultFolder}/{file.name}
                    </span>
                    <span className="vault-file-meta">
                      {file.exists
                        ? `${(file.sizeBytes / 1024).toFixed(1)} KB · Encrypted`
                        : 'Pending first write'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-footer" style={{ padding: '12px 0 0', background: 'transparent', borderTop: '1px solid var(--border-light)' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
