import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CoursesSectionsView from './components/CoursesSectionsView';
import StudentsResultsView from './components/StudentsResultsView';
import OverviewView from './components/OverviewView';
import AttendanceView from './components/AttendanceView';
import ScheduleView from './components/ScheduleView';
import TeachersView from './components/TeachersView';
import CreateCourseModal from './components/CreateCourseModal';
import AddSectionModal from './components/AddSectionModal';
import SearchModal from './components/SearchModal';
import ReportModal from './components/ReportModal';
import PortalCustomizerDrawer from './components/PortalCustomizerDrawer';
import EditTermWidgetModal from './components/EditTermWidgetModal';
import EditProfileModal from './components/EditProfileModal';
import MonumentsLoadingScreen from './components/MonumentsLoadingScreen';
import StudentHubView from './components/StudentHubView';
import AdminGovernanceView from './components/AdminGovernanceView';
import TeacherControlPanel from './components/TeacherControlPanel';
import Toast from './components/Toast';
import AuthPortal from './components/AuthPortal';
import PreLoginPortal from './components/PreLoginPortal';
import ProfileDetailsView from './components/ProfileDetailsView';
import HelpSupportView from './components/HelpSupportView';

import savedDefaultsData from './data/savedDefaults.json';

import {
  INITIAL_COURSES,
  INITIAL_SECTIONS,
  INITIAL_STUDENTS,
  INITIAL_ANNOUNCEMENTS,
  TEACHERS_LIST,
  INITIAL_DEPARTMENTS
} from './data/portalData';

import {
  fetchAuthStatus,
  fetchEncryptedDefaults,
  saveEncryptedDefaults,
  resetEncryptedDefaults,
  logoutUser,
  setStoredSessionToken
} from './utils/authClient';

import {
  saveEncryptedPortalCache,
  loadEncryptedPortalCache,
  clearEncryptedPortalCache,
  clearLegacyPlaintextPortalStorage
} from './utils/clientVaultCrypto';

import {
  resetStaticColorTheme
} from './utils/colorFlowEngine';
import { buildAcademicYearGroups, DEFAULT_ACADEMIC_YEAR } from './utils/academicYears';
import { applyAdaptiveHardwareProfile } from './utils/hardwareOptimizer';

const VALID_NAV_ITEMS = [
  'overview',
  'profile',
  'schedule',
  'courses',
  'attendance',
  'students',
  'teachers',
  'governance',
  'resources',
  'grades',
  'reports',
  'directory',
  'departments',
  'help'
];

const TEACHER_ALLOWED_NAVS = [
  'overview',
  'profile',
  'courses',
  'attendance',
  'students',
  'schedule',
  'resources',
  'help'
];

const STUDENT_ALLOWED_NAVS = [
  'overview',
  'profile',
  'students',
  'attendance',
  'schedule',
  'resources',
  'help'
];

const DEFAULT_STUDENT_USER = {
  name: 'Student',
  role: 'Student Portal',
  assignedClass: 'Grade 10-A',
  email: '',
  initials: 'ST'
};

const DEFAULT_ADMIN_USER = {
  name: 'Olivia Chen',
  role: 'Institute administrator',
  initials: 'OC',
  photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80'
};

const DEFAULT_TEACHER_USER = {
  name: 'Daniel Reed',
  role: 'Mathematics faculty & 10-A Head',
  department: 'Mathematics',
  assignedClass: 'Grade 10-A',
  email: 'd.reed@aster.edu',
  initials: 'DR',
  photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80'
};

const DEFAULT_TERM_WIDGET = {
  title: 'A little progress, every day.',
  meta: 'Fall term 2026 Week 6 of 16',
  dates: '31 Aug – 18 Dec',
  percentage: 37.5
};

function hydrateStudentsList(rawList) {
  const list = Array.isArray(rawList) ? rawList : INITIAL_STUDENTS;
  return list.map(st => {
    if (st.photo) return st;
    const match = INITIAL_STUDENTS.find(s => s.id === st.id || s.name === st.name);
    return {
      ...st,
      photo: match?.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'
    };
  });
}

function hydrateTeachersList(rawList) {
  const list = Array.isArray(rawList) ? rawList : TEACHERS_LIST;
  return list.map(tc => {
    if (tc.photo) return tc;
    const match = TEACHERS_LIST.find(t => t.name === tc.name);
    return {
      ...tc,
      photo: match?.photo || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80'
    };
  });
}

class PortalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    // Never expose raw error messages or internal state on crash
    return { hasError: true };
  }
  componentDidCatch() {
    const el = document.getElementById('pre-splash');
    if (el) el.remove();
    // Lock/wipe transient browser caches on crash so zero data is exposed or shared
    try {
      clearLegacyPlaintextPortalStorage();
      clearEncryptedPortalCache();
    } catch {
      // Ignore cleanup errors
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '24px', background: 'var(--bg-app, #0b1220)', color: 'var(--slate-800, #e2e8f0)', textAlign: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '18px' }}>Safe Recovery Mode — No Data Shared</h2>
          <p style={{ margin: 0, opacity: 0.85, fontSize: '13px', maxWidth: '460px' }}>
            The portal encountered an unexpected error. All local caches have been locked and zero data was shared or exposed.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-primary" onClick={() => this.setState({ hasError: false })}>Retry View</button>
            <button type="button" className="btn btn-secondary" onClick={() => this.props.onResetNav && this.props.onResetNav()}>Go to Overview</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  // Authentication & Encrypted Vault Session State
  const [authChecking, setAuthChecking] = useState(true);
  const [authUser, setAuthUser] = useState(null);
  const [authMeta, setAuthMeta] = useState(null);
  const isVaultHydratedRef = useRef(false);
  const isInitialSyncSkipRef = useRef(true);

  // Theme state (light / dark)
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('portal_theme') || savedDefaultsData?.theme || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portal_theme', theme);
  }, [theme]);

  const [branding, setBranding] = useState(() => savedDefaultsData?.branding || { name: 'GLOBAL', tagline: 'IALSD' });
  const [workspace, setWorkspace] = useState(() => savedDefaultsData?.workspace || 'admin');

  const [activeNav, setActiveNav] = useState('overview');

  const isAdmin = authUser?.role === 'Admin';
  const isTeacher = authUser?.role === 'Teacher';
  const isStudent = authUser?.role === 'Student';
  const effectiveWorkspace = isAdmin
    ? workspace
    : isTeacher
    ? workspace === 'student'
      ? 'student'
      : 'teacher'
    : 'student';

  const handleNavChange = (nav) => {
    const allowed = isStudent ? STUDENT_ALLOWED_NAVS : TEACHER_ALLOWED_NAVS;
    let safeNav = !isAdmin && !allowed.includes(nav) ? 'students' : nav;
    if (effectiveWorkspace === 'admin' && safeNav === 'schedule') {
      safeNav = 'overview';
    }
    setActiveNav(safeNav);
    if (typeof window !== 'undefined') {
      window.location.hash = safeNav;
    }
  };

  useEffect(() => {
    const handleHashChange = () => {
      if (typeof window !== 'undefined' && window.location.hash) {
        const hash = window.location.hash.replace('#', '').trim().toLowerCase();
        if (VALID_NAV_ITEMS.includes(hash)) {
          const allowed = isStudent ? STUDENT_ALLOWED_NAVS : TEACHER_ALLOWED_NAVS;
          if (!isAdmin && !allowed.includes(hash)) {
            setActiveNav('students');
          } else {
            setActiveNav(hash);
          }
        }
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [isAdmin, isStudent]);

  useEffect(() => {
    if (branding?.browserTitle) {
      document.title = branding.browserTitle;
    } else if (branding?.name) {
      document.title = `${branding.name} ${branding.tagline || ''} — Portal`.trim();
    }
    if (branding?.logoUrl) {
      const link = document.querySelector("link[rel~='icon']");
      if (link) link.href = branding.logoUrl;
    }
  }, [branding]);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeCourseId, setActiveCourseId] = useState('mat-101');
  const [activeStudentId, setActiveStudentId] = useState('AST-1024');

  const [academicTerm, setAcademicTerm] = useState(() => savedDefaultsData?.academicTerm || DEFAULT_ACADEMIC_YEAR);
  const [termWidget, setTermWidget] = useState(() => savedDefaultsData?.termWidget || DEFAULT_TERM_WIDGET);
  const [announcements, setAnnouncements] = useState(() => savedDefaultsData?.announcements || INITIAL_ANNOUNCEMENTS);
  const [upcomingNotice, setUpcomingNotice] = useState(
    () => savedDefaultsData?.upcomingNotice || 'Mathematics Midterm Assessment scheduled for 12 October in Hall B & Lab 3.'
  );
  const [primaryColor, setPrimaryColor] = useState(() => savedDefaultsData?.primaryColor || '#4f46e5');

  const [adminUser, setAdminUser] = useState(() => ({
    ...DEFAULT_ADMIN_USER,
    ...(savedDefaultsData?.adminUser || {})
  }));

  const [teacherUser, setTeacherUser] = useState(() => ({
    ...DEFAULT_TEACHER_USER,
    ...(savedDefaultsData?.teacherUser || {})
  }));

  const [studentUser, setStudentUser] = useState(() => ({
    ...DEFAULT_STUDENT_USER,
    ...(savedDefaultsData?.studentUser || {})
  }));

  const [splashEnabled, setSplashEnabled] = useState(() => savedDefaultsData?.splashEnabled ?? true);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('persona');

  const [courses, setCourses] = useState(() => savedDefaultsData?.courses || INITIAL_COURSES);
  const [sections, setSections] = useState(() => savedDefaultsData?.sections || INITIAL_SECTIONS);
  const [students, setStudents] = useState(() => hydrateStudentsList(savedDefaultsData?.students));
  const [teachers, setTeachers] = useState(() => hydrateTeachersList(savedDefaultsData?.teachers));
  const [departments, setDepartments] = useState(() => savedDefaultsData?.departments || INITIAL_DEPARTMENTS);
  const [timetables, setTimetables] = useState(() => savedDefaultsData?.timetables || null);
  const [attendanceByDate, setAttendanceByDate] = useState(() => savedDefaultsData?.attendanceByDate || {});
  const [systemLimits, setSystemLimits] = useState(
    () =>
      savedDefaultsData?.systemLimits || {
        maxAdmins: 30,
        maxTeachers: 160,
        maxStudentsPerSubjectSession: 1600,
        maxStudentsPerClass: 1600,
        customClassCapacities: {}
      }
  );
  const [mentorAssignments, setMentorAssignments] = useState(() => savedDefaultsData?.mentorAssignments || {});
  const [academicSessions, setAcademicSessions] = useState(
    () =>
      savedDefaultsData?.academicSessions ||
      buildAcademicYearGroups().forwardYears.slice(0, 25)
  );
  const [teacherRequests, setTeacherRequests] = useState(() => savedDefaultsData?.teacherRequests || []);
  const [activityLogs, setActivityLogs] = useState(() => savedDefaultsData?.activityLogs || []);
  const [studentSubmissions, setStudentSubmissions] = useState(() => savedDefaultsData?.studentSubmissions || []);
  const [studentMarksheets, setStudentMarksheets] = useState(() => savedDefaultsData?.studentMarksheets || []);
  const [studentPermissions, setStudentPermissions] = useState(() => savedDefaultsData?.studentPermissions || {});

  const [diskSyncStatus, setDiskSyncStatus] = useState('synced');
  const [lastSavedTime, setLastSavedTime] = useState(null);

  // Modals & Drawer state
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isTermWidgetModalOpen, setIsTermWidgetModalOpen] = useState(false);

  // 7 Monuments loading screen & interactive tour state
  const [isLoadingScreen, setIsLoadingScreen] = useState(true);
  const [isMonumentsTourOpen, setIsMonumentsTourOpen] = useState(false);

  // Pre-login landing portal vs Log in gate (open directly to Login Page on refresh/reopen once a portal was selected)
  const [showAuthGate, setShowAuthGate] = useState(() => {
    try {
      return Boolean(localStorage.getItem('global_last_portal_role'));
    } catch {
      return false;
    }
  });
  const [authInitialRole, setAuthInitialRole] = useState(() => {
    try {
      return localStorage.getItem('global_last_portal_role') || 'Student';
    } catch {
      return 'Student';
    }
  });
  const [authInitialMode, setAuthInitialMode] = useState('signin');

  // Toast & Audit Log helpers
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => setToastMessage(msg);
  const logActivity = useCallback((action, target = '', details = '') => {
    const actorName = authUser?.name || adminUser?.name || 'System';
    const actorRole = authUser?.role || (effectiveWorkspace === 'admin' ? 'Admin' : effectiveWorkspace === 'student' ? 'Student' : 'Teacher');
    setActivityLogs((prev) => [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorName,
        actorRole,
        actorRegNo: authUser?.regNo || '',
        action,
        target,
        details
      },
      ...prev.slice(0, 299)
    ]);
  }, [authUser, adminUser, effectiveWorkspace]);

  // Apply decrypted snapshot from encrypted-vault/portal-data.enc & encrypted browser cache
  const applyPortalSnapshot = (snap) => {
    if (!snap || typeof snap !== 'object') return;
    if (snap.theme) setTheme(snap.theme);
    if (snap.workspace) setWorkspace(snap.workspace);
    if (snap.primaryColor) setPrimaryColor(snap.primaryColor);
    if (snap.academicTerm) setAcademicTerm(snap.academicTerm);

    const hashNav =
      typeof window !== 'undefined' && window.location.hash
        ? window.location.hash.replace('#', '').trim().toLowerCase()
        : '';
    if (VALID_NAV_ITEMS.includes(hashNav)) {
      setActiveNav(hashNav);
    } else if (snap.activeNav && VALID_NAV_ITEMS.includes(snap.activeNav)) {
      setActiveNav(snap.activeNav);
    }

    if (snap.branding) setBranding(snap.branding);
    if (snap.adminUser) setAdminUser({ ...DEFAULT_ADMIN_USER, ...snap.adminUser });
    if (snap.teacherUser) setTeacherUser({ ...DEFAULT_TEACHER_USER, ...snap.teacherUser });
    if (snap.studentUser) setStudentUser({ ...DEFAULT_STUDENT_USER, ...snap.studentUser });
    if (typeof snap.splashEnabled === 'boolean') setSplashEnabled(snap.splashEnabled);
    if (snap.termWidget) setTermWidget(snap.termWidget);
    if (snap.upcomingNotice) setUpcomingNotice(snap.upcomingNotice);
    if (Array.isArray(snap.announcements)) setAnnouncements(snap.announcements);
    if (Array.isArray(snap.courses)) setCourses(snap.courses);
    if (Array.isArray(snap.sections)) setSections(snap.sections);
    if (Array.isArray(snap.students)) setStudents(hydrateStudentsList(snap.students));
    if (Array.isArray(snap.teachers)) setTeachers(hydrateTeachersList(snap.teachers));
    if (Array.isArray(snap.departments)) setDepartments(snap.departments);
    if (snap.timetables && typeof snap.timetables === 'object') setTimetables(snap.timetables);
    if (snap.attendanceByDate && typeof snap.attendanceByDate === 'object') setAttendanceByDate(snap.attendanceByDate);
    if (snap.systemLimits && typeof snap.systemLimits === 'object') setSystemLimits(snap.systemLimits);
    if (snap.mentorAssignments && typeof snap.mentorAssignments === 'object') setMentorAssignments(snap.mentorAssignments);
    if (Array.isArray(snap.academicSessions)) setAcademicSessions(snap.academicSessions);
    if (Array.isArray(snap.teacherRequests)) setTeacherRequests(snap.teacherRequests);
    if (Array.isArray(snap.activityLogs)) setActivityLogs(snap.activityLogs);
    if (Array.isArray(snap.studentSubmissions)) setStudentSubmissions(snap.studentSubmissions);
    if (Array.isArray(snap.studentMarksheets)) setStudentMarksheets(snap.studentMarksheets);
    if (snap.studentPermissions && typeof snap.studentPermissions === 'object') setStudentPermissions(snap.studentPermissions);
    if (snap.savedAt) {
      setLastSavedTime(new Date(snap.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
  };

  // Auto-decrypt encrypted disk vault & encrypted browser storage on authenticated open
  const decryptAndHydrateVault = async (user) => {
    clearLegacyPlaintextPortalStorage();
    const localEncrypted = loadEncryptedPortalCache(user?.id);
    const diskRes = await fetchEncryptedDefaults();
    const diskData = diskRes.ok && diskRes.data?.success ? diskRes.data.data : null;

    const localTime = localEncrypted?.savedAt ? new Date(localEncrypted.savedAt).getTime() : 0;
    const diskTime = diskData?.savedAt ? new Date(diskData.savedAt).getTime() : 0;

    let chosen = null;
    if (diskData && diskTime >= localTime) {
      chosen = diskData;
    } else if (localEncrypted) {
      chosen = localEncrypted;
    } else if (diskData) {
      chosen = diskData;
    }

    if (chosen) {
      applyPortalSnapshot(chosen);
      saveEncryptedPortalCache(user.id, chosen);
    }

    // Enforce authenticated role-based workspace & persona identity with full record hydration
    if (user?.role === 'Teacher') {
      setWorkspace('teacher');
      setActiveNav((prev) => (TEACHER_ALLOWED_NAVS.includes(prev) ? prev : 'students'));
      const sourceTeachers = Array.isArray(chosen?.teachers) ? hydrateTeachersList(chosen.teachers) : teachers;
      const matchedTeacher = sourceTeachers.find(
        (t) =>
          (user.regNo && t.regNo && t.regNo.toLowerCase() === user.regNo.toLowerCase()) ||
          (user.email && t.email && t.email.toLowerCase() === user.email.toLowerCase()) ||
          (user.name && t.name && t.name.toLowerCase() === user.name.toLowerCase())
      );
      setTeacherUser((prev) => ({
        ...prev,
        ...(matchedTeacher || {}),
        name: user.name || matchedTeacher?.name || prev.name,
        email: user.email || matchedTeacher?.email || prev.email,
        regNo: user.regNo || matchedTeacher?.regNo || prev.regNo || '',
        department: user.department || matchedTeacher?.department || prev.department,
        assignedClass: user.assignedClass || matchedTeacher?.assignedClass || prev.assignedClass,
        assignedClasses: matchedTeacher?.assignedClasses || prev.assignedClasses || [],
        assignedSessions: matchedTeacher?.assignedSessions || prev.assignedSessions || [],
        subject: matchedTeacher?.subject || prev.subject || '',
        subjects: matchedTeacher?.subjects || prev.subjects || [],
        role: matchedTeacher?.role || prev.role || 'Faculty member',
        initials: (user.name || matchedTeacher?.name || prev.name || 'TR')
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      }));
    } else if (user?.role === 'Student') {
      setWorkspace('student');
      setActiveNav((prev) => (STUDENT_ALLOWED_NAVS.includes(prev) ? prev : 'overview'));
      const sourceStudents = Array.isArray(chosen?.students) ? hydrateStudentsList(chosen.students) : students;
      const matchedStudent = sourceStudents.find(
        (s) =>
          (user.regNo && s.regNo && s.regNo.toLowerCase() === user.regNo.toLowerCase()) ||
          (user.email && s.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
          (user.name && s.name && s.name.toLowerCase() === user.name.toLowerCase())
      );
      if (matchedStudent?.id) {
        setActiveStudentId(matchedStudent.id);
      }
      setStudentUser((prev) => ({
        ...prev,
        ...(matchedStudent || {}),
        name: user.name || matchedStudent?.name || prev.name,
        email: user.email || matchedStudent?.email || prev.email,
        regNo: user.regNo || matchedStudent?.regNo || prev.regNo || '',
        rollNo: matchedStudent?.rollNo || prev.rollNo || '',
        studentId: matchedStudent?.id || prev.studentId || '',
        gpa: matchedStudent?.gpa ?? prev.gpa,
        attendance: matchedStudent?.attendance ?? prev.attendance,
        department: user.department || matchedStudent?.department || prev.department || 'General',
        assignedClass: user.assignedClass || matchedStudent?.assignedClass || prev.assignedClass,
        academicSession: matchedStudent?.academicSession || user.academicSession || chosen?.academicTerm || academicTerm,
        subjectMarks: matchedStudent?.subjectMarks || prev.subjectMarks || {},
        role: 'Student',
        initials: (user.name || matchedStudent?.name || prev.name || 'ST')
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      }));
    } else if (user?.role === 'Admin') {
      setAdminUser((prev) => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
        regNo: user.regNo || prev.regNo || '',
        isOwner: Boolean(user.isOwner),
        department: prev.department || 'Administration',
        role: user.isOwner ? 'Primary Institute Administrator' : (prev.role || 'Institute administrator'),
        initials: (user.name || prev.name || 'AD')
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      }));
    }

    isInitialSyncSkipRef.current = true;
    isVaultHydratedRef.current = true;
  };

  // Require fresh login on every page refresh (clear active session token on load)
  useEffect(() => {
    let active = true;
    clearLegacyPlaintextPortalStorage();
    setStoredSessionToken('');

    const handleCrashIsolation = () => {
      try {
        clearLegacyPlaintextPortalStorage();
      } catch {
        // Ignore cleanup error
      }
    };
    window.addEventListener('error', handleCrashIsolation);
    window.addEventListener('unhandledrejection', handleCrashIsolation);

    fetchAuthStatus()
      .then(async (res) => {
        if (!active) return;
        const meta = res.data || {};
        setAuthMeta(meta);

        if (res.ok && meta.authenticated && meta.user) {
          try {
            await decryptAndHydrateVault(meta.user);
          } catch {
            isVaultHydratedRef.current = true;
          }
          if (!active) return;
          setAuthUser(meta.user);
          setIsLoadingScreen(false);
        } else if (res.ok && meta.authenticated === false) {
          setStoredSessionToken('');
          setAuthUser(null);
        } else {
          setAuthUser(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
      window.removeEventListener('error', handleCrashIsolation);
      window.removeEventListener('unhandledrejection', handleCrashIsolation);
    };
  }, []);

  const handleAuthenticated = async (user, vaultInfo) => {
    try {
      if (user?.role) {
        localStorage.setItem('global_last_portal_role', user.role);
        const key = `global_remembered_hint_${user.role}`;
        const existing = JSON.parse(localStorage.getItem(key) || '{}');
        localStorage.setItem(
          key,
          JSON.stringify({
            ...existing,
            regNo: user.regNo || existing.regNo || '',
            email: user.email || existing.email || '',
            specialCode: user.role === 'Admin' ? (existing.specialCode || user.specialCode || '') : existing.specialCode || ''
          })
        );
      }
    } catch {
      // Ignore storage errors
    }
    setAuthMeta((prev) => ({
      ...(prev || {}),
      hasUsers: true,
      vault: vaultInfo || prev?.vault
    }));
    try {
      await decryptAndHydrateVault(user);
    } catch {
      isVaultHydratedRef.current = true;
    }
    setAuthUser(user);
    setIsLoadingScreen(true);
    showToast(`🔓 Welcome ${user.name}! Encrypted local vault auto-decrypted.`);
  };

  const handleLogout = async () => {
    const lastRole = authUser?.role || authInitialRole || 'Student';
    isVaultHydratedRef.current = false;
    isInitialSyncSkipRef.current = true;
    setIsEditProfileOpen(false);
    setIsCustomizerOpen(false);
    setIsLoadingScreen(false);
    setAuthInitialRole(lastRole);
    setAuthInitialMode('signin');
    setShowAuthGate(true);
    try {
      await logoutUser();
    } catch {
      // Ignore network errors on logout
    }
    setStoredSessionToken('');
    setAuthUser(null);
    fetchAuthStatus().then((res) => {
      if (res.ok && res.data) setAuthMeta(res.data);
    }).catch(() => {});
  };

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (authUser) {
        showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`);
      }
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-600', primaryColor);
  }, [primaryColor]);

  // Build full portal snapshot payload for encrypted sync
  const buildConfigPayload = useCallback(() => ({
    savedAt: new Date().toISOString(),
    theme,
    workspace,
    primaryColor,
    academicTerm,
    activeNav,
    branding,
    adminUser,
    teacherUser,
    studentUser,
    splashEnabled,
    termWidget,
    upcomingNotice,
    announcements,
    courses,
    sections,
    students,
    teachers,
    departments,
    timetables,
    attendanceByDate,
    systemLimits,
    mentorAssignments,
    academicSessions,
    teacherRequests,
    activityLogs,
    studentSubmissions,
    studentMarksheets,
    studentPermissions
  }), [
    theme, workspace, primaryColor, academicTerm, activeNav, branding,
    adminUser, teacherUser, studentUser, splashEnabled, termWidget, upcomingNotice, announcements,
    courses, sections, students, teachers, departments, timetables, attendanceByDate,
    systemLimits, mentorAssignments, academicSessions, teacherRequests, activityLogs,
    studentSubmissions, studentMarksheets, studentPermissions
  ]);

  // ========================================================
  // MANUAL SAVE-AS-DEFAULT VAULT MODE (No auto-write on edits)
  // Edits stay in active memory until user clicks "Save as Default".
  // ========================================================
  useEffect(() => {
    if (!authUser || !isVaultHydratedRef.current) return;
    if (isInitialSyncSkipRef.current) {
      isInitialSyncSkipRef.current = false;
      return;
    }
    setDiskSyncStatus('unsaved');
  }, [authUser, buildConfigPayload]);

  // ========================================================
  // CONTINUOUS 10-BIT WIDE-GAMUT COLOR FLOW ANIMATION ENGINE
  // Smoothly shifts both full background & accent colors at ~60fps
  // ========================================================
  const [isColorFlowActive, setIsColorFlowActive] = useState(() => {
    const saved = localStorage.getItem('portal_color_flow');
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem('portal_color_flow', JSON.stringify(isColorFlowActive));
    resetStaticColorTheme(primaryColor, theme === 'dark');
  }, [isColorFlowActive, primaryColor, theme]);

  // Calibrate per-device hardware performance tier & display bit depth dynamically
  useEffect(() => {
    applyAdaptiveHardwareProfile();
    const mqlMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mqlGamut = window.matchMedia?.('(color-gamut: rec2020)');
    const onChange = () => applyAdaptiveHardwareProfile();
    mqlMotion?.addEventListener?.('change', onChange);
    mqlGamut?.addEventListener?.('change', onChange);
    return () => {
      mqlMotion?.removeEventListener?.('change', onChange);
      mqlGamut?.removeEventListener?.('change', onChange);
    };
  }, []);

  const toggleColorFlow = () => {
    setIsColorFlowActive(prev => {
      const next = !prev;
      if (!next) {
        resetStaticColorTheme(primaryColor, theme === 'dark');
      }
      if (authUser) {
        showToast(next ? '🌈 10-bit Color Flow: Active' : '⏸ Color Flow: Paused');
      }
      return next;
    });
  };

  // Rename department handler
  const handleRenameDepartment = (oldName, newName) => {
    setDepartments(prev => prev.map(d => (d === oldName ? newName : d)));
    setTeachers(prev => prev.map(t => (t.department === oldName ? { ...t, department: newName } : t)));
    setCourses(prev => prev.map(c => (c.department === oldName ? { ...c, department: newName } : c)));
    showToast(`Renamed department "${oldName}" to "${newName}".`);
  };

  // Announcement update handler
  const handleUpdateAnnouncement = (updatedAnn) => {
    setAnnouncements(prev => prev.map(a => (a.id === updatedAnn.id ? updatedAnn : a)));
    showToast(`Updated announcement: "${updatedAnn.title}"`);
  };

  // Handle saving user profile persona
  const handleSaveProfile = (newProfile) => {
    if (effectiveWorkspace === 'student') {
      setStudentUser(newProfile);
      showToast(`Student profile updated to ${newProfile.name}`);
    } else if (effectiveWorkspace === 'teacher') {
      setTeacherUser(newProfile);
      showToast(`Teacher persona updated to ${newProfile.name}`);
    } else {
      setAdminUser(newProfile);
      showToast(`Administrator persona updated to ${newProfile.name}`);
    }
  };

  // Sync Teacher-created Student directly into live Attendance Sheet & Students Details
  const handleStudentProvisioned = (studentEntry) => {
    if (!studentEntry) return;
    setStudents((prev) => {
      const exists = prev.some(
        (s) =>
          (s.regNo && studentEntry.regNo && s.regNo === studentEntry.regNo) ||
          (s.email && studentEntry.email && s.email.toLowerCase() === studentEntry.email.toLowerCase())
      );
      if (exists) {
        return prev.map((s) =>
          (s.regNo && studentEntry.regNo && s.regNo === studentEntry.regNo) ||
          (s.email && studentEntry.email && s.email.toLowerCase() === studentEntry.email.toLowerCase())
            ? { ...s, ...studentEntry }
            : s
        );
      }
      return [studentEntry, ...prev];
    });
  };

  // Sync Student self-directed Class Up & Subject Selection into live Students Details & Attendance Sheet
  const handleStudentClassUp = (nextClass, selectedSubjects) => {
    setStudentUser((prev) => ({
      ...prev,
      previousClass: prev.assignedClass || '',
      assignedClass: nextClass,
      selectedSubjects
    }));
    const sReg = String(studentUser?.regNo || authUser?.regNo || '').trim().toLowerCase();
    const sEmail = String(studentUser?.email || authUser?.email || '').trim().toLowerCase();
    const sName = String(studentUser?.name || authUser?.name || '').trim().toLowerCase();
    setStudents((prev) =>
      prev.map((st) => {
        const match =
          (sReg && String(st.regNo || st.id || '').trim().toLowerCase() === sReg) ||
          (sEmail && String(st.email || '').trim().toLowerCase() === sEmail) ||
          (sName && String(st.name || '').trim().toLowerCase() === sName);
        return match
          ? {
              ...st,
              previousClass: st.section || st.assignedClass || '',
              section: nextClass,
              assignedClass: nextClass,
              selectedSubjects
            }
          : st;
      })
    );
    logActivity('Student Class Up & Subject Selection', studentUser?.name || 'Student', `${nextClass} · ${selectedSubjects.join(', ')}`);
  };

  // Save current state as permanent encrypted default (only Admin can save defaults)
  const handleSaveAsDefault = async () => {
    if (!isAdmin) {
      showToast('Only Administrators can Save as Default.', 'error');
      return;
    }
    setDiskSyncStatus('saving');
    const configToSave = buildConfigPayload();
    if (authUser) {
      saveEncryptedPortalCache(authUser.id, configToSave);
    }

    try {
      const res = await saveEncryptedDefaults(configToSave);
      if (res.ok && res.data?.success) {
        setDiskSyncStatus('synced');
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        showToast('✓ Saved & AES-256-GCM encrypted in encrypted-vault/portal-data.enc!');
        return;
      }
      setDiskSyncStatus('error');
    } catch (e) {
      setDiskSyncStatus('error');
      console.warn('Encrypted vault save skipped:', e);
    }

    showToast('✓ Saved to encrypted local cache.');
  };

  // Reset to original initial constants inside encrypted vault
  const handleResetDefaults = async () => {
    if (!window.confirm('Reset all portal courses, students, timetable, and settings back to factory defaults?')) {
      return;
    }
    try {
      clearEncryptedPortalCache(authUser?.id);
      const res = await resetEncryptedDefaults();
      if (res.ok && res.data?.success && res.data.data) {
        isInitialSyncSkipRef.current = true;
        applyPortalSnapshot(res.data.data);
        if (authUser) {
          saveEncryptedPortalCache(authUser.id, res.data.data);
        }
        showToast('✓ Factory defaults restored and re-encrypted in vault.');
        return;
      }
    } catch {
      // Fallback reload
    }
    window.location.reload();
  };

  // Switch workspace: Admin -> Admin/Teacher/Student; Teacher -> Teacher/Student; Student -> Student only
  const handleWorkspaceChange = (newWorkspace) => {
    if (isStudent) {
      setWorkspace('student');
      showToast('Student role is scoped to Student Workspace only.');
      return;
    }
    if (isTeacher && newWorkspace === 'admin') {
      setWorkspace('teacher');
      showToast('Teacher role can switch between Teacher and Student workspaces only.');
      return;
    }
    setWorkspace(newWorkspace);
    if (newWorkspace === 'teacher') {
      setActiveNav('students');
      showToast(`Switched to Teacher Workspace (${teacherUser?.name || 'Teacher'})`);
    } else if (newWorkspace === 'student') {
      setActiveNav('overview');
      showToast(`Previewing Student Workspace (${studentUser?.name || 'Student'})`);
    } else {
      setActiveNav('courses');
      showToast(`Switched to Admin Workspace (${adminUser?.name || 'Admin'})`);
    }
  };

  const handleTeacherProvisioned = (teacherAccount) => {
    if (!teacherAccount?.email) return;
    setTeachers((prev) => {
      if (prev.some((t) => (t.email || '').toLowerCase() === teacherAccount.email.toLowerCase())) {
        return prev;
      }
      const initials = (teacherAccount.name || 'TR')
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
      return [
        {
          name: teacherAccount.name,
          role: `${teacherAccount.department || 'Faculty'} · ${teacherAccount.assignedClass || 'Class Teacher'}`,
          department: teacherAccount.department || 'Mathematics',
          email: teacherAccount.email,
          avatar: initials,
          photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80'
        },
        ...prev
      ];
    });
  };

  // Special Standalone Desktop App Window Launcher
  const handleOpenAppWindow = async () => {
    try {
      const resp = await fetch(`/api/open-app-window?hash=${activeNav}`);
      const data = await resp.json();
      if (data?.success) {
        showToast('✨ Opened GLOBAL Portal in Standalone Desktop App Window!');
      } else {
        window.open(window.location.href, '_blank', 'popup=yes,width=1400,height=900');
        showToast('Opened standalone app window.');
      }
    } catch {
      window.open(window.location.href, '_blank', 'popup=yes,width=1400,height=900');
      showToast('Opened standalone app window.');
    }
  };

  // Keyboard shortcut for Cmd+K / Ctrl+K
  useEffect(() => {
    if (!authUser) return undefined;
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authUser]);

  // Handlers for creating course and section
  const handleAddCourse = (newCourse) => {
    setCourses(prev => [newCourse, ...prev]);
    showToast(`Course "${newCourse.name}" created successfully (Draft).`);
  };

  const handleAddSection = (newSection) => {
    setSections(prev => [...prev, newSection]);
    showToast(`Class Section "${newSection.section}" added to room ${newSection.room}.`);
  };

  // Department Handlers
  const handleAddDepartment = (newDeptName) => {
    if (!newDeptName) return;
    if (departments.some(d => d.toLowerCase() === newDeptName.toLowerCase())) {
      showToast(`Department "${newDeptName}" already exists.`);
      return;
    }
    setDepartments(prev => [...prev, newDeptName]);
    showToast(`✓ Added academic department "${newDeptName}".`);
  };

  const handleDeleteDepartment = (deptName) => {
    setDepartments(prev => prev.filter(d => d !== deptName));
    showToast(`Removed department "${deptName}".`);
  };

  // Announcement Handlers
  const handleAddAnnouncement = (newAnn) => {
    setAnnouncements(prev => [newAnn, ...prev]);
  };

  const handleDeleteAnnouncement = (id) => {
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    showToast('Announcement removed.');
  };

  // Safety: always remove HTML pre-splash once React App mounts
  useEffect(() => {
    const el = document.getElementById('pre-splash');
    if (el) {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }
  }, []);

  // Initial Vault Auto-Decrypt Check Splash
  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          backgroundColor: 'var(--bg-app)',
          color: 'var(--slate-700)'
        }}
      >
        <div className="auth-brand-mark">
          <img src={branding.logoUrl || '/makaut-logo.svg'} alt={`${branding.name || 'Portal'} Logo`} className="brand-logo-img" />
        </div>
        <div style={{ fontSize: '13px', fontWeight: 600 }}>
          Auto-decrypting encrypted local vault...
        </div>
      </div>
    );
  }

  // Pre-Login Public University Portal -> Log in Gate
  if (!authUser) {
    return (
      <>
        {!showAuthGate ? (
          <PreLoginPortal
            branding={branding}
            theme={theme}
            onToggleTheme={toggleTheme}
            isColorFlowActive={isColorFlowActive}
            onToggleColorFlow={toggleColorFlow}
            academicTerm={academicTerm}
            upcomingNotice={upcomingNotice}
            announcements={announcements}
            coursesCount={courses.length}
            courses={courses}
            departments={departments}
            hasExistingUsers={authMeta?.hasUsers}
            lastPortalRole={(() => {
              try {
                return localStorage.getItem('global_last_portal_role') || '';
              } catch {
                return '';
              }
            })()}
            onEnterAuth={(nextMode, nextRole) => {
              const targetRole = nextRole || 'Student';
              try {
                localStorage.setItem('global_last_portal_role', targetRole);
              } catch {
                // Ignore storage errors
              }
              setAuthInitialMode(nextMode || 'signin');
              setAuthInitialRole(targetRole);
              setShowAuthGate(true);
            }}
          />
        ) : (
          <AuthPortal
            branding={branding}
            theme={theme}
            onToggleTheme={toggleTheme}
            isColorFlowActive={isColorFlowActive}
            onToggleColorFlow={toggleColorFlow}
            initialAuthMeta={authMeta}
            initialRole={authInitialRole}
            lockedRole={authInitialRole}
            initialMode={authInitialMode}
            onBackToHome={() => setShowAuthGate(false)}
            onAuthenticated={handleAuthenticated}
          />
        )}
        {splashEnabled && isLoadingScreen && (
          <MonumentsLoadingScreen onFinish={() => setIsLoadingScreen(false)} />
        )}
      </>
    );
  }

  return (
    <PortalErrorBoundary onResetNav={() => setActiveNav('overview')}>
    <div className={`app-container ${isColorFlowActive ? 'color-flow-active' : ''}`}>
      {/* Overall Full Ambient Flowing Background */}
      <div className={`ambient-full-backdrop ${isColorFlowActive ? 'active' : ''}`} />

      {/* Left Navigation Sidebar */}
      <Sidebar
        workspace={effectiveWorkspace}
        onWorkspaceChange={handleWorkspaceChange}
        activeNav={activeNav}
        onNavChange={handleNavChange}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        branding={branding}
        onUpdateBranding={
          isAdmin
            ? (newBranding) => {
                setBranding(newBranding);
                showToast(`Institute brand updated to ${newBranding.name} ${newBranding.tagline}`);
              }
            : undefined
        }
        isEditSession={isAdmin}
        termWidget={termWidget}
        onOpenEditTermWidget={() => isAdmin && setIsTermWidgetModalOpen(true)}
        onOpenCustomizer={() => isAdmin && setIsCustomizerOpen(true)}
        adminUser={adminUser}
        teacherUser={teacherUser}
        studentUser={studentUser}
        onOpenEditProfile={() => {
          setProfileModalTab('persona');
          setIsEditProfileOpen(true);
        }}
        onLogout={handleLogout}
        isAdminUser={isAdmin}
        isTeacherUser={isTeacher}
      />

      {/* Main App Frame */}
      <div className="main-wrapper">
        {/* Top Header */}
        <Header
          workspace={effectiveWorkspace}
          onWorkspaceChange={handleWorkspaceChange}
          activeNav={activeNav}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSaveAsDefault={handleSaveAsDefault}
          onResetDefaults={handleResetDefaults}
          academicTerm={academicTerm}
          onSelectTerm={(newTerm) => {
            setAcademicTerm(newTerm);
            showToast(`Switched active academic term to ${newTerm}`);
          }}
          onOpenCustomizer={() => isAdmin && setIsCustomizerOpen(true)}
          adminUser={adminUser}
          teacherUser={teacherUser}
          studentUser={studentUser}
          onOpenEditProfile={() => {
            setProfileModalTab('persona');
            setIsEditProfileOpen(true);
          }}
          isColorFlowActive={isColorFlowActive}
          onToggleColorFlow={toggleColorFlow}
          diskSyncStatus={diskSyncStatus}
          lastSavedTime={lastSavedTime}
          onOpenAppWindow={handleOpenAppWindow}
          onLogout={handleLogout}
          isAdminUser={isAdmin}
          isTeacherUser={isTeacher}
        />

        {/* Dynamic Content View Area */}
        <main className="content-area">
          <div key={activeNav} className="view-stage-enter">
            {(isAdmin || effectiveWorkspace === 'teacher') && activeNav === 'courses' && (
              <CoursesSectionsView
                courses={courses}
                setCourses={setCourses}
                sections={sections}
                setSections={setSections}
                teachers={teachers}
                onOpenCreateCourse={() => setIsCreateCourseOpen(true)}
                onOpenAddSection={() => setIsAddSectionOpen(true)}
                showToast={showToast}
                selectedCourseId={activeCourseId}
                setSelectedCourseId={setActiveCourseId}
              />
            )}

            {activeNav === 'students' && (
              <StudentsResultsView
                students={students}
                setStudents={setStudents}
                onOpenReportModal={() => setIsReportOpen(true)}
                showToast={showToast}
                workspace={effectiveWorkspace}
                teacherUser={teacherUser}
                studentUser={studentUser}
                academicSessions={academicSessions}
                academicTerm={academicTerm}
                sections={sections}
                selectedStudentId={activeStudentId}
                setSelectedStudentId={setActiveStudentId}
              />
            )}

            {activeNav === 'overview' && effectiveWorkspace === 'student' && (
              <StudentHubView
                initialSection="all"
                branding={branding}
                academicTerm={academicTerm}
                studentUser={studentUser}
                students={students}
                courses={courses}
                sections={sections}
                announcements={announcements}
                upcomingNotice={upcomingNotice}
                studentSubmissions={studentSubmissions}
                onUploadStudentItem={(item) => {
                  setStudentSubmissions((prev) => [item, ...prev]);
                  logActivity('Student Uploaded Item', item.title, `${item.type}: ${item.fileName}`);
                }}
                onEditStudentItem={(subId, newTitle) => {
                  setStudentSubmissions((prev) => prev.map((s) => (s.id === subId ? { ...s, title: newTitle } : s)));
                  logActivity('Student Edited Upload', newTitle, subId);
                }}
                studentMarksheets={studentMarksheets}
                studentPermissions={studentPermissions}
                onStudentClassUp={handleStudentClassUp}
                onNavigate={handleNavChange}
                showToast={showToast}
              />
            )}

            {activeNav === 'overview' && effectiveWorkspace !== 'student' && (
              <OverviewView
                workspace={effectiveWorkspace}
                courses={courses}
                students={students}
                onNavigate={handleNavChange}
                announcements={announcements}
                onAddAnnouncement={handleAddAnnouncement}
                onUpdateAnnouncement={handleUpdateAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                upcomingNotice={upcomingNotice}
                onUpdateUpcomingNotice={setUpcomingNotice}
                showToast={showToast}
                onOpenEditTermWidget={() => isAdmin && setIsTermWidgetModalOpen(true)}
                onOpenCustomizer={() => isAdmin && setIsCustomizerOpen(true)}
                onOpenEditProfile={() => {
                  setProfileModalTab('persona');
                  setIsEditProfileOpen(true);
                }}
              />
            )}

            {activeNav === 'attendance' && effectiveWorkspace === 'student' && (
              <StudentHubView
                initialSection="attendance"
                branding={branding}
                academicTerm={academicTerm}
                studentUser={studentUser}
                students={students}
                courses={courses}
                sections={sections}
                announcements={announcements}
                upcomingNotice={upcomingNotice}
                studentSubmissions={studentSubmissions}
                studentMarksheets={studentMarksheets}
                studentPermissions={studentPermissions}
                onStudentClassUp={handleStudentClassUp}
                onNavigate={handleNavChange}
                showToast={showToast}
              />
            )}

            {activeNav === 'attendance' && effectiveWorkspace !== 'student' && (
              <AttendanceView
                students={students}
                setStudents={setStudents}
                sections={sections}
                showToast={showToast}
                attendanceByDate={attendanceByDate}
                setAttendanceByDate={setAttendanceByDate}
              />
            )}

            {activeNav === 'schedule' && effectiveWorkspace !== 'admin' && (
              <ScheduleView
                workspace={effectiveWorkspace}
                sections={sections}
                courses={courses}
                studentUser={studentUser}
                academicSessions={academicSessions}
                academicTerm={academicTerm}
                onSelectTerm={(ses) => setAcademicTerm(ses)}
                onSyncScheduleTarget={({ targetClass, targetSession, subject, room, day, period }) => {
                  if (targetClass && room) {
                    setSections((prev) =>
                      prev.map((sec) =>
                        (sec.name || sec.section) === targetClass ? { ...sec, room } : sec
                      )
                    );
                  }
                  if (subject) {
                    const cleanSubj = subject.trim();
                    const exists = courses.some(
                      (c) => (c.name || c.title || '').toLowerCase() === cleanSubj.toLowerCase()
                    );
                    if (!exists && cleanSubj) {
                      handleAddCourse({
                        id: `crs_${Date.now()}`,
                        code: `SUB-${courses.length + 101}`,
                        name: cleanSubj,
                        title: cleanSubj,
                        department: teacherUser?.department || 'General',
                        teacher: teacherUser?.name || 'Faculty',
                        credits: 4,
                        status: 'Active',
                        enrolled: 0,
                        capacity: 60
                      });
                    }
                  }
                  logActivity('Teacher Updated Schedule', `${targetSession} · ${targetClass}`, `${subject} (${room}) · ${day} ${period}`);
                }}
                showToast={showToast}
                timetableBySection={timetables}
                setTimetableBySection={setTimetables}
              />
            )}

            {isAdmin && activeNav === 'teachers' && (
              <TeachersView
                courses={courses}
                setCourses={setCourses}
                teachers={teachers}
                setTeachers={setTeachers}
                departments={departments}
                onAddDepartment={handleAddDepartment}
                onRenameDepartment={handleRenameDepartment}
                onDeleteDepartment={handleDeleteDepartment}
                showToast={showToast}
                onOpenTeamAccounts={() => {
                  setProfileModalTab('team');
                  setIsEditProfileOpen(true);
                }}
              />
            )}

            {isAdmin && activeNav === 'governance' && (
              <AdminGovernanceView
                courses={courses}
                sections={sections}
                students={students}
                teachers={teachers}
                departments={departments}
                academicSessions={academicSessions}
                onAddAcademicSession={(ses) => {
                  const clean = String(ses || '').trim();
                  if (!clean) return;
                  setAcademicSessions((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
                  logActivity('Admin Added Session', clean);
                  showToast(`Added Academic Session "${clean}".`);
                }}
                onRemoveAcademicSession={(ses) => {
                  setAcademicSessions((prev) => prev.filter((s) => s !== ses));
                  logActivity('Admin Removed Session', ses);
                  showToast(`Removed session "${ses}".`);
                }}
                onAddClass={(clsTitle, room = 'TBD') => {
                  const clean = String(clsTitle || '').trim();
                  if (!clean) return;
                  handleAddSection({
                    id: `sec_${Date.now()}`,
                    section: clean,
                    room,
                    instructor: 'Unassigned',
                    enrolled: 0,
                    capacity: systemLimits.maxStudentsPerClass || 1600
                  });
                  logActivity('Admin Added Class', clean, `Room: ${room}`);
                }}
                onAddSubjectCourse={(subj) => {
                  handleAddCourse({
                    id: `crs_${Date.now()}`,
                    code: subj.code || `SUB-${courses.length + 101}`,
                    name: subj.name,
                    title: subj.name,
                    department: subj.department || 'General',
                    teacher: subj.teacher || 'Unassigned',
                    credits: Number(subj.credits) || 4,
                    status: 'Active',
                    enrolled: 0,
                    capacity: 60
                  });
                  logActivity('Admin Added Subject', subj.name, `Teacher: ${subj.teacher || 'Unassigned'}`);
                }}
                onAssignCourseTeacher={(courseId, teacherName) => {
                  setCourses((prev) =>
                    prev.map((c) => (c.id === courseId ? { ...c, teacher: teacherName } : c))
                  );
                  logActivity('Admin Assigned Teacher to Subject', courseId, teacherName);
                  showToast(`Assigned ${teacherName || 'Unassigned'} cleanly.`);
                }}
                systemLimits={systemLimits}
                onUpdateSystemLimits={(next) => {
                  setSystemLimits(next);
                  logActivity('Update Capacity Limits', 'System Limits', `MaxTeachers: ${next.maxTeachers}`);
                }}
                mentorAssignments={mentorAssignments}
                onAssignMentor={(cls, mentorName) => {
                  setMentorAssignments((prev) => ({ ...prev, [cls]: mentorName }));
                  logActivity('Assign Mentor Teacher', cls, mentorName);
                  showToast(`Assigned ${mentorName || 'None'} as mentor for ${cls}`);
                }}
                teacherRequests={teacherRequests}
                onReviewTeacherRequest={(reqId, decision) => {
                  setTeacherRequests((prev) =>
                    prev.map((r) => (r.id === reqId ? { ...r, status: decision, reviewedAt: new Date().toISOString(), reviewedBy: adminUser?.name || 'Admin' } : r))
                  );
                  logActivity(`Teacher Request ${decision}`, reqId);
                  showToast(`Request marked as ${decision}.`);
                }}
                activityLogs={activityLogs}
                studentMarksheets={studentMarksheets}
                onUploadMarksheet={(ms) => {
                  setStudentMarksheets((prev) => [ms, ...prev]);
                  logActivity('Upload Marksheet', ms.studentName, `${ms.className} (${ms.session})`);
                }}
                adminUser={adminUser}
                onLogActivity={logActivity}
                showToast={showToast}
              />
            )}

            {activeNav === 'resources' && effectiveWorkspace === 'student' && (
              <StudentHubView
                initialSection="resources"
                branding={branding}
                academicTerm={academicTerm}
                studentUser={studentUser}
                students={students}
                courses={courses}
                sections={sections}
                announcements={announcements}
                upcomingNotice={upcomingNotice}
                studentSubmissions={studentSubmissions}
                onUploadStudentItem={(item) => {
                  setStudentSubmissions((prev) => [item, ...prev]);
                  logActivity('Student Uploaded Item', item.title, `${item.type}: ${item.fileName}`);
                }}
                onEditStudentItem={(subId, newTitle) => {
                  setStudentSubmissions((prev) => prev.map((s) => (s.id === subId ? { ...s, title: newTitle } : s)));
                  logActivity('Student Edited Upload', newTitle, subId);
                }}
                studentMarksheets={studentMarksheets}
                studentPermissions={studentPermissions}
                onStudentClassUp={handleStudentClassUp}
                onNavigate={handleNavChange}
                showToast={showToast}
              />
            )}

            {activeNav === 'resources' && effectiveWorkspace === 'teacher' && (
              <TeacherControlPanel
                teacherUser={teacherUser}
                onUpdateTeacherUser={setTeacherUser}
                students={students}
                departments={departments}
                onAddDepartment={handleAddDepartment}
                sections={sections}
                academicSessions={academicSessions}
                onAddAcademicSession={(ses) => {
                  setAcademicSessions((prev) => (prev.includes(ses) ? prev : [...prev, ses]));
                  logActivity('Teacher Added Session', ses);
                }}
                selectedSession={academicTerm}
                onSelectSession={(ses) => setAcademicTerm(ses)}
                studentSubmissions={studentSubmissions}
                onGradeSubmission={(subId, score, remarks) => {
                  setStudentSubmissions((prev) =>
                    prev.map((s) => (s.id === subId ? { ...s, score, remarks, status: 'graded' } : s))
                  );
                  logActivity('Teacher Graded Student Upload', subId, `Score: ${score}`);
                }}
                studentMarksheets={studentMarksheets}
                onUploadMarksheet={(ms) => {
                  setStudentMarksheets((prev) => [ms, ...prev]);
                  logActivity('Teacher Uploaded Marksheet', ms.studentName, ms.className);
                }}
                onToggleMarksheetVisibility={(msId) => {
                  setStudentMarksheets((prev) =>
                    prev.map((m) => (m.id === msId ? { ...m, releasedToStudent: !m.releasedToStudent } : m))
                  );
                  logActivity('Toggle Marksheet Visibility', msId);
                }}
                studentPermissions={studentPermissions}
                onToggleStudentPermission={(stuId, permKey) => {
                  setStudentPermissions((prev) => {
                    const cur = prev[stuId] || { canUpload: true, canEditUploads: true };
                    return { ...prev, [stuId]: { ...cur, [permKey]: !cur[permKey] } };
                  });
                  logActivity('Teacher Updated Student Permission', stuId, permKey);
                }}
                teacherRequests={teacherRequests}
                onSubmitTeacherRequest={(req) => {
                  setTeacherRequests((prev) => [req, ...prev]);
                  logActivity('Teacher Submitted Request', req.subject);
                }}
                onNavigate={handleNavChange}
                onStudentProvisioned={handleStudentProvisioned}
                onLogActivity={logActivity}
                showToast={showToast}
              />
            )}

            {activeNav === 'resources' && effectiveWorkspace === 'admin' && (
              <OverviewView
                workspace={effectiveWorkspace}
                courses={courses}
                students={students}
                onNavigate={handleNavChange}
                announcements={announcements}
                onAddAnnouncement={handleAddAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                upcomingNotice={upcomingNotice}
                onUpdateUpcomingNotice={setUpcomingNotice}
                showToast={showToast}
              />
            )}

            {activeNav === 'profile' && (
              <ProfileDetailsView
                workspace={effectiveWorkspace}
                authUser={authUser}
                adminUser={adminUser}
                teacherUser={teacherUser}
                studentUser={studentUser}
                students={students}
                teachers={teachers}
                courses={courses}
                departments={departments}
                academicTerm={academicTerm}
                academicSessions={academicSessions}
                teacherRequests={teacherRequests}
                studentSubmissions={studentSubmissions}
                studentMarksheets={studentMarksheets}
                onOpenEditProfile={(tabName) => {
                  setProfileModalTab(tabName || 'persona');
                  setIsEditProfileOpen(true);
                }}
                onSaveProfile={handleSaveProfile}
                onNavigate={handleNavChange}
                showToast={showToast}
              />
            )}

            {activeNav === 'help' && (
              <HelpSupportView
                workspace={effectiveWorkspace}
                authUser={authUser}
                onSubmitSupportTicket={(ticket) => {
                  setTeacherRequests((prev) => [ticket, ...prev]);
                  logActivity('Submitted Support Ticket', ticket.subject, ticket.type || 'Support');
                }}
                onNavigate={handleNavChange}
                showToast={showToast}
              />
            )}
          </div>
        </main>
      </div>

      {/* Admin & Teacher Dialog Modals for Classes & Sections */}
      {(isAdmin || effectiveWorkspace === 'teacher') && (
        <>
          <CreateCourseModal
            isOpen={isCreateCourseOpen}
            onClose={() => setIsCreateCourseOpen(false)}
            onAddCourse={handleAddCourse}
            teachers={teachers}
          />

          <AddSectionModal
            isOpen={isAddSectionOpen}
            onClose={() => setIsAddSectionOpen(false)}
            onAddSection={handleAddSection}
            teachers={teachers}
          />
        </>
      )}

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        courses={isAdmin ? courses : []}
        students={students}
        onSelectCourse={(course) => {
          if (!isAdmin) return;
          setActiveCourseId(course.id);
          setActiveNav('courses');
        }}
        onSelectStudent={(student) => {
          setActiveStudentId(student.id);
          setActiveNav('students');
        }}
      />

      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        students={students}
        showToast={showToast}
      />

      {/* Admin Portal Customizer & Term Widget */}
      {isAdmin && (
        <>
          <PortalCustomizerDrawer
            isOpen={isCustomizerOpen}
            onClose={() => setIsCustomizerOpen(false)}
            branding={branding}
            onUpdateBranding={(newB) => {
              setBranding(newB);
              showToast(`Brand updated to ${newB.name} ${newB.tagline}`);
            }}
            theme={theme}
            onToggleTheme={toggleTheme}
            primaryColor={primaryColor}
            onChangePrimaryColor={(col) => {
              setPrimaryColor(col);
              showToast('Color theme updated');
            }}
            adminUser={adminUser}
            onUpdateAdminUser={(newAdmin) => {
              setAdminUser(newAdmin);
              showToast('Admin profile updated');
            }}
            teacherUser={teacherUser}
            onUpdateTeacherUser={(newTeacher) => {
              setTeacherUser(newTeacher);
              showToast('Teacher profile updated');
            }}
            defaultNav={activeNav}
            onChangeDefaultNav={(newNav) => {
              setActiveNav(newNav);
              showToast(`Landing view set to ${newNav}`);
            }}
            onSaveAsDefault={handleSaveAsDefault}
            onResetDefaults={handleResetDefaults}
            courses={courses}
            students={students}
            sections={sections}
            showToast={showToast}
            onOpenMonumentsTour={() => setIsMonumentsTourOpen(true)}
            isColorFlowActive={isColorFlowActive}
            onToggleColorFlow={toggleColorFlow}
            splashEnabled={splashEnabled}
            onToggleSplash={() => setSplashEnabled((s) => !s)}
            academicTerm={academicTerm}
            onSelectTerm={(newTerm) => setAcademicTerm(newTerm)}
            termWidget={termWidget}
            onUpdateTermWidget={setTermWidget}
            onImportConfig={(parsed) => applyPortalSnapshot(parsed)}
          />

          <EditTermWidgetModal
            isOpen={isTermWidgetModalOpen}
            onClose={() => setIsTermWidgetModalOpen(false)}
            widgetData={termWidget}
            onSaveWidget={(newW) => {
              setTermWidget(newW);
              showToast('Updated term progress widget.');
            }}
          />
        </>
      )}

      {/* Edit User Profile & Account Security Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        initialTab={profileModalTab}
        workspace={effectiveWorkspace}
        userProfile={
          effectiveWorkspace === 'student'
            ? studentUser
            : effectiveWorkspace === 'teacher'
            ? teacherUser
            : adminUser
        }
        onSaveProfile={handleSaveProfile}
        departments={departments}
        sections={sections}
        students={students}
        teachers={teachers}
        courses={courses}
        academicTerm={academicTerm}
        studentSubmissions={studentSubmissions}
        studentMarksheets={studentMarksheets}
        authUser={authUser}
        onTeacherProvisioned={handleTeacherProvisioned}
        onLogout={handleLogout}
      />

      {/* Toast Feedback */}
      <Toast
        message={toastMessage}
        onClose={() => setToastMessage(null)}
      />

      {/* 7 World Monuments Loading Screen (Authenticated Portal Entry) */}
      {splashEnabled && isLoadingScreen && (
        <MonumentsLoadingScreen onFinish={() => setIsLoadingScreen(false)} />
      )}

      {/* 7 World Monuments Showcase Tour Modal (On Demand) */}
      {isMonumentsTourOpen && (
        <MonumentsLoadingScreen
          isStandaloneModal={true}
          onClose={() => setIsMonumentsTourOpen(false)}
        />
      )}
    </div>
    </PortalErrorBoundary>
  );
}
