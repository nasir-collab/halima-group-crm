/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#ED1C24',
          dark: '#C4141B',
          burgundy: '#8B0E14',
          light: '#FFF0F1',
          muted: '#FDE2E4',
        },
        sidebar: {
          DEFAULT: '#161922',
          hover: '#1F2430',
          border: '#262B38',
        },
        surface: {
          page: '#F5F6FA',
          card: '#FFFFFF',
          border: '#E5E7EB',
        },
        whatsapp: '#25D366',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '14px',
      },
    },
  },
  plugins: [],
};
