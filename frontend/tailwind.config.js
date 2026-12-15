/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        emerald: {
          deep: '#064E3B',
          rich: '#047857',
          soft: '#ECFDF5',
        },
        gold: {
          royal: '#D4AF37',
          light: '#FDE68A',
          dark: '#B48811',
        },
        ivory: {
          warm: '#FAF8F5',
          card: '#FFFFFF',
          border: '#E7E0D3',
        },
        slate: {
          dark: '#1E293B',
          darker: '#0F172A',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Poppins', 'system-ui', 'sans-serif'],
        urdu: ['"Jameel Noori Nastaleeq"', '"Noto Nastaliq Urdu"', 'serif'],
      },
      boxShadow: {
        islamic: '0 10px 30px -10px rgba(6, 78, 59, 0.14)',
        gold: '0 8px 25px -6px rgba(212, 175, 55, 0.35)',
      },
    },
  },
  plugins: [],
};
