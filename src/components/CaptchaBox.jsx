import React from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export default function CaptchaBox({
  id = 'auth-captcha-input',
  svgDataUrl = '',
  value = '',
  onChange,
  onRefresh,
  loading = false
}) {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label className="auth-label" htmlFor={id}>
          Human verification (CAPTCHA)
        </label>
        <span className="captcha-hint-badge">Text / Numbers</span>
      </div>

      <div className="captcha-visual-row">
        <div className="captcha-img-frame" aria-live="polite">
          {svgDataUrl ? (
            <img
              src={svgDataUrl}
              alt="Human verification CAPTCHA text and numbers"
              className="captcha-svg-img"
              draggable={false}
            />
          ) : (
            <div className="captcha-loading-placeholder">
              Loading verification code...
            </div>
          )}
        </div>

        <button
          type="button"
          className="captcha-refresh-btn"
          onClick={onRefresh}
          disabled={loading}
          title="Load a new CAPTCHA code"
          aria-label="Refresh CAPTCHA code"
        >
          <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
          <span>New</span>
        </button>
      </div>

      <div className="auth-input-wrap">
        <ShieldCheck size={15} className="auth-input-icon" />
        <input
          id={id}
          type="text"
          className="auth-input"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
          placeholder="Type the letters & numbers shown above"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={6}
          required
        />
      </div>
    </div>
  );
}
