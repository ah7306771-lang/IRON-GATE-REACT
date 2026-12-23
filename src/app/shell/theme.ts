// نقل دالة المظهر من البرنامج القديم (apply في سكربت palettes): ألوان الثيم على :root وخط الصفحة على body
import { S } from '../../lib/legacy/store'
import { sb, CUR_CO } from '../../lib/supabase'

type Pal = { primary: string; dark: string; accent: string; bg: string; card: string; line: string; sidebar: string; sidebarText: string; header: string; headerText: string; text: string; muted: string }
const CLASSIC: Pal = { primary: '#D4A017', dark: '#9A710C', accent: '#F0C75E', bg: '#FAF6EC', card: '#FFFFFF', line: '#E8D9B8', sidebar: '#F5EAD0', sidebarText: '#3A2D10', header: '#FFFFFF', headerText: '#2A2A2A', text: '#2A2A2A', muted: '#6A6A6A' }

function _lum(h: string) { const x = String(h || '#000').replace('#', ''); const r = parseInt(x.slice(0, 2), 16) / 255, g = parseInt(x.slice(2, 4), 16) / 255, b = parseInt(x.slice(4, 6), 16) / 255; const f = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
function _cr(a: string, b: string) { let x = _lum(a), y = _lum(b); if (x < y) { const t = x; x = y; y = t } return (x + 0.05) / (y + 0.05) }
function _mix(h: string, t: number[], k: number) { const x = h.replace('#', ''); const p = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); const q = t.map((v, i) => Math.round(p[i] + (v - p[i]) * k)); return '#' + q.map(v => v.toString(16).padStart(2, '0')).join('') }
function ensureContrast(h: string, bg: string, min: number) { try { const t = _lum(bg) < 0.4 ? [255, 255, 255] : [0, 0, 0]; let c = h, i = 0; while (_cr(c, bg) < min && i < 20) { c = _mix(c, t, 0.08); i++ } return c } catch { return h } }
function bestText(bg: string) { return _cr('#FFFFFF', bg) >= _cr('#111827', bg) ? '#FFFFFF' : '#111827' }
function isDark(hex: string) { try { const x = hex.replace('#', ''); const r = parseInt(x.slice(0, 2), 16), g = parseInt(x.slice(2, 4), 16), b = parseInt(x.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1e3 < 145 } catch { return false } }

export function applyAppearance() {
  const c = Object.assign({ preset: 'classic', font: 'Cairo', fontSize: '14px' }, (S.settings && S.settings.branding) || {})
  const p: Pal = Object.assign({}, CLASSIC, c.colors || {})
  const root = document.documentElement
  const vars: Record<string, string> = {
    gold: p.primary, 'gold-2': p.dark, 'gold-dim': p.dark, 'gold-text': ensureContrast(isDark(p.bg) ? p.accent : p.dark, p.bg, 4.5), 'gold-soft': p.bg,
    bg: p.bg, 'bg-2': p.card, 'bg-3': p.bg, card: p.card, line: p.line, 'line-2': p.line, text: p.text, 'text-dim': ensureContrast(p.muted, p.bg, 4.5),
    'sidebar-bg': p.sidebar, 'sidebar-bg-2': p.sidebar, 'sidebar-text': p.sidebarText, 'sidebar-text-dim': ensureContrast(p.muted, p.sidebar, 4.5),
  }
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty('--' + k, v))
  const sbCustom = (c.preset && c.preset !== 'classic') || String(p.sidebar).toLowerCase() !== CLASSIC.sidebar.toLowerCase() || String(p.sidebarText).toLowerCase() !== CLASSIC.sidebarText.toLowerCase()
  if (sbCustom) root.setAttribute('data-ig-sidebar', 'custom'); else root.removeAttribute('data-ig-sidebar')
  root.style.setProperty('--ig-header-bg', p.header); root.style.setProperty('--ig-header-text', p.headerText); root.style.setProperty('--ig-primary-text', bestText(p.primary))
  document.body.style.fontFamily = '"' + (c.font || 'Cairo') + '","Segoe UI",Tahoma,sans-serif'
  document.body.style.fontSize = c.fontSize || '14px'
  root.style.setProperty('--ig-login-bg', p.header)
}

// بيانات الهيكل: اسم وشعار الشركة والإعدادات (نفس اللي بيقراه القديم)
let booted = ''
export async function bootShell(): Promise<boolean> {
  if (booted === CUR_CO && S.company) { applyAppearance(); return false }
  applyAppearance()
  const [st, co] = await Promise.all([
    sb().from('settings').select('data').eq('id', 1).maybeSingle(),
    sb().from('companies').select('code,name,address,phone,logo_data,stamp_data').eq('code', CUR_CO).maybeSingle(),
  ])
  if (!st.error && st.data) S.settings = Object.assign({}, S.settings || {}, (st.data as any).data || {})
  const c: any = co.data
  if (c) S.company = { code: c.code, name: c.name || '', address: c.address || '', phone: c.phone || '', logo: c.logo_data || '', stamp: c.stamp_data || '' }
  booted = CUR_CO
  applyAppearance()
  return true
}
