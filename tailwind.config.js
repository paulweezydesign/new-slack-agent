/** @type {import('tailwindcss').Config} */
// NOTE: Primary config is tailwind.config.ts — this file mirrors it for compatibility.
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['DM Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        background: '#0D0D0D',
        surface: '#1A1A1A',
        surfaceHighlight: '#252525',
        border: '#2A2A2A',
        primary: '#FF1493',
        primaryHover: '#E0117F',
        primaryGlow: 'rgba(255, 20, 147, 0.15)',
        // Operator Grey: tinted toward the brand hue per DESIGN.md
        // (oklch(60% 0.008 350) ≈ #8C8589 in sRGB).
        textMuted: '#8C8589',
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255, 20, 147, 0.15)' },
          '50%': { boxShadow: '0 0 40px rgba(255, 20, 147, 0.3)' },
        },
      },
    },
  },
  plugins: [],
};
