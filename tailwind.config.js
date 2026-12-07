/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Orange Avenue"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        script: ['Runethia', '"Pinyon Script"', 'cursive'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      colors: {
        ivory: {
          50: '#fdfcf9',
          100: '#f9f6f0',
          200: '#f2ece1',
          300: '#e7dfd0',
          400: '#d6cab5',
          500: '#bfae92',
        },
        sage: {
          100: '#eef1ec',
          200: '#dbe2d6',
          300: '#bccab4',
          400: '#98ac8d',
          500: '#76906b',
          600: '#5c7353',
          700: '#475a41',
        },
        stone: {
          300: '#c9c6c1',
          400: '#a29e97',
          500: '#7d7972',
          600: '#5e5a54',
          700: '#45423d',
          800: '#2f2d2a',
          900: '#1f1e1c',
        },
        gold: {
          200: '#efe2c4',
          300: '#e1cb98',
          400: '#cfb06c',
          500: '#b8954b',
          600: '#957638',
        },
        navy: {
          400: '#5b7396',
          500: '#3e5578',
          600: '#2c3f5d',
          700: '#1f2d44',
        },
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        kenburns: {
          '0%': { transform: 'scale(1.15) translate(0, 0)' },
          '100%': { transform: 'scale(1) translate(0, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        tick: {
          '0%': { transform: 'translateY(-40%) rotateX(80deg)', opacity: '0' },
          '100%': { transform: 'translateY(0) rotateX(0)', opacity: '1' },
        },
        spinSlow: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        float: 'float 5s ease-in-out infinite',
        kenburns: 'kenburns 14s ease-out forwards',
        shimmer: 'shimmer 6s linear infinite',
        pulseRing: 'pulseRing 2s ease-out infinite',
        tick: 'tick 0.5s cubic-bezier(.2,.8,.2,1)',
        spinSlow: 'spinSlow 30s linear infinite',
      },
    },
  },
  plugins: [],
};
