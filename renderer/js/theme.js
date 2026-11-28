// Themes: Hell/Dunkel/System, Akzentfarbe (Presets, frei wählbar, Zufall) und eigener Hintergrund.
export const PRESETS = [
  { id: 'indigo', color: '#6366f1' }, { id: 'emerald', color: '#10b981' }, { id: 'rose', color: '#f43f5e' },
  { id: 'amber', color: '#f59e0b' }, { id: 'sky', color: '#0ea5e9' }, { id: 'violet', color: '#a855f7' },
  { id: 'lime', color: '#84cc16' }, { id: 'mono', color: '#9aa1ad' },
];
export const DEVICE_COLORS = ['mouse', 'xbox', 'playstation', 'nintendo'];
export const STUDIO_STYLES = ['glass', 'matte', 'contrast'];
export const DEVICE_DEFAULT_COLORS = { mouse: '#c72236', xbox: '#e1e1df', playstation: '#fff5f5', nintendo: '#424651' };
export const DEVICE_SWATCHES = ['#f2f2f1', '#242a3a', '#e53d5b', '#28b0eb', '#7b58ef', '#32c89d'];
export const STUDIO_PRESETS = [
  { id: 'aurora', mode: 'dark', themeId: 'violet', accent: '#a855f7', studioStyle: 'glass', background: 'aurora' },
  { id: 'midnight', mode: 'dark', themeId: 'sky', accent: '#0ea5e9', studioStyle: 'contrast', background: null },
  { id: 'porcelain', mode: 'light', themeId: 'indigo', accent: '#6366f1', studioStyle: 'matte', background: null },
  { id: 'pulse', mode: 'dark', themeId: 'indigo', accent: '#8174ff', studioStyle: 'glass', background: 'dusk' },
  { id: 'ember', mode: 'dark', themeId: 'amber', accent: '#f58253', studioStyle: 'matte', background: 'ember' },
  { id: 'mint', mode: 'light', themeId: 'emerald', accent: '#258d72', studioStyle: 'glass', background: null },
];
export const GRADIENTS = [
  { id: 'aurora', css: 'linear-gradient(135deg,#0f2027,#203a43 45%,#2c5364)' },
  { id: 'dusk', css: 'linear-gradient(135deg,#2b1055,#7597de)' },
  { id: 'ember', css: 'linear-gradient(135deg,#42275a,#734b6d)' },
  { id: 'forest', css: 'linear-gradient(135deg,#134e5e,#71b280)' },
  { id: 'peach', css: 'linear-gradient(135deg,#ff9a9e,#fad0c4 60%,#fbc2eb)' },
  { id: 'slate', css: 'linear-gradient(135deg,#232526,#414345)' },
];

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return `#${f(0)}${f(8)}${f(4)}`;
}
export function randomAccent() { return hslToHex(Math.floor(Math.random() * 360), 62 + Math.random() * 24, 50 + Math.random() * 12); }

const isDark = (mode) => mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);

export function applyTheme(S) {
  const root = document.documentElement;
  root.dataset.mode = isDark(S.mode) ? 'dark' : 'light';
  const acc = /^#[0-9a-f]{6}$/i.test(S.accent) ? S.accent : '#6366f1';
  const dark = root.dataset.mode === 'dark';
  const base = dark ? '#2c2c30' : '#e8e8ee';
  const shade = dark ? 255 : 0;
  const rgb = [1, 3, 5].map((i) => parseInt(acc.slice(i, i + 2), 16));
  let accent = acc;
  for (let weight = 0; weight <= 1; weight += 0.05) {
    accent = '#' + rgb.map((v) => Math.round(v + (shade - v) * weight).toString(16).padStart(2, '0')).join('');
    const [a, b] = [lum(accent), lum(base)].sort((x, y) => y - x);
    if ((a + 0.05) / (b + 0.05) >= 4.5) break;
  }
  root.dataset.palette = S.themeId === 'custom' ? 'custom' : 'preset';
  root.style.setProperty('--palette', acc);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-ink', lum(accent) > 0.179 ? '#050506' : '#ffffff');
  root.dataset.studio = STUDIO_STYLES.includes(S.studioStyle) ? S.studioStyle : 'glass';
  root.dataset.density = S.studioDensity === 'compact' ? 'compact' : 'roomy';
  root.toggleAttribute('data-reduce-motion', !!S.reduceMotion);
  for (const device of DEVICE_COLORS) {
    const hex = S.deviceColors?.[device];
    if (/^#[0-9a-f]{6}$/i.test(hex)) root.style.setProperty('--device-' + device, hex);
    else root.style.removeProperty('--device-' + device);
  }

  const bg = S.bg || { type: 'none' }, el = document.getElementById('bg');
  const on = (bg.type === 'image' && bg.image) || (bg.type === 'gradient' && bg.preset);
  root.dataset.bg = on ? 'on' : 'off';
  if (el) {
    el.style.backgroundImage = bg.type === 'image' && bg.image ? `url("${bg.image}")` : bg.type === 'gradient' ? (GRADIENTS.find((g) => g.id === bg.preset) || GRADIENTS[0]).css : 'none';
    el.style.filter = `blur(${bg.blur ?? 8}px)`;
    root.style.setProperty('--bg-dim', String((bg.dim ?? 45) / 100));
  }
  document.dispatchEvent(new Event('clickwave-theme'));
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => document.dispatchEvent(new CustomEvent('system-theme')));

/** Bild verkleinern, damit die Einstellungen klein bleiben. */
export function resizeImage(file, max = 1920) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Bild konnte nicht gelesen werden')); };
    img.src = url;
  });
}
