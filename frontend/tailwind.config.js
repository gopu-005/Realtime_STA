/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        gov: {
          navy: '#0F2942',
          blue: '#1B4965',
          teal: '#2A7B88',
          light: '#F4F7FA',
          border: '#D6E0EA',
        },
      },
    },
  },
  plugins: [],
};
