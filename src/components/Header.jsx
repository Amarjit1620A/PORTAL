import React, { useState } from 'react';
import './Header.css';
import { buildAcademicYearGroups } from '../utils/academicYears';
import {
  Search,
  Bell,
  Menu,
  ChevronRight,
  Sparkles,
  Calendar,
  CheckCircle2,
  Sun,
  Moon,
  Save,
  RotateCcw,
  Check,
  ShieldCheck,
  Sliders,
  GraduationCap,
  HardDrive,
  AppWindow,
  RefreshCw,
  LogOut
} from 'lucide-react';

export default function Header({
  workspace,
  onWorkspaceChange,
  activeNav,
  onOpenMobileSidebar,
  onOpenSearch,
  theme,
  onToggleTheme,
  onSaveAsDefault,
  onResetDefaults,
  academicTerm = 'Fall 2026',
  onSelectTerm,
  onOpenCustomizer,
  adminUser,
  teacherUser,
  studentUser,
  onOpenEditProfile,
  isColorFlowActive = true,
  onToggleColorFlow,
  diskSyncStatus = 'synced',
  lastSavedTime = null,
  onOpenAppWindow,
  onLogout,
  isAdminUser = true,
  isTeacherUser = false
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Data science course draft ready to launch', time: '10m ago', unread: true },
    { id: 2, title: 'Midterm schedule updated for Grade 10', time: '1h ago', unread: true },
    { id: 3, title: 'Exam scores published by Daniel Reed', time: '3h ago', unread: false }
  ]);

  const navLabels = {
    overview: workspace === 'student' ? 'Student Hub' : 'Overview',
    profile: workspace === 'student' ? 'Student Details' : workspace === 'teacher' ? 'Teacher Details' : 'Admin Details',
    schedule: workspace === 'teacher' ? 'Schedule management' : 'Class schedule',
    courses: 'Courses & sections',
    attendance: workspace === 'student' ? 'My Attendance' : workspace === 'admin' ? 'Attendance' : 'Attendance sheet',
    students: workspace === 'student' ? 'My Results' : 'Students Details',
    teachers: 'Teachers',
    governance: 'Governance & Logs',
    resources: workspace === 'student' ? 'Assignments & Notes' : workspace === 'teacher' ? 'Teacher Controls' : 'Resources',
    help: 'Help & Support'
  };

  const portalLabel =
    workspace === 'admin' ? 'Admin portal' : workspace === 'student' ? 'Student portal' : 'Teacher portal';
  const pageLabel = navLabels[activeNav] || 'Courses & sections';

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  return (
    <header className="header-container">
      <div className="header-left">
        <button
          className="mobile-hamburger-btn"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle navigation"
        >
          <Menu size={20} />
        </button>

        {/* Breadcrumb */}
        <nav className="header-breadcrumbs" aria-label="Breadcrumbs">
          <span className="crumb-parent">{portalLabel}</span>
          <ChevronRight size={14} className="crumb-separator" />
          <span className="crumb-current">{pageLabel}</span>
        </nav>
      </div>

      <div className="header-right">
        {/* Workspace Mode Switcher: Admin (All 3) · Teacher (Teacher/Student) · Student (Locked) */}
        {(isAdminUser || isTeacherUser) && (
          <div className="workspace-mode-toggle" title="Switch workspace mode">
            {isAdminUser && (
              <button
                type="button"
                className={`mode-toggle-btn ${workspace === 'admin' ? 'active' : ''}`}
                onClick={() => onWorkspaceChange && onWorkspaceChange('admin')}
                title="Switch to Admin Workspace"
              >
                <ShieldCheck size={13} />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              className={`mode-toggle-btn ${workspace === 'teacher' ? 'active' : ''}`}
              onClick={() => onWorkspaceChange && onWorkspaceChange('teacher')}
              title="Switch to Class Teacher Workspace"
            >
              <GraduationCap size={13} />
              <span>Teacher</span>
            </button>
            <button
              type="button"
              className={`mode-toggle-btn ${workspace === 'student' ? 'active' : ''}`}
              onClick={() => onWorkspaceChange && onWorkspaceChange('student')}
              title="Preview Student Workspace"
            >
              <span>Student</span>
            </button>
          </div>
        )}

        {/* Master Save as Default Actions */}
        <div className="admin-actions-pill-group">
          <div
            className={workspace === 'admin' ? 'admin-badge-indicator' : 'teacher-badge-indicator'}
            onClick={onOpenEditProfile}
            style={{ cursor: 'pointer' }}
            title={
              workspace === 'student'
                ? `Student: ${studentUser?.name || 'Student'}`
                : workspace === 'teacher'
                ? `Teacher: ${teacherUser?.name || 'Class Teacher'}`
                : `Admin: ${adminUser?.name || 'Administrator'}`
            }
          >
            {workspace === 'student' ? (
              <>
                <GraduationCap size={14} className="teacher-cap-icon" />
                <span>Student: {studentUser?.name?.split(' ')[0] || 'Student'}</span>
              </>
            ) : workspace === 'teacher' ? (
              <>
                <GraduationCap size={14} className="teacher-cap-icon" />
                <span>Teacher: {teacherUser?.name?.split(' ')[0] || 'Teacher'} ({teacherUser?.assignedClass ? teacherUser.assignedClass.replace('Grade ', '') : '10-A'})</span>
              </>
            ) : (
              <>
                <ShieldCheck size={14} className="admin-shield-icon" />
                <span>Admin: {adminUser?.name?.split(' ')[0] || 'Admin'}</span>
              </>
            )}
          </div>

          {/* Live Disk Folder Sync Status Indicator */}
          <div
            className={`folder-sync-status-pill ${diskSyncStatus === 'saving' ? 'saving' : diskSyncStatus === 'error' ? 'error' : 'synced'}`}
            title={`Encrypted Vault Sync (AES-256-GCM): ${diskSyncStatus === 'saving' ? 'Encrypting & writing changes to encrypted-vault/...' : 'All edits are AES-256-GCM encrypted in encrypted-vault/'}${lastSavedTime ? ` · Last: ${lastSavedTime}` : ''}`}
          >
            {diskSyncStatus === 'saving' ? (
              <RefreshCw size={11} className="spin-icon" />
            ) : diskSyncStatus === 'error' ? (
              <HardDrive size={11} style={{ color: '#ef4444' }} />
            ) : (
              <CheckCircle2 size={11} style={{ color: '#10b981' }} />
            )}
            <span>
              {diskSyncStatus === 'saving'
                ? 'Saving...'
                : diskSyncStatus === 'unsaved'
                ? 'Unsaved Edits'
                : diskSyncStatus === 'error'
                ? 'Vault sync err'
                : 'Saved in Vault'}
            </span>
          </div>

          {isAdminUser && (
            <button
              className="btn-save-master-default"
              onClick={onSaveAsDefault}
              title="Store all current changes permanently in encrypted local database"
            >
              <Save size={13} />
              <span>Save as Default</span>
            </button>
          )}

          {isAdminUser && (
            <>
              {/* Special Desktop App Window Mode */}
              <button
                type="button"
                className="btn-open-app-window"
                onClick={onOpenAppWindow}
                title="Launch GLOBAL Portal in Special Standalone Desktop App Window (Edge App Mode)"
              >
                <AppWindow size={13} style={{ color: 'var(--primary-600)' }} />
                <span>App Mode</span>
              </button>

              <button
                className="btn-reset-master-default"
                onClick={onResetDefaults}
                title="Reset portal data back to factory defaults"
              >
                <RotateCcw size={13} />
              </button>
            </>
          )}
        </div>

        {/* Global Search Bar */}
        <div className="header-search-box" onClick={onOpenSearch}>
          <Search size={15} className="search-icon" />
          <input
            type="text"
            readOnly
            placeholder="Search your workspace"
            className="search-input"
          />
          <kbd className="search-shortcut">⌘ K</kbd>
        </div>

        {/* Academic Year Dropdown Pill (Selectable by Admin, Teacher & Student; Editable only by Admin) */}
        <div className="term-selector-pill" title="Select active academic year (2026-27 to 2050+ & 50-yr reverse)">
          <Calendar size={13} className="term-calendar-icon" />
          <select
            className="term-select-dropdown"
            value={academicTerm}
            onChange={(e) => onSelectTerm && onSelectTerm(e.target.value)}
            title="Select academic year"
          >
            {(() => {
              const { forwardYears, reverseYears, allYears } = buildAcademicYearGroups();
              return (
                <>
                  {!allYears.includes(academicTerm) && (
                    <option value={academicTerm}>{academicTerm}</option>
                  )}
                  <optgroup label="2026-27 to 2050-51 & Forward (+50)">
                    {forwardYears.map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Previous 50 Academic Years (Reverse)">
                    {reverseYears.map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </optgroup>
                </>
              );
            })()}
          </select>
        </div>

        {/* Color Flow Smooth Animation Controller */}
        <button
          type="button"
          className={`btn-color-flow-toggle ${isColorFlowActive ? 'active' : ''}`}
          onClick={onToggleColorFlow}
          title={isColorFlowActive ? "Color Flow Animation: Active (Click to pause)" : "Color Flow Animation: Paused (Click to start)"}
          aria-label="Toggle Color Flow Animation"
        >
          <Sparkles size={13} className={isColorFlowActive ? "flow-sparkle-spin" : ""} />
          <span>{isColorFlowActive ? "🌈 Color Flow: ON" : "Color Flow: OFF"}</span>
        </button>

        {/* Theme Mode Toggle (Light / Dark) */}
        <button
          className="header-icon-btn theme-toggle-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle dark mode"
        >
          {theme === 'dark' ? <Sun size={17} className="sun-icon" /> : <Moon size={17} />}
        </button>

        {/* Portal Customizer & Theme Settings (Admin Only) */}
        {isAdminUser && (
          <button
            className="header-icon-btn settings-toggle-btn"
            onClick={onOpenCustomizer}
            title="Open Portal Customizer & Theme Settings"
            aria-label="Open settings"
          >
            <Sliders size={17} />
          </button>
        )}

        {/* Notifications Icon with popover */}
        <div className="notification-wrapper">
          <button
            className="header-icon-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="View notifications"
          >
            <Bell size={18} />
            {notifications.some(n => n.unread) && <span className="notification-dot" />}
          </button>

          {showNotifications && (
            <div className="notifications-dropdown">
              <div className="notifications-header">
                <span className="notifications-title">Notifications</span>
                <button className="mark-read-btn" onClick={markAllRead}>
                  Mark all as read
                </button>
              </div>
              <div className="notifications-list">
                {notifications.map(item => (
                  <div key={item.id} className={`notification-item ${item.unread ? 'unread' : ''}`}>
                    <div className="item-dot" />
                    <div className="item-content">
                      <p className="item-text">{item.title}</p>
                      <span className="item-time">{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sign Out & Lock Vault */}
        {onLogout && (
          <button
            type="button"
            className="header-icon-btn header-logout-btn"
            onClick={onLogout}
            title="Sign Out & Lock Encrypted Vault"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        )}

        {/* User Avatar Chip */}
        <div
          className="header-avatar-badge"
          onClick={onOpenEditProfile}
          style={{ cursor: 'pointer', overflow: 'hidden', padding: 0 }}
          title={workspace === 'admin' ? `${adminUser?.name || 'Olivia Chen'} (Click to edit persona)` : `${teacherUser?.name || 'Daniel Reed'} (Click to edit persona)`}
        >
          {workspace === 'admin' ? (
            adminUser?.photo ? (
              <img
                src={adminUser.photo}
                alt={adminUser.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (adminUser?.initials || 'OC')
          ) : (
            teacherUser?.photo ? (
              <img
                src={teacherUser.photo}
                alt={teacherUser.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (teacherUser?.initials || 'DR')
          )}
        </div>
      </div>
    </header>
  );
}
