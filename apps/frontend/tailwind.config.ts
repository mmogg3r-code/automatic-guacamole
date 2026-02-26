import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#04050b',
        panel: '#0f1220',
        neon: '#00f5d4',
        violet: '#7c3aed',
      },
      boxShadow: {
        neon: '0 0 24px rgba(0,245,212,0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
