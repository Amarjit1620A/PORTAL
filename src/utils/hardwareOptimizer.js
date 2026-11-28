/**
 * Dynamic Per-Device Hardware & Color-Depth Optimizer
 * Measures CPU cores, RAM, Save-Data preference, reduced-motion, and display gamut (Rec.2020 / P3 / sRGB)
 * and stamps data-perf-tier & data-color-depth onto <html> so rendering scales cleanly per device.
 */
export function detectHardwareProfile() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { tier: 'balanced', colorDepth: '8bit', cores: 4, memoryGb: 4 };
  }

  const cores = Number(navigator.hardwareConcurrency) || 4;
  const memoryGb = Number(navigator.deviceMemory) || 4;
  const saveData = Boolean(navigator.connection?.saveData);
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  let tier = 'balanced';
  if (reducedMotion || saveData || cores <= 2 || memoryGb <= 2) {
    tier = 'lite';
  } else if (cores >= 8 && memoryGb >= 8) {
    tier = 'ultra';
  }

  let colorDepth = '8bit';
  if (window.matchMedia?.('(color-gamut: rec2020)')?.matches) {
    colorDepth = '12bit';
  } else if (window.matchMedia?.('(color-gamut: p3)')?.matches) {
    colorDepth = '10bit';
  }

  return { tier, colorDepth, cores, memoryGb, saveData, reducedMotion };
}

export function applyAdaptiveHardwareProfile() {
  if (typeof document === 'undefined') return null;
  const profile = detectHardwareProfile();
  const root = document.documentElement;
  root.setAttribute('data-perf-tier', profile.tier);
  root.setAttribute('data-color-depth', profile.colorDepth);
  return profile;
}
