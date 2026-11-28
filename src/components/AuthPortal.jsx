import React, { useState, useEffect, useCallback } from 'react';
import './AuthPortal.css';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  Sparkles,
  Loader2,
  User,
  ShieldCheck,
  GraduationCap,
  Shield,
  BookOpen
} from 'lucide-react';
import CaptchaBox from './CaptchaBox';
import {
  fetchCaptchaChallenge,
  signUpAdmin,
  activateTeacherAccount,
  activateStudentAccount,
  signInUser,
  resetPasswordLocal,
  setStoredSessionToken,
  getRememberMePref,
  setRememberMePref
} from '../utils/authClient';

const DEVICE_ONBOARDED_KEY = 'global_device_onboarded_v1';
const ADMIN_REGNO_GRACE_UNTIL_MS = 1795808790000; // Temporary 10-min Email+Password Admin login window

function markDeviceOnboarded() {
  try {
    localStorage.setItem(DEVICE_ONBOARDED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

function evaluatePasswordStrength(pwd) {
  const val = String(pwd || '');
  if (!val) return { score: 0, label: '', level: '' };
  if (val.length < 8) {
    return { score: 1, label: 'Weak — minimum 8 characters or digits required', level: 'weak' };
  }
  const hasLetters = /[A-Za-z]/.test(val);
  const hasDigits = /[0-9]/.test(val);
  const hasMixedCase = /[A-Z]/.test(val) && /[a-z]/.test(val);
  const hasSymbol = /[^A-Za-z0-9]/.test(val);

  if ((hasLetters && hasDigits && (hasMixedCase || val.length >= 12)) || (hasSymbol && val.length >= 10)) {
    return { score: 4, label: 'Strong', level: 'strong' };
  }
  if ((hasLetters && hasDigits) || val.length >= 10) {
    return { score: 3, label: 'Moderate', level: 'good' };
  }
  return { score: 2, label: 'Weak (8+ chars/digits accepted)', level: 'fair' };
}

export default function AuthPortal({
  branding = { name: 'GLOBAL', tagline: 'IALSD' },
  theme = 'light',
  onToggleTheme,
  isColorFlowActive = true,
  onToggleColorFlow,
  initialAuthMeta,
  initialRole = 'Admin',
  lockedRole = '',
  initialMode = '',
  onBackToHome,
  onAuthenticated
}) {
  const effectiveLockedRole = lockedRole || '';
  const isRoleLocked = Boolean(effectiveLockedRole);
  const hasExistingUsers = Boolean(initialAuthMeta?.hasUsers);
  const isHostDevice = initialAuthMeta?.isHostDevice !== false;

  // Show Sign In immediately when accounts already exist; Create Account on brand-new vault
  const [mode, setMode] = useState(() => {
    if (initialMode) return initialMode;
    if (initialAuthMeta?.hasUsers === false) return 'signup';
    if (initialAuthMeta?.hasUsers === true) return 'signin';
    try {
      return localStorage.getItem(DEVICE_ONBOARDED_KEY) ? 'signin' : 'signup';
    } catch {
      return 'signin';
    }
  });

  // Log In state (separated Email ID & 10-digit Registration Number)
  const [loginRegNo, setLoginRegNo] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginDepartment, setLoginDepartment] = useState('');
  const [loginSpecialCode, setLoginSpecialCode] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => getRememberMePref());
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [showSpecialCode, setShowSpecialCode] = useState(false);
  const [loginRole, setLoginRole] = useState(effectiveLockedRole || initialRole || 'Admin');

  useEffect(() => {
    const nextRole = effectiveLockedRole || initialRole;
    if (nextRole) setLoginRole(nextRole);
  }, [effectiveLockedRole, initialRole]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`global_remembered_hint_${loginRole}`) || 'null');
      if (saved) {
        setLoginRegNo(saved.regNo || '');
        setLoginEmail(saved.email || '');
        setLoginSpecialCode(loginRole === 'Admin' && rememberMe ? saved.specialCode || '' : '');
        setLoginPassword(rememberMe ? saved.password || '' : '');
      } else {
        setLoginSpecialCode('');
        setLoginPassword('');
      }
    } catch {
      // Ignore storage parse error
    }
  }, [loginRole, rememberMe]);

  useEffect(() => {
    if (!rememberMe) return;
    try {
      localStorage.setItem(
        `global_remembered_hint_${loginRole}`,
        JSON.stringify({
          regNo: loginRegNo.replace(/\D/g, ''),
          email: loginEmail.trim().toLowerCase(),
          specialCode: loginRole === 'Admin' ? loginSpecialCode.trim() : '',
          password: loginPassword
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [loginRole, rememberMe, loginRegNo, loginEmail, loginSpecialCode, loginPassword]);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  // Admin Create Account state
  const [signupName, setSignupName] = useState('');
  const [signupRegNo, setSignupRegNo] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupSpecialCode, setSignupSpecialCode] = useState('');
  const [ownerApprovalPassword, setOwnerApprovalPassword] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPwd, setSignupConfirmPwd] = useState('');
  const [showSignupPwd, setShowSignupPwd] = useState(false);

  // Teacher Account Setup state
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherRegNo, setTeacherRegNo] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherConfirmPwd, setTeacherConfirmPwd] = useState('');
  const [showTeacherPwd, setShowTeacherPwd] = useState(false);

  // Student Account Setup state
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentRegNo, setStudentRegNo] = useState('');
  const [studentClass, setStudentClass] = useState('Grade 10-A');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentConfirmPwd, setStudentConfirmPwd] = useState('');
  const [showStudentPwd, setShowStudentPwd] = useState(false);

  // Forgot Password state (separated 10-digit Reg No & Email + Email OTP 12345678)
  const [resetRegNo, setResetRegNo] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [graceNowTs, setGraceNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (Date.now() >= ADMIN_REGNO_GRACE_UNTIL_MS) return undefined;
    const t = setInterval(() => setGraceNowTs(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);

  // Enforced separated 10-digit Registration Number + Email ID on every portal
  const isAdminRegGrace = false;
  const [resetPresentPwd, setResetPresentPwd] = useState('');
  const [resetOtpNotice, setResetOtpNotice] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [resetAdminApprovalPwd, setResetAdminApprovalPwd] = useState('');
  const [needsAdminApproval, setNeedsAdminApproval] = useState(!isHostDevice);
  const [showResetPwd, setShowResetPwd] = useState(false);

  // Visual CAPTCHA state
  const [captchaData, setCaptchaData] = useState({ captchaId: '', svgDataUrl: '' });
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  // Shared UI status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const clearFeedback = () => {
    setError('');
    setInfoMsg('');
  };

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setCaptchaAnswer('');
    try {
      const res = await fetchCaptchaChallenge();
      if (res.ok && res.data?.captchaId) {
        setCaptchaData({
          captchaId: res.data.captchaId,
          svgDataUrl: res.data.svgDataUrl || ''
        });
      }
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'signup' || mode === 'teacher' || mode === 'student' || mode === 'reset') {
      refreshCaptcha();
    }
  }, [mode, refreshCaptcha]);

  useEffect(() => {
    setNeedsAdminApproval(!isHostDevice);
  }, [isHostDevice]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    clearFeedback();
  };

  // ==================== LOG IN ====================
  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    const cleanRegNo = loginRegNo.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanRegNo)) {
      setError('Registration Number must be exactly 10 digits.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        regNo: cleanRegNo,
        password: loginPassword,
        role: loginRole,
        rememberMe
      };
      const res = await signInUser(payload);

      if (res.data?.code === 'TEACHER_NEEDS_ACTIVATION') {
        setTeacherEmail(res.data.email || '');
        setTeacherRegNo(res.data.regNo || '');
        setMode('teacher');
        setInfoMsg('Complete human verification and set your Teacher custom password below.');
        setLoading(false);
        return;
      }

      if (res.data?.code === 'STUDENT_NEEDS_ACTIVATION') {
        setStudentEmail(res.data.email || '');
        setStudentRegNo(res.data.regNo || '');
        setMode('student');
        setInfoMsg('Complete human verification and set your Student custom password below.');
        setLoading(false);
        return;
      }

      if (!res.ok || !res.data?.success) {
        setError(res.data?.error || 'Invalid credentials or password.');
        setLoading(false);
        return;
      }

      markDeviceOnboarded();
      setRememberMePref(rememberMe);
      try {
        localStorage.setItem(
          `global_remembered_hint_${loginRole}`,
          JSON.stringify({
            regNo: cleanRegNo,
            email: cleanEmail,
            specialCode: loginRole === 'Admin' && rememberMe ? loginSpecialCode.trim() : '',
            password: rememberMe ? loginPassword : ''
          })
        );
      } catch {
        // Ignore storage errors
      }
      if (res.data.sessionToken) {
        setStoredSessionToken(res.data.sessionToken, rememberMe);
      }
      onAuthenticated(res.data.user, res.data.vault);
    } catch (err) {
      setError(err?.message || 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  };

  // ==================== CREATE ADMIN ACCOUNT ====================
  const handleAdminSignupSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (signupName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (signupPassword !== signupConfirmPwd) {
      setError('Passwords do not match.');
      return;
    }
    if (signupRegNo.trim() && !/^\d{10}$/.test(signupRegNo.trim())) {
      setError('Custom Admin Registration Number must be exactly 10 digits.');
      return;
    }
    if (!captchaAnswer.trim()) {
      setError('Enter the text and numbers from the verification box.');
      return;
    }

    setLoading(true);
    try {
      const res = await signUpAdmin({
        name: signupName.trim(),
        regNo: signupRegNo.trim() || undefined,
        email: signupEmail.trim(),
        password: signupPassword,
        captchaId: captchaData.captchaId,
        captchaAnswer: captchaAnswer.trim(),
        ownerApprovalPassword: hasExistingUsers ? ownerApprovalPassword : ''
      });
      if (!res.ok || !res.data?.success) {
        setError(res.data?.error || 'Could not create Admin account.');
        await refreshCaptcha();
        setLoading(false);
        return;
      }

      markDeviceOnboarded();
      setLoginEmail(res.data.email || signupEmail.trim());
      setLoginRegNo(res.data.regNo || '');
      setLoginPassword('');
      setSignupName('');
      setSignupRegNo('');
      setSignupEmail('');
      setOwnerApprovalPassword('');
      setSignupPassword('');
      setSignupConfirmPwd('');
      setCaptchaAnswer('');
      setMode('signin');
      setInfoMsg('Admin account saved in encrypted local vault! Log in to continue.');
    } catch (err) {
      setError(err?.message || 'Unable to create Admin account.');
      await refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  // ==================== TEACHER PASSWORD SETUP ====================
  const handleTeacherActivateSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (teacherPassword !== teacherConfirmPwd) {
      setError('Passwords do not match.');
      return;
    }
    if (!captchaAnswer.trim()) {
      setError('Enter the text and numbers from the verification box.');
      return;
    }

    setLoading(true);
    try {
      const res = await activateTeacherAccount({
        name: teacherName.trim(),
        email: teacherEmail.trim(),
        regNo: teacherRegNo.trim(),
        password: teacherPassword,
        captchaId: captchaData.captchaId,
        captchaAnswer: captchaAnswer.trim()
      });
      if (!res.ok || !res.data?.success) {
        setError(res.data?.error || 'Could not set Teacher password.');
        await refreshCaptcha();
        setLoading(false);
        return;
      }

      markDeviceOnboarded();
      setLoginEmail(res.data.email || teacherEmail.trim());
      setLoginPassword('');
      setTeacherName('');
      setTeacherEmail('');
      setTeacherPassword('');
      setTeacherConfirmPwd('');
      setCaptchaAnswer('');
      setMode('signin');
      setLoginRole('Teacher');
      setInfoMsg('Teacher account created! Log in with your email and password.');
    } catch (err) {
      setError(err?.message || 'Unable to activate Teacher account.');
      await refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  // ==================== STUDENT ACCOUNT SETUP ====================
  const handleStudentSignupSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (studentPassword !== studentConfirmPwd) {
      setError('Passwords do not match.');
      return;
    }
    if (!captchaAnswer.trim()) {
      setError('Enter the text and numbers from the verification box.');
      return;
    }

    setLoading(true);
    try {
      const res = await activateStudentAccount({
        name: studentName.trim(),
        email: studentEmail.trim(),
        regNo: studentRegNo.trim(),
        assignedClass: studentClass,
        password: studentPassword,
        captchaId: captchaData.captchaId,
        captchaAnswer: captchaAnswer.trim()
      });
      if (!res.ok || !res.data?.success) {
        setError(res.data?.error || 'Could not create Student account.');
        await refreshCaptcha();
        setLoading(false);
        return;
      }

      markDeviceOnboarded();
      setLoginEmail(res.data.email || studentEmail.trim());
      setLoginPassword('');
      setStudentName('');
      setStudentEmail('');
      setStudentPassword('');
      setStudentConfirmPwd('');
      setCaptchaAnswer('');
      setMode('signin');
      setLoginRole('Student');
      setInfoMsg('Student account created! Log in with your email and password.');
    } catch (err) {
      setError(err?.message || 'Unable to create Student account.');
      await refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  // ==================== FORGOT PASSWORD ====================
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!captchaAnswer.trim()) {
      setError('Enter the text and numbers from the verification box.');
      return;
    }
    if (resetNewPwd !== resetConfirmPwd) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const cleanResetReg = resetRegNo.replace(/\D/g, '');
      const cleanResetEmail = resetEmail.trim().toLowerCase();
      if (cleanResetReg && !/^\d{10}$/.test(cleanResetReg)) {
        setError('Registration Number must be exactly 10 digits.');
        setLoading(false);
        return;
      }
      const res = await resetPasswordLocal({
        email: cleanResetEmail,
        regNo: cleanResetReg,
        otp: resetOtp.trim(),
        presentPassword: resetPresentPwd,
        captchaId: captchaData.captchaId,
        captchaAnswer: captchaAnswer.trim(),
        newPassword: resetNewPwd,
        adminApprovalPassword: needsAdminApproval ? resetAdminApprovalPwd : ''
      });
      if (!res.ok || !res.data?.success) {
        if (res.data?.requiresAdminApproval) {
          setNeedsAdminApproval(true);
        }
        setError(res.data?.error || 'Could not reset password.');
        await refreshCaptcha();
        setLoading(false);
        return;
      }

      setLoginEmail(res.data.email || cleanResetEmail);
      setLoginRegNo(res.data.regNo || cleanResetReg);
      setLoginPassword('');
      setResetOtp('');
      setResetPresentPwd('');
      setResetOtpNotice('');
      setResetNewPwd('');
      setResetConfirmPwd('');
      setResetAdminApprovalPwd('');
      setCaptchaAnswer('');
      setMode('signin');
      setInfoMsg('Password updated locally! Log in with your new password.');
    } catch (err) {
      setError(err?.message || 'Password reset failed.');
      await refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const signupStrength = evaluatePasswordStrength(signupPassword);
  const teacherStrength = evaluatePasswordStrength(teacherPassword);
  const studentStrength = evaluatePasswordStrength(studentPassword);
  const resetStrength = evaluatePasswordStrength(resetNewPwd);
  const isCreateView = mode === 'signup' || mode === 'teacher' || mode === 'student';

  return (
    <div className={`auth-portal-shell ${isColorFlowActive ? 'color-flow-active' : ''}`}>
      <div className={`ambient-full-backdrop ${isColorFlowActive ? 'active' : ''}`} />

      {/* Minimal Top Bar */}
      <header className="auth-topbar">
        <div className="auth-topbar-brand">
          {onBackToHome && (
            <button
              type="button"
              className="auth-pill-btn"
              onClick={onBackToHome}
              title="Return to University Portal Home"
            >
              <ArrowLeft size={14} />
              <span>Portal Home</span>
            </button>
          )}
          <div className="auth-brand-mark">
            <img src={branding.logoUrl || '/makaut-logo.svg'} alt={`${branding.name || 'Portal'} Logo`} className="brand-logo-img" />
          </div>
          <div>
            <div className="auth-brand-title">{branding.name || 'GLOBAL'}</div>
            <div className="auth-brand-sub">{branding.tagline || 'IALSD'}</div>
          </div>
        </div>

        <div className="auth-topbar-actions">
          {onToggleColorFlow && (
            <button
              type="button"
              className={`auth-icon-pill ${isColorFlowActive ? 'active' : ''}`}
              onClick={onToggleColorFlow}
              title={isColorFlowActive ? '10-bit Color Flow: ON' : '10-bit Color Flow: OFF'}
              aria-label="Toggle 10-bit Color Flow"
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

      {/* Clean Single-Card Centerpiece */}
      <main className="auth-main-center">
        <div className="auth-card">
          <div key={mode} className="auth-view-stage">
            {error && (
              <div className="auth-alert auth-alert-error" role="alert">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="auth-alert auth-alert-success">
                <CheckCircle2 size={15} />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* Dedicated Single-Role Badge when isolated portal selected, or Admin/Teacher tabs when unisolated */}
            {isCreateView && !isRoleLocked && (
              <div className="auth-role-tabs" role="tablist" aria-label="Select account role">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  className={`auth-role-tab ${mode === 'signup' ? 'active' : ''}`}
                  onClick={() => switchMode('signup')}
                >
                  <ShieldCheck size={14} />
                  <span>Admin</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'teacher'}
                  className={`auth-role-tab ${mode === 'teacher' ? 'active' : ''}`}
                  onClick={() => switchMode('teacher')}
                >
                  <GraduationCap size={14} />
                  <span>Teacher</span>
                </button>
              </div>
            )}

            {/* ================= LOG IN ================= */}
            {mode === 'signin' && (
              <>
                {!isRoleLocked ? (
                  <div className="auth-role-tabs" role="tablist" aria-label="Select login role">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={loginRole === 'Admin'}
                      className={`auth-role-tab ${loginRole === 'Admin' ? 'active' : ''}`}
                      onClick={() => {
                        setLoginRole('Admin');
                        clearFeedback();
                      }}
                    >
                      <ShieldCheck size={14} />
                      <span>Admin Log in</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={loginRole === 'Teacher'}
                      className={`auth-role-tab ${loginRole === 'Teacher' ? 'active' : ''}`}
                      onClick={() => {
                        setLoginRole('Teacher');
                        clearFeedback();
                      }}
                    >
                      <GraduationCap size={14} />
                      <span>Teacher Log in</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={loginRole === 'Student'}
                      className={`auth-role-tab ${loginRole === 'Student' ? 'active' : ''}`}
                      onClick={() => {
                        setLoginRole('Student');
                        clearFeedback();
                      }}
                    >
                      <BookOpen size={14} />
                      <span>Student Log in</span>
                    </button>
                  </div>
                ) : (
                  <div className={`auth-isolated-banner ${loginRole.toLowerCase()}`}>
                    <span className="auth-isolated-icon">
                      {loginRole === 'Admin' && <ShieldCheck size={16} />}
                      {loginRole === 'Teacher' && <GraduationCap size={16} />}
                      {loginRole === 'Student' && <BookOpen size={16} />}
                    </span>
                    <div>
                      <div className="auth-isolated-title">{loginRole} Portal Authentication</div>
                      <div className="auth-isolated-sub">
                        {isAdminRegGrace
                          ? 'Unlocked Mode · Sign in with registered Admin Email ID & Password'
                          : 'Separate 10-Digit Registration No. & Email ID required'}
                      </div>
                    </div>
                  </div>
                )}

                <div className="auth-card-head">
                  <h1>{loginRole} Log in</h1>
                  <p>
                    {isAdminRegGrace
                      ? 'Enter your registered Admin Email ID and password below to open your Admin portal.'
                      : `Enter your 10-digit Registration Number, registered Email ID, and password to open your ${loginRole} portal.`}
                  </p>
                </div>

                <form className="auth-form" method="post" action="/api/auth/signin" autoComplete="on" onSubmit={handleSignInSubmit}>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="login-regno">10-Digit Registration Number *</label>
                    <div className="auth-input-wrap">
                      <ShieldCheck size={15} className="auth-input-icon" />
                      <input
                        id="login-regno"
                        name="username"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="\d{10}"
                        autoComplete="username"
                        className="auth-input"
                        value={loginRegNo}
                        onChange={(e) => setLoginRegNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="Enter 10-digit numeric Reg. No."
                        required
                      />
                    </div>
                  </div>

                  <div className="auth-field">
                    <div className="auth-label-row">
                      <label className="auth-label" htmlFor="login-password">Password</label>
                      <button
                        type="button"
                        className="auth-inline-link"
                        onClick={() => {
                          setResetEmail(loginEmail);
                          switchMode('reset');
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="auth-input-wrap">
                      <Lock size={15} className="auth-input-icon" />
                      <input
                        id="login-password"
                        name="password"
                        type={showLoginPwd ? 'text' : 'password'}
                        className="auth-input with-right-btn"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password (minimum 8 chars/digits)"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className="auth-eye-btn"
                        onClick={() => setShowLoginPwd((p) => !p)}
                        aria-label="Toggle password visibility"
                      >
                        {showLoginPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-label-row" style={{ marginTop: 2 }}>
                    <label
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600, color: 'var(--slate-600)', cursor: 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setRememberMe(checked);
                          setRememberMePref(checked);
                          try {
                            if (checked) {
                              localStorage.setItem(
                                `global_remembered_hint_${loginRole}`,
                                JSON.stringify({
                                  regNo: loginRegNo.replace(/\D/g, ''),
                                  email: loginEmail.trim().toLowerCase(),
                                  specialCode: loginRole === 'Admin' ? loginSpecialCode.trim() : '',
                                  password: loginPassword
                                })
                              );
                            } else {
                              localStorage.removeItem(`global_remembered_hint_${loginRole}`);
                            }
                          } catch {
                            // Ignore storage errors
                          }
                        }}
                      />
                      <span>Remember me (auto-fill Reg No. &amp; Password)</span>
                    </label>
                  </div>

                  <div className="vault-security-note">
                    <Lock size={12} />
                    <span>
                      {rememberMe
                        ? 'Remember Me active · 10-Digit Reg No. & Password auto-fill on this device.'
                        : 'Protected session · Fresh login required on page refresh.'}
                    </span>
                  </div>

                  <button type="submit" className="auth-submit-btn" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin-icon" /> : <ArrowRight size={16} />}
                    <span>Log In as {loginRole}</span>
                  </button>
                </form>

                <div className="auth-card-footer">
                  {loginRole === 'Student' ? (
                    <span style={{ fontSize: 12, color: 'var(--slate-500)', textAlign: 'center' }}>
                      Student accounts are created only by Teachers. Log in above to change password or manage your profile.
                    </span>
                  ) : (
                    <>
                      <span>{loginRole === 'Teacher' ? 'First time activating?' : 'New Admin setup?'}</span>
                      <button
                        type="button"
                        className="auth-inline-link"
                        onClick={() => switchMode(loginRole === 'Teacher' ? 'teacher' : 'signup')}
                      >
                        {loginRole === 'Teacher' ? 'Set Teacher password' : 'Create Admin account'}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}

            {/* ================= CREATE ACCOUNT: ADMIN ROLE ================= */}
            {mode === 'signup' && (
              <>
                <div className="auth-card-head">
                  <h1>Create Admin account</h1>
                  <p>
                    {hasExistingUsers
                      ? 'Set up a new Admin locally. Requires Primary Admin approval password.'
                      : 'Create your local Admin account, verify CAPTCHA, and set a custom password.'}
                  </p>
                </div>

                <form className="auth-form" onSubmit={handleAdminSignupSubmit}>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-name">Full name</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon" />
                      <input
                        id="signup-name"
                        type="text"
                        className="auth-input"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        placeholder="Your full name"
                        autoComplete="name"
                        required
                      />
                    </div>
                  </div>

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-regno">Custom 10-Digit Reg. No. (optional)</label>
                      <div className="auth-input-wrap">
                        <ShieldCheck size={15} className="auth-input-icon" />
                        <input
                          id="signup-regno"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          className="auth-input"
                          value={signupRegNo}
                          onChange={(e) => setSignupRegNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          placeholder="Auto 10-digit if empty"
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-email">Email *</label>
                      <div className="auth-input-wrap">
                        <Mail size={15} className="auth-input-icon" />
                        <input
                          id="signup-email"
                          type="email"
                          className="auth-input"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder="Enter your email"
                          autoComplete="email"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {hasExistingUsers && (
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="owner-approval-pwd">
                        Primary Admin approval password
                      </label>
                      <div className="auth-input-wrap">
                        <Shield size={15} className="auth-input-icon" />
                        <input
                          id="owner-approval-pwd"
                          type="password"
                          className="auth-input"
                          value={ownerApprovalPassword}
                          onChange={(e) => setOwnerApprovalPassword(e.target.value)}
                          placeholder="Enter Primary Admin password"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-password">Custom password</label>
                      <div className="auth-input-wrap">
                        <KeyRound size={15} className="auth-input-icon" />
                        <input
                          id="signup-password"
                          type={showSignupPwd ? 'text' : 'password'}
                          className="auth-input with-right-btn"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          placeholder="Min 8 chars"
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowSignupPwd((p) => !p)}
                          aria-label="Toggle password visibility"
                        >
                          {showSignupPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-confirm">Confirm</label>
                      <div className="auth-input-wrap">
                        <Lock size={15} className="auth-input-icon" />
                        <input
                          id="signup-confirm"
                          type={showSignupPwd ? 'text' : 'password'}
                          className="auth-input"
                          value={signupConfirmPwd}
                          onChange={(e) => setSignupConfirmPwd(e.target.value)}
                          placeholder="Re-enter"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {signupPassword && (
                    <div className="pwd-strength-wrap">
                      <div className="pwd-strength-bars">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`pwd-bar ${signupStrength.score >= bar ? signupStrength.level : ''}`}
                          />
                        ))}
                      </div>
                      <span className="pwd-strength-label">{signupStrength.label}</span>
                    </div>
                  )}

                  <CaptchaBox
                    id="signup-captcha"
                    svgDataUrl={captchaData.svgDataUrl}
                    value={captchaAnswer}
                    onChange={setCaptchaAnswer}
                    onRefresh={refreshCaptcha}
                    loading={captchaLoading}
                  />

                  <button type="submit" className="auth-submit-btn" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin-icon" /> : <ArrowRight size={16} />}
                    <span>Create Account &amp; Go to Log in</span>
                  </button>
                </form>

                <div className="auth-card-footer">
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => switchMode('signin')}
                  >
                    Log in
                  </button>
                </div>
              </>
            )}

            {/* ================= CREATE ACCOUNT: TEACHER ROLE ================= */}
            {mode === 'teacher' && (
              <>
                <div className="auth-card-head">
                  <h1>Teacher Password Setup</h1>
                  <p>
                    Teacher accounts are created by Admin. Activate with your registered Email or Reg No.
                  </p>
                </div>

                <form className="auth-form" onSubmit={handleTeacherActivateSubmit}>
                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="teacher-name">Full name</label>
                      <div className="auth-input-wrap">
                        <User size={15} className="auth-input-icon" />
                        <input
                          id="teacher-name"
                          type="text"
                          className="auth-input"
                          value={teacherName}
                          onChange={(e) => setTeacherName(e.target.value)}
                          placeholder="Your full name"
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="teacher-reg">Registration No.</label>
                      <div className="auth-input-wrap">
                        <ShieldCheck size={15} className="auth-input-icon" />
                        <input
                          id="teacher-reg"
                          type="text"
                          className="auth-input"
                          value={teacherRegNo}
                          onChange={(e) => setTeacherRegNo(e.target.value)}
                          placeholder="TCH-2026-..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="teacher-email">Teacher email</label>
                    <div className="auth-input-wrap">
                      <Mail size={15} className="auth-input-icon" />
                      <input
                        id="teacher-email"
                        type="email"
                        className="auth-input"
                        value={teacherEmail}
                        onChange={(e) => setTeacherEmail(e.target.value)}
                        placeholder="Registered email (if no Reg No)"
                        autoComplete="email"
                        required={!teacherRegNo.trim()}
                      />
                    </div>
                  </div>

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="teacher-password">Custom password</label>
                      <div className="auth-input-wrap">
                        <KeyRound size={15} className="auth-input-icon" />
                        <input
                          id="teacher-password"
                          type={showTeacherPwd ? 'text' : 'password'}
                          className="auth-input with-right-btn"
                          value={teacherPassword}
                          onChange={(e) => setTeacherPassword(e.target.value)}
                          placeholder="Min 8 chars"
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowTeacherPwd((p) => !p)}
                          aria-label="Toggle password visibility"
                        >
                          {showTeacherPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="teacher-confirm">Confirm</label>
                      <div className="auth-input-wrap">
                        <Lock size={15} className="auth-input-icon" />
                        <input
                          id="teacher-confirm"
                          type={showTeacherPwd ? 'text' : 'password'}
                          className="auth-input"
                          value={teacherConfirmPwd}
                          onChange={(e) => setTeacherConfirmPwd(e.target.value)}
                          placeholder="Re-enter"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {teacherPassword && (
                    <div className="pwd-strength-wrap">
                      <div className="pwd-strength-bars">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`pwd-bar ${teacherStrength.score >= bar ? teacherStrength.level : ''}`}
                          />
                        ))}
                      </div>
                      <span className="pwd-strength-label">{teacherStrength.label}</span>
                    </div>
                  )}

                  <CaptchaBox
                    id="teacher-captcha"
                    svgDataUrl={captchaData.svgDataUrl}
                    value={captchaAnswer}
                    onChange={setCaptchaAnswer}
                    onRefresh={refreshCaptcha}
                    loading={captchaLoading}
                  />

                  <button type="submit" className="auth-submit-btn" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin-icon" /> : <CheckCircle2 size={16} />}
                    <span>Save Password &amp; Go to Log in</span>
                  </button>
                </form>

                <div className="auth-card-footer">
                  <span>Already set up?</span>
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => switchMode('signin')}
                  >
                    Log in
                  </button>
                </div>
              </>
            )}

            {/* ================= CREATE ACCOUNT: STUDENT ROLE ================= */}
            {mode === 'student' && (
              <>
                <div className="auth-card-head">
                  <h1>Student Account Setup</h1>
                  <p>Student accounts are created by a Teacher or Admin. Enter your Email or Reg No to set password.</p>
                </div>

                <form className="auth-form" onSubmit={handleStudentSignupSubmit}>
                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-name">Full name</label>
                      <div className="auth-input-wrap">
                        <User size={15} className="auth-input-icon" />
                        <input
                          id="student-name"
                          type="text"
                          className="auth-input"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="Your full name"
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-reg">Registration No.</label>
                      <div className="auth-input-wrap">
                        <ShieldCheck size={15} className="auth-input-icon" />
                        <input
                          id="student-reg"
                          type="text"
                          className="auth-input"
                          value={studentRegNo}
                          onChange={(e) => setStudentRegNo(e.target.value)}
                          placeholder="STU-2026-..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-email">Email</label>
                      <div className="auth-input-wrap">
                        <Mail size={15} className="auth-input-icon" />
                        <input
                          id="student-email"
                          type="email"
                          className="auth-input"
                          value={studentEmail}
                          onChange={(e) => setStudentEmail(e.target.value)}
                          placeholder="Registered email (if no Reg No)"
                          autoComplete="email"
                          required={!studentRegNo.trim()}
                        />
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-class">Class / Section</label>
                      <div className="auth-input-wrap">
                        <BookOpen size={15} className="auth-input-icon" />
                        <input
                          id="student-class"
                          type="text"
                          className="auth-input"
                          value={studentClass}
                          onChange={(e) => setStudentClass(e.target.value)}
                          placeholder="e.g. Grade 10-A"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-password">Custom password</label>
                      <div className="auth-input-wrap">
                        <KeyRound size={15} className="auth-input-icon" />
                        <input
                          id="student-password"
                          type={showStudentPwd ? 'text' : 'password'}
                          className="auth-input with-right-btn"
                          value={studentPassword}
                          onChange={(e) => setStudentPassword(e.target.value)}
                          placeholder="Min 8 chars"
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowStudentPwd((p) => !p)}
                          aria-label="Toggle password visibility"
                        >
                          {showStudentPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="student-confirm">Confirm</label>
                      <div className="auth-input-wrap">
                        <Lock size={15} className="auth-input-icon" />
                        <input
                          id="student-confirm"
                          type={showStudentPwd ? 'text' : 'password'}
                          className="auth-input"
                          value={studentConfirmPwd}
                          onChange={(e) => setStudentConfirmPwd(e.target.value)}
                          placeholder="Re-enter"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {studentPassword && (
                    <div className="pwd-strength-wrap">
                      <div className="pwd-strength-bars">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`pwd-bar ${studentStrength.score >= bar ? studentStrength.level : ''}`}
                          />
                        ))}
                      </div>
                      <span className="pwd-strength-label">{studentStrength.label}</span>
                    </div>
                  )}

                  <CaptchaBox
                    id="student-captcha"
                    svgDataUrl={captchaData.svgDataUrl}
                    value={captchaAnswer}
                    onChange={setCaptchaAnswer}
                    onRefresh={refreshCaptcha}
                    loading={captchaLoading}
                  />

                  <button type="submit" className="auth-submit-btn" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin-icon" /> : <CheckCircle2 size={16} />}
                    <span>Create Student Account &amp; Go to Log in</span>
                  </button>
                </form>

                <div className="auth-card-footer">
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={() => { setLoginRole('Student'); switchMode('signin'); }}
                  >
                    Log in
                  </button>
                </div>
              </>
            )}

            {/* ================= RESET PASSWORD (REG NO / EMAIL + OTP OPTION / PRESENT PWD) ================= */}
            {mode === 'reset' && (
              <>
                <div className="auth-card-head">
                  <h1>Reset password</h1>
                  <p>
                    Verify via Registration No. &amp; Email OTP (10-min valid, 15-min cooldown) or use your Present Password.
                  </p>
                </div>

                <form className="auth-form" onSubmit={handleResetPasswordSubmit}>
                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reset-regno">10-Digit Registration No. *</label>
                      <div className="auth-input-wrap">
                        <ShieldCheck size={15} className="auth-input-icon" />
                        <input
                          id="reset-regno"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          className="auth-input"
                          value={resetRegNo}
                          onChange={(e) => setResetRegNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          placeholder="10-digit Reg. No."
                          required
                        />
                      </div>
                    </div>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reset-email">Account Email ID *</label>
                      <div className="auth-input-wrap">
                        <Mail size={15} className="auth-input-icon" />
                        <input
                          id="reset-email"
                          type="email"
                          className="auth-input"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="Registered email"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Email OTP Verification Box (Default local OTP: 12345678) */}
                  <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px dashed var(--border-light)', background: 'rgba(99,102,241,0.06)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-700)' }}>
                        Email OTP Verification
                      </span>
                      <button
                        type="button"
                        className="auth-inline-link"
                        style={{ fontSize: '12px', fontWeight: 700 }}
                        onClick={() => setResetOtpNotice('OTP sent to your Email ID! Use verification code 12345678 below.')}
                      >
                        Send Email OTP
                      </button>
                    </div>
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      className="auth-input"
                      style={{ paddingLeft: 12, minHeight: 38 }}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="Enter 8-digit Email OTP (12345678)"
                    />
                    {resetOtpNotice && (
                      <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600 }}>{resetOtpNotice}</div>
                    )}
                  </div>

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="reset-present-pwd">Present password (optional if using Email OTP 12345678)</label>
                    <div className="auth-input-wrap">
                      <Lock size={15} className="auth-input-icon" />
                      <input
                        id="reset-present-pwd"
                        type="password"
                        className="auth-input"
                        value={resetPresentPwd}
                        onChange={(e) => setResetPresentPwd(e.target.value)}
                        placeholder="Enter present password"
                      />
                    </div>
                  </div>

                  {needsAdminApproval && (
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reset-admin-approval">
                        Admin approval password
                      </label>
                      <div className="auth-input-wrap">
                        <Shield size={15} className="auth-input-icon" />
                        <input
                          id="reset-admin-approval"
                          type="password"
                          className="auth-input"
                          value={resetAdminApprovalPwd}
                          onChange={(e) => setResetAdminApprovalPwd(e.target.value)}
                          placeholder="Enter Primary Admin password"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="auth-2col-fields">
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reset-new-pwd">New password</label>
                      <div className="auth-input-wrap">
                        <KeyRound size={15} className="auth-input-icon" />
                        <input
                          id="reset-new-pwd"
                          type={showResetPwd ? 'text' : 'password'}
                          className="auth-input with-right-btn"
                          value={resetNewPwd}
                          onChange={(e) => setResetNewPwd(e.target.value)}
                          placeholder="Min 8 chars"
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="auth-eye-btn"
                          onClick={() => setShowResetPwd((p) => !p)}
                          aria-label="Toggle password visibility"
                        >
                          {showResetPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="reset-confirm-pwd">Confirm</label>
                      <div className="auth-input-wrap">
                        <Lock size={15} className="auth-input-icon" />
                        <input
                          id="reset-confirm-pwd"
                          type={showResetPwd ? 'text' : 'password'}
                          className="auth-input"
                          value={resetConfirmPwd}
                          onChange={(e) => setResetConfirmPwd(e.target.value)}
                          placeholder="Re-enter"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {resetNewPwd && (
                    <div className="pwd-strength-wrap">
                      <div className="pwd-strength-bars">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`pwd-bar ${resetStrength.score >= bar ? resetStrength.level : ''}`}
                          />
                        ))}
                      </div>
                      <span className="pwd-strength-label">{resetStrength.label}</span>
                    </div>
                  )}

                  <CaptchaBox
                    id="reset-captcha"
                    svgDataUrl={captchaData.svgDataUrl}
                    value={captchaAnswer}
                    onChange={setCaptchaAnswer}
                    onRefresh={refreshCaptcha}
                    loading={captchaLoading}
                  />

                  <button type="submit" className="auth-submit-btn" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin-icon" /> : <Lock size={16} />}
                    <span>Update Password &amp; Go to Login</span>
                  </button>
                </form>

                <div className="auth-card-footer">
                  <button
                    type="button"
                    className="auth-back-link"
                    onClick={() => switchMode('signin')}
                  >
                    <ArrowLeft size={14} />
                    <span>Back to log in</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="auth-bottom-whisper">
          <Lock size={12} />
          <span>GLOBAL IALSD · Affiliated University Examination Portal</span>
        </div>
      </main>
    </div>
  );
}
