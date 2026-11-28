/**
 * 10-Bit Wide-Gamut (OKLCH / Display-P3) Continuous Color Flow Engine
 * Smoothly shifts both accent tokens and full page/surface backgrounds
 * without discrete 4.5s step jumps or 8-bit banding.
 */

const SUPPORTS_OKLCH =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('color', 'oklch(0.6 0.2 260)');

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Perceptual OKLCH -> sRGB fallback for older renderers
function oklchToRgbCss(L, C, Hdeg, alpha = 1) {
  const hRad = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  const toGamma = (c) => {
    const x = clamp01(c);
    return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  };

  const r = Math.round(toGamma(rLin) * 255);
  const g = Math.round(toGamma(gLin) * 255);
  const bl = Math.round(toGamma(bLin) * 255);

  return alpha >= 1
    ? `rgb(${r}, ${g}, ${bl})`
    : `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
}

function formatWideColor(L, C, Hdeg, alpha = 1) {
  const hue = ((Hdeg % 360) + 360) % 360;
  if (SUPPORTS_OKLCH) {
    const lPct = (L * 100).toFixed(2);
    const cVal = C.toFixed(4);
    const hVal = hue.toFixed(2);
    return alpha >= 1
      ? `oklch(${lPct}% ${cVal} ${hVal})`
      : `oklch(${lPct}% ${cVal} ${hVal} / ${(alpha * 100).toFixed(1)}%)`;
  }
  return oklchToRgbCss(L, C, hue, alpha);
}

export function apply10BitColorFrame(hueDeg, isDark) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const h1 = ((hueDeg % 360) + 360) % 360;
  const h2 = (h1 + 38) % 360;
  const h3 = (h1 + 205) % 360;

  // Primary interactive accent colors (Deep 10-bit Wide-Gamut OKLCH)
  const p600 = isDark ? formatWideColor(0.66, 0.23, h1) : formatWideColor(0.53, 0.24, h1);
  const p500 = isDark ? formatWideColor(0.72, 0.20, h1) : formatWideColor(0.60, 0.22, h1);
  const p700 = isDark ? formatWideColor(0.57, 0.22, h1) : formatWideColor(0.45, 0.23, h1);
  const p400 = isDark ? formatWideColor(0.78, 0.17, h1) : formatWideColor(0.68, 0.19, h1);
  const p50 = isDark ? formatWideColor(0.24, 0.075, h1) : formatWideColor(0.955, 0.036, h1);
  const p100 = isDark ? formatWideColor(0.30, 0.095, h1) : formatWideColor(0.915, 0.062, h1);
  const p200 = isDark ? formatWideColor(0.37, 0.115, h1) : formatWideColor(0.86, 0.095, h1);

  // Full-canvas flowing backgrounds (subtle Liquid Crystal depth, crystal clear)
  const bgApp = isDark ? formatWideColor(0.145, 0.036, h1) : formatWideColor(0.968, 0.024, h1);
  const bgApp2 = isDark ? formatWideColor(0.168, 0.048, h2) : formatWideColor(0.950, 0.036, h2);
  const bgApp3 = isDark ? formatWideColor(0.152, 0.038, h3) : formatWideColor(0.962, 0.028, h3);

  // Crisp Liquid Crystal surface & elevated card glass tints synchronized to active hue
  const bgSurface = isDark
    ? formatWideColor(0.185, 0.026, h1, 0.88)
    : formatWideColor(0.994, 0.007, h1, 0.88);
  const bgCard = isDark
    ? formatWideColor(0.212, 0.030, h1, 0.90)
    : formatWideColor(0.996, 0.006, h1, 0.92);

  // Deep Display-P3 chromatic aura channels
  const mesh1 = isDark ? formatWideColor(0.55, 0.23, h1, 0.24) : formatWideColor(0.70, 0.19, h1, 0.21);
  const mesh2 = isDark ? formatWideColor(0.56, 0.22, h2, 0.21) : formatWideColor(0.73, 0.18, h2, 0.18);
  const mesh3 = isDark ? formatWideColor(0.52, 0.20, h3, 0.17) : formatWideColor(0.76, 0.15, h3, 0.15);

  root.style.setProperty('--flow-hue', h1.toFixed(2));
  root.style.setProperty('--primary-600', p600);
  root.style.setProperty('--primary-500', p500);
  root.style.setProperty('--primary-700', p700);
  root.style.setProperty('--primary-400', p400);
  root.style.setProperty('--primary-50', p50);
  root.style.setProperty('--primary-100', p100);
  root.style.setProperty('--primary-200', p200);

  root.style.setProperty('--bg-app', bgApp);
  root.style.setProperty('--bg-app-stop-2', bgApp2);
  root.style.setProperty('--bg-app-stop-3', bgApp3);
  root.style.setProperty('--bg-surface', bgSurface);
  root.style.setProperty('--bg-card', bgCard);

  root.style.setProperty('--flow-color-1', mesh1);
  root.style.setProperty('--flow-color-2', mesh2);
  root.style.setProperty('--flow-color-3', mesh3);
}

export function resetStaticColorTheme(primaryColor, isDark) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--primary-600', primaryColor || '#4f46e5');
  root.style.removeProperty('--primary-500');
  root.style.removeProperty('--primary-700');
  root.style.removeProperty('--primary-400');
  root.style.setProperty('--primary-50', isDark ? '#1e1b4b' : '#eef2ff');
  root.style.setProperty('--primary-100', isDark ? '#2e266d' : '#e0e7ff');
  root.style.removeProperty('--primary-200');
  root.style.removeProperty('--bg-app');
  root.style.removeProperty('--bg-app-stop-2');
  root.style.removeProperty('--bg-app-stop-3');
  root.style.removeProperty('--bg-surface');
  root.style.removeProperty('--bg-card');
  root.style.removeProperty('--flow-color-1');
  root.style.removeProperty('--flow-color-2');
  root.style.removeProperty('--flow-color-3');
}
