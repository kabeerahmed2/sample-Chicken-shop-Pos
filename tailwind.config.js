/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          slate: '#1E293B',
          charcoal: '#0F172A',
          crimson: '#C0392B',
          terracotta: '#A93226',
          cream: '#FDFBF7',
          sand: '#F5EFE6',
          emerald: '#059669',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
