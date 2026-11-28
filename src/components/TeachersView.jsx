import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './TeachersView.css';
import { Mail, Plus, Search, Trash2, Pencil, Building2, UserPlus, ShieldCheck, KeyRound, Ban, CheckCircle2 } from 'lucide-react';
import { TEACHERS_LIST, INITIAL_DEPARTMENTS } from '../data/portalData';
import AddTeacherModal from './AddTeacherModal';
import EditTeacherModal from './EditTeacherModal';
import ManageDepartmentsModal from './ManageDepartmentsModal';
import { encryptLocalJson, decryptLocalJson } from '../utils/clientVaultCrypto';
import {
  fetchAdminUsers,
  updateTeacherByAdmin,
  toggleManagedUserStatus,
  resetTeacherPasswordByAdmin,
  deleteManagedUser
} from '../utils/authClient';

export default function TeachersView({
  courses,
  setCourses,
  showToast,
  teachers: propTeachers,
  setTeachers: propSetTeachers,
  departments = INITIAL_DEPARTMENTS,
  onAddDepartment,
  onRenameDepartment,
  onDeleteDepartment,
  onOpenTeamAccounts
}) {
  const [internalTeachers, setInternalTeachers] = useState(() => {
    const saved = decryptLocalJson('portal_teachers_enc_v1', null);
    return saved || TEACHERS_LIST;
  });

  const teachers = propTeachers || internalTeachers;
  const setTeachers = propSetTeachers || setInternalTeachers;

  useEffect(() => {
    if (!propTeachers) {
      encryptLocalJson('portal_teachers_enc_v1', internalTeachers);
    }
  }, [internalTeachers, propTeachers]);

  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [isEditTeacherOpen, setIsEditTeacherOpen] = useState(false);
  const [isManageDeptOpen, setIsManageDeptOpen] = useState(false);
  const [teacherToEdit, setTeacherToEdit] = useState(null);
  const [registeredTeachers, setRegisteredTeachers] = useState([]);

  const loadRegisteredTeachers = useCallback(async () => {
    try {
      const res = await fetchAdminUsers();
      if (res.ok && res.data?.success) {
        setRegisteredTeachers((res.data.users || []).filter((u) => u.role === 'Teacher'));
      }
    } catch {
      // ignore if offline
    }
  }, []);

  useEffect(() => {
    loadRegisteredTeachers();
  }, [loadRegisteredTeachers]);

  // Merge registered Teacher auth accounts into Teachers & Faculty list
  const mergedTeachers = useMemo(() => {
    const byName = new Map();
    const list = teachers.map((t) => ({ ...t }));
    list.forEach((t) => {
      if (t.name) byName.set(t.name.trim().toLowerCase(), t);
    });

    registeredTeachers.forEach((acct) => {
      const key = (acct.name || '').trim().toLowerCase();
      const existing = byName.get(key);
      if (existing) {
        existing.accountId = acct.id;
        existing.accountStatus = acct.status;
        if (!existing.specialty && acct.subject) existing.specialty = acct.subject;
        if (!existing.assignedClasses && acct.assignedClass) existing.assignedClasses = acct.assignedClass;
        if (!existing.assignedSessions && acct.session) existing.assignedSessions = acct.session;
      } else {
        const initials = (acct.name || 'TR')
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        list.unshift({
          name: acct.name,
          role: `${acct.department || 'Faculty'} · ${acct.assignedClass || 'Teacher Portal'}`,
          department: acct.department || '',
          specialty: acct.subject || '',
          assignedClass: acct.assignedClass || '',
          assignedClasses: acct.assignedClass || '',
          assignedSessions: acct.session || '',
          email: '',
          avatar: initials,
          accountId: acct.id,
          accountStatus: acct.status
        });
      }
    });
    return list;
  }, [teachers, registeredTeachers, departments]);

  const filteredTeachers = mergedTeachers.filter(t => {
    if (departmentFilter !== 'All' && t.department !== departmentFilter) return false;
    const q = search.toLowerCase();
    if (q && !(t.name || '').toLowerCase().includes(q) && !(t.email || '').toLowerCase().includes(q)) return false;
    return true;
  });

  const handleAddTeacher = (newT) => {
    setTeachers(prev => [newT, ...prev]);
    showToast(`Added faculty member ${newT.name}`);
  };

  const handleSaveTeacher = async (updatedT) => {
    const oldName = teacherToEdit?.name;
    setTeachers(prev => {
      const exists = prev.some(t => t.name === oldName);
      return exists
        ? prev.map(t => (t.name === oldName ? updatedT : t))
        : [updatedT, ...prev];
    });
    if (setCourses && oldName && oldName !== updatedT.name) {
      setCourses(prev =>
        prev.map(c => (c.teacher === oldName ? { ...c, teacher: updatedT.name } : c))
      );
    }
    if (updatedT.accountId) {
      await updateTeacherByAdmin({
        userId: updatedT.accountId,
        name: updatedT.name,
        department: updatedT.department,
        assignedClass: updatedT.assignedClasses || updatedT.assignedClass || '',
        subject: updatedT.specialty || ''
      });
      await loadRegisteredTeachers();
    }
    showToast(`Updated faculty details for ${updatedT.name}`);
  };

  const handleDeleteTeacher = async (teacher) => {
    const msg = teacher.accountId
      ? `Remove ${teacher.name} and delete their Teacher login account?`
      : `Remove faculty member ${teacher.name}?`;
    if (!window.confirm(msg)) return;

    if (teacher.accountId) {
      const res = await deleteManagedUser({ userId: teacher.accountId });
      if (!res.ok || !res.data?.success) {
        showToast(res.data?.error || 'Could not delete Teacher account.');
        return;
      }
      await loadRegisteredTeachers();
    }

    setTeachers(prev => prev.filter(t => t.name !== teacher.name));
    if (setCourses) {
      setCourses(prev =>
        prev.map(c => (c.teacher === teacher.name ? { ...c, teacher: 'Unassigned' } : c))
      );
    }
    showToast(`Removed ${teacher.name}.`);
  };

  const handleToggleAccount = async (teacher) => {
    if (!teacher.accountId) return;
    const res = await toggleManagedUserStatus({ userId: teacher.accountId });
    if (res.ok && res.data?.success) {
      showToast(res.data.message);
      await loadRegisteredTeachers();
    } else {
      showToast(res.data?.error || 'Could not update Teacher status.');
    }
  };

  const handleResetAccountPwd = async (teacher) => {
    if (!teacher.accountId) return;
    if (!window.confirm(`Reset password for ${teacher.name}? They will need to set a new password.`)) return;
    const res = await resetTeacherPasswordByAdmin({ userId: teacher.accountId });
    if (res.ok && res.data?.success) {
      showToast(res.data.message);
      await loadRegisteredTeachers();
    } else {
      showToast(res.data?.error || 'Could not reset Teacher password.');
    }
  };

  return (
    <div className="teachers-view-layout">
      {/* Header */}
      <div className="view-header">
        <div className="view-title-group">
          <h1 className="view-title">Teachers & Faculty</h1>
          <p className="view-subtitle">Institute educators, department leads, and course assignment roster.</p>
        </div>

        <div className="view-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {onOpenTeamAccounts && (
            <button
              className="btn btn-secondary"
              onClick={onOpenTeamAccounts}
              title="Create Teacher login accounts (Admin only)"
            >
              <UserPlus size={16} />
              <span>Teacher Logins</span>
            </button>
          )}

          <button
            className="btn btn-secondary"
            onClick={() => setIsManageDeptOpen(true)}
            title="Add or organize departments"
          >
            <Building2 size={16} />
            <span>Manage Departments</span>
          </button>

          <button
            className="btn btn-primary"
            onClick={() => setIsAddTeacherOpen(true)}
          >
            <Plus size={16} />
            <span>Add faculty member</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="teachers-filters-bar">
        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            className="text-input"
            placeholder="Search teachers by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="department-tabs">
          {['All', ...departments].map(dept => (
            <button
              key={dept}
              className={`dept-tab-btn ${departmentFilter === dept ? 'active' : ''}`}
              onClick={() => setDepartmentFilter(dept)}
            >
              {dept}
            </button>
          ))}
          <button
            type="button"
            className="dept-tab-btn"
            style={{ borderStyle: 'dashed', color: 'var(--primary-600)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            onClick={() => setIsManageDeptOpen(true)}
            title="Add new department"
          >
            <Plus size={12} />
            <span>Dept</span>
          </button>
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="teachers-grid">
        {filteredTeachers.map(teacher => {
          const assignedCourses = courses.filter(c => c.teacher === teacher.name);
          return (
            <div key={teacher.name} className="teacher-card">
              <div className="teacher-card-top">
                <div className="teacher-avatar">
                  {teacher.photo && (
                    <img
                      src={teacher.photo}
                      alt={teacher.name}
                      className="teacher-photo-img"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  )}
                  <span>{teacher.avatar}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 className="teacher-name">{teacher.name}</h3>
                  <div className="teacher-role">{teacher.role}</div>
                </div>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <button
                    className="teacher-edit-btn"
                    onClick={() => {
                      setTeacherToEdit(teacher);
                      setIsEditTeacherOpen(true);
                    }}
                    title="Edit faculty details and photo"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    className="teacher-delete-btn"
                    onClick={() => handleDeleteTeacher(teacher)}
                    title={teacher.accountId ? 'Delete Teacher account & remove faculty' : 'Remove faculty member'}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="teacher-card-body">
                {teacher.accountId && (
                  <div className="teacher-meta-item">
                    <span className="meta-label">Portal Access:</span>
                    <span
                      className={`badge ${
                        teacher.accountStatus === 'active'
                          ? 'badge-active'
                          : teacher.accountStatus === 'disabled'
                          ? 'badge-inactive'
                          : 'badge-purple'
                      }`}
                      style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <ShieldCheck size={11} />
                      {teacher.accountStatus === 'active'
                        ? 'Active'
                        : teacher.accountStatus === 'disabled'
                        ? 'Disabled'
                        : 'Pending Setup'}
                    </span>
                  </div>
                )}

                <div className="teacher-meta-item">
                  <span className="meta-label">Department:</span>
                  <span className="badge badge-purple">{teacher.department || 'Not assigned'}</span>
                </div>

                <div className="teacher-meta-item">
                  <span className="meta-label">Subject / Specialty:</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--slate-700)' }}>
                    {teacher.specialty || teacher.subject || 'Not assigned'}
                  </span>
                </div>

                <div className="teacher-meta-item">
                  <span className="meta-label">Assigned Classes:</span>
                  <span className="badge badge-active" style={{ fontSize: '11px' }}>
                    {teacher.assignedClasses || teacher.assignedClass || 'Not assigned'}
                  </span>
                </div>

                <div className="teacher-meta-item">
                  <span className="meta-label">Assigned Sessions:</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--slate-700)' }}>
                    {teacher.assignedSessions || teacher.session || 'Not assigned'}
                  </span>
                </div>

                {teacher.room && (
                  <div className="teacher-meta-item">
                    <span className="meta-label">Office / Room:</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--slate-700)' }}>
                      {teacher.room}
                    </span>
                  </div>
                )}

                {teacher.phone && (
                  <div className="teacher-meta-item">
                    <span className="meta-label">Phone:</span>
                    <span style={{ fontSize: '12px', color: 'var(--slate-600)' }}>
                      {teacher.phone}
                    </span>
                  </div>
                )}

                <div className="teacher-meta-item">
                  <span className="meta-label">Assigned:</span>
                  <span className="meta-courses-count">
                    {assignedCourses.length} {assignedCourses.length === 1 ? 'course' : 'courses'}
                  </span>
                </div>

                {assignedCourses.length > 0 && (
                  <div className="assigned-courses-pills">
                    {assignedCourses.map(c => (
                      <span key={c.id} className="course-pill">
                        {c.name} ({c.code})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="teacher-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {teacher.email ? (
                  <a href={`mailto:${teacher.email}`} className="email-link">
                    <Mail size={13} />
                    <span>{teacher.email}</span>
                  </a>
                ) : (
                  <span className="email-link" style={{ cursor: 'default', opacity: 0.75 }}>
                    <ShieldCheck size={13} />
                    <span>Registered Teacher Account</span>
                  </span>
                )}

                {teacher.accountId && (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="teacher-edit-btn"
                      onClick={() => handleToggleAccount(teacher)}
                      title={teacher.accountStatus === 'disabled' ? 'Enable Teacher login access' : 'Disable Teacher login access'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 8px',
                        fontSize: '11px',
                        width: 'auto',
                        color: teacher.accountStatus === 'disabled' ? '#16a34a' : '#d97706'
                      }}
                    >
                      {teacher.accountStatus === 'disabled' ? <CheckCircle2 size={12} /> : <Ban size={12} />}
                      <span>{teacher.accountStatus === 'disabled' ? 'Enable' : 'Disable'}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-edit-btn"
                      onClick={() => handleResetAccountPwd(teacher)}
                      title="Reset Teacher password"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', fontSize: '11px', width: 'auto' }}
                    >
                      <KeyRound size={12} />
                      <span>Reset Pwd</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Teacher Modal */}
      <AddTeacherModal
        isOpen={isAddTeacherOpen}
        onClose={() => setIsAddTeacherOpen(false)}
        onAddTeacher={handleAddTeacher}
        departments={departments}
        onAddDepartment={onAddDepartment}
      />

      {/* Edit Teacher Modal */}
      <EditTeacherModal
        isOpen={isEditTeacherOpen}
        onClose={() => {
          setIsEditTeacherOpen(false);
          setTeacherToEdit(null);
        }}
        teacher={teacherToEdit}
        onSaveTeacher={handleSaveTeacher}
        departments={departments}
        onAddDepartment={onAddDepartment}
      />

      {/* Manage Departments Modal */}
      <ManageDepartmentsModal
        isOpen={isManageDeptOpen}
        onClose={() => setIsManageDeptOpen(false)}
        departments={departments}
        onAddDepartment={onAddDepartment}
        onRenameDepartment={onRenameDepartment}
        onDeleteDepartment={onDeleteDepartment}
        teachers={teachers}
      />
    </div>
  );
}
