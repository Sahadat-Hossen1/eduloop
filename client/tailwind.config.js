/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        skillflex: {
          bg: '#0b0f17',
          surface: '#131924',
          card: '#18202c',
          border: '#253042',
          accent: '#2563eb',
        },
      },
    },
  },
  plugins: [],
};
