/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: '#f0c14b', border: '#a88734', soft: '#fdf6e0', text: '#7a5c12' },
        navy: { DEFAULT: '#0f2a52', 700: '#1a3a6b', 50: '#eef2f8' },
        grand: '#7a1f1f',
        line: '#e3e6ea',
        page: '#f3f4f6',
        ink: { DEFAULT: '#1a1f2b', soft: '#5b6472', mute: '#8a93a2' },
        ok: { DEFAULT: '#1f7a4d', bg: '#e6f4ec' },
        warn: { DEFAULT: '#a15c00', bg: '#fff3dc' },
        bad: { DEFAULT: '#b42318', bg: '#fdeceb' },
      },
      fontFamily: { sans: ['Cairo', 'CairoEmb', '"Segoe UI"', 'Tahoma', 'sans-serif'] },
      borderRadius: { card: '12px' },
    },
  },
  // القديم ما فيهوش preflight؛ بنقفله عشان الأزرار والعناوين تاخد نفس شكل المتصفح زي القديم
  corePlugins: { preflight: false },
  plugins: [],
}
