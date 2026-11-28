import React, { useState } from 'react';
import './Sidebar.css';
import {
  LayoutGrid,
  Calendar,
  BookOpen,
  CheckSquare,
  Users,
  GraduationCap,
  HelpCircle,
  Settings,
  FolderOpen,
  ChevronsUpDown,
  Sparkles,
  X,
  Check,
  Edit2,
  LogOut,
  User
} from 'lucide-react';

export default function Sidebar({
  workspace, // 'admin' | 'teacher'
  onWorkspaceChange,
  activeNav,
  onNavChange,
  isOpen,
  onClose,
  branding = { name: 'GLOBAL', tagline: 'IALSD' },
  onUpdateBranding,
  isEditSession,
  termWidget,
  onOpenEditTermWidget,
  onOpenCustomizer,
  adminUser,
  teacherUser,
  studentUser,
  onOpenEditProfile,
  onLogout,
  isAdminUser = true,
  isTeacherUser = false
}) {
  const canSwitchWorkspace = isAdminUser || isTeacherUser;
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [isEditingBrand, setIsEditingBrand] = useState(false);
  const [brandForm, setBrandForm] = useState(branding);

  // Nav menus based on workspace
  const adminNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'profile', label: 'Admin Details', icon: User },
    { id: 'courses', label: 'Courses & sections', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: CheckSquare },
    { id: 'students', label: 'Students Details', icon: GraduationCap },
    { id: 'teachers', label: 'Teachers', icon: Users },
    { id: 'governance', label: 'Governance & Logs', icon: Settings },
  ];

  const teacherNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'profile', label: 'Teacher Details', icon: User },
    { id: 'courses', label: 'Classes & sections', icon: BookOpen },
    { id: 'attendance', label: 'Attendance sheet', icon: CheckSquare },
    { id: 'students', label: 'Students Details', icon: GraduationCap },
    { id: 'schedule', label: 'Schedule management', icon: Calendar },
    { id: 'resources', label: 'Teacher Controls', icon: FolderOpen },
  ];

  const studentNavItems = [
    { id: 'overview', label: 'Student Hub', icon: LayoutGrid },
    { id: 'profile', label: 'Student Details', icon: User },
    { id: 'students', label: 'My Results', icon: GraduationCap },
    { id: 'attendance', label: 'My Attendance', icon: CheckSquare },
    { id: 'schedule', label: 'Class schedule', icon: Calendar },
    { id: 'resources', label: 'Assignments & Notes', icon: FolderOpen },
  ];

  const currentNavItems =
    workspace === 'admin' ? adminNavItems : workspace === 'student' ? studentNavItems : teacherNavItems;

  const handleWorkspaceSelect = (newWorkspace) => {
    onWorkspaceChange(newWorkspace);
    setWorkspaceMenuOpen(false);
  };

  const handleBrandSave = (e) => {
    e.preventDefault();
    if (onUpdateBranding) {
      onUpdateBranding(brandForm);
    }
    setIsEditingBrand(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar-container ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Brand Header */}
        <div className="sidebar-brand-wrapper">
          {!isEditingBrand ? (
            <div
              className={`brand-logo-lockup ${isEditSession ? 'editable-brand' : ''}`}
              onClick={() => {
                if (isEditSession) {
                  setBrandForm(branding);
                  setIsEditingBrand(true);
                }
              }}
              title={isEditSession ? 'Click to customize institute name & tagline' : ''}
            >
              <div className="brand-icon">
                <img
                  src={branding.logoUrl || '/makaut-logo.svg'}
                  alt={`${branding.name || 'Portal'} Logo`}
                  className="brand-logo-img"
                />
              </div>
              <div className="brand-text">
                <span className="brand-name">{branding.name}</span>
                <span className="brand-tagline">{branding.tagline}</span>
              </div>
              {isEditSession && <Edit2 size={12} className="brand-edit-icon" />}
            </div>
          ) : (
            <form onSubmit={handleBrandSave} className="brand-edit-form">
              <input
                type="text"
                className="text-input brand-input"
                value={brandForm.name}
                onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                placeholder="School name"
                autoFocus
              />
              <input
                type="text"
                className="text-input brand-input-sub"
                value={brandForm.tagline}
                onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                placeholder="Tagline / ACADEMY"
              />
              <div className="brand-edit-btns">
                <button type="submit" className="btn btn-primary btn-sm">Save</button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsEditingBrand(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <button className="mobile-close-btn" onClick={onClose} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>

        {/* Workspace Switcher Selector (Admin -> All 3; Teacher -> Teacher & Student; Student -> Locked) */}
        <div className="workspace-switcher-wrapper">
          <button
            className="workspace-selector-btn"
            onClick={() => canSwitchWorkspace && setWorkspaceMenuOpen(!workspaceMenuOpen)}
            aria-expanded={workspaceMenuOpen}
            style={{ cursor: canSwitchWorkspace ? 'pointer' : 'default' }}
          >
            <div className="workspace-info">
              <span className="workspace-title">
                {workspace === 'admin' ? 'Admin workspace' : workspace === 'student' ? 'Student workspace' : 'Teacher workspace'}
              </span>
              <span className="workspace-subtitle">
                {workspace === 'admin' ? 'Institute-wide access' : workspace === 'student' ? 'My results & schedule' : 'Assigned classes only'}
              </span>
            </div>
            {canSwitchWorkspace && <ChevronsUpDown size={16} className="workspace-chevron" />}
          </button>

          {canSwitchWorkspace && workspaceMenuOpen && (
            <div className="workspace-dropdown-menu">
              <div className="workspace-dropdown-header">Switch Workspace</div>
              {isAdminUser && (
                <button
                  className={`workspace-option ${workspace === 'admin' ? 'selected' : ''}`}
                  onClick={() => handleWorkspaceSelect('admin')}
                >
                  <div>
                    <div className="option-title">Admin workspace</div>
                    <div className="option-subtitle">Institute-wide access (Courses, Teachers, Staff)</div>
                  </div>
                  {workspace === 'admin' && <Check size={16} className="check-icon" />}
                </button>
              )}

              <button
                className={`workspace-option ${workspace === 'teacher' ? 'selected' : ''}`}
                onClick={() => handleWorkspaceSelect('teacher')}
              >
                <div>
                  <div className="option-title">Teacher workspace</div>
                  <div className="option-subtitle">Assigned classes (10-A, 10-B Grade records)</div>
                </div>
                {workspace === 'teacher' && <Check size={16} className="check-icon" />}
              </button>

              <button
                className={`workspace-option ${workspace === 'student' ? 'selected' : ''}`}
                onClick={() => handleWorkspaceSelect('student')}
              >
                <div>
                  <div className="option-title">Student workspace</div>
                  <div className="option-subtitle">Student view (Results, Schedule, Resources)</div>
                </div>
                {workspace === 'student' && <Check size={16} className="check-icon" />}
              </button>
            </div>
          )}
        </div>

        {/* Navigation Sections */}
        <div className="sidebar-nav-section">
          <div className="nav-group-label">WORKSPACE</div>
          <nav className="sidebar-nav-list">
            {currentNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  className={`nav-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onNavChange(item.id);
                    if (window.innerWidth < 1024) onClose();
                  }}
                >
                  <Icon size={18} className="nav-icon" />
                  <span className="nav-label">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Motivational Term Progress Card */}
        <div
          className={`term-progress-card ${isAdminUser ? 'clickable-widget' : ''}`}
          onClick={isAdminUser ? onOpenEditTermWidget : undefined}
          title={isAdminUser ? 'Click to edit term progress & quote' : ''}
        >
          <div className="progress-card-title-row">
            <div className="progress-card-title">{termWidget?.title || 'A little progress, every day.'}</div>
            {isAdminUser && <Edit2 size={12} className="widget-edit-hint" />}
          </div>
          <div className="progress-card-meta">{termWidget?.meta || 'Fall term 2026 Week 6 of 16'}</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${termWidget?.percentage ?? 37.5}%` }} />
          </div>
          <div className="progress-dates">{termWidget?.dates || '31 Aug – 18 Dec'}</div>
        </div>

        {/* Spacer */}
        <div className="sidebar-spacer" />

        {/* Support & Settings Links */}
        <div className="sidebar-utility-links">
          <button
            className={`utility-link ${activeNav === 'help' ? 'active' : ''}`}
            onClick={() => {
              onNavChange('help');
              if (window.innerWidth < 1024) onClose();
            }}
          >
            <HelpCircle size={17} />
            <span>Help & support</span>
          </button>
          {isAdminUser && (
            <button
              className="utility-link"
              onClick={onOpenCustomizer}
              title="Open Portal Settings & Customizer"
            >
              <Settings size={17} />
              <span>Settings & Themes</span>
            </button>
          )}
          {onLogout && (
            <button
              className="utility-link utility-link-logout"
              onClick={onLogout}
              title="Sign Out & Lock Encrypted Vault"
            >
              <LogOut size={17} />
              <span>Sign out &amp; Lock</span>
            </button>
          )}
        </div>

        {/* User Profile Card */}
        <div
          className="sidebar-user-card editable-user-card"
          onClick={onOpenEditProfile}
          title="Click to edit your name, role, and persona details"
        >
          <div className="user-avatar-circle" style={{ overflow: 'hidden', padding: 0 }}>
            {(() => {
              const activeUser = workspace === 'admin' ? adminUser : workspace === 'student' ? studentUser : teacherUser;
              return activeUser?.photo ? (
                <img
                  src={activeUser.photo}
                  alt={activeUser.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (activeUser?.initials || (workspace === 'admin' ? 'AD' : workspace === 'student' ? 'ST' : 'TR'));
            })()}
          </div>
          <div className="user-details">
            <div className="user-name-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="user-name">
                {workspace === 'admin' ? (adminUser?.name || 'Administrator') : workspace === 'student' ? (studentUser?.name || 'Student') : (teacherUser?.name || 'Class Teacher')}
              </span>
              <Edit2 size={11} className="profile-edit-hint" style={{ color: 'var(--slate-400)' }} />
            </div>
            <div className="user-role">
              {workspace === 'admin' ? (adminUser?.role || 'Institute administrator') : workspace === 'student' ? (studentUser?.role || 'Student Portal') : (teacherUser?.role || 'Mathematics faculty')}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
