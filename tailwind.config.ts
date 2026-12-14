import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f5f6f8',
          100: '#e7e9ee',
          200: '#c9ced9',
          300: '#a3abbb',
          400: '#626d84',
          500: '#4d5a70',
          600: '#374358',
          700: '#26303f',
          800: '#1a222d',
          900: '#111720',
        },
        clay: {
          50: '#fdf5f1',
          100: '#fae7dd',
          200: '#f3cbb6',
          300: '#e9a886',
          400: '#dd8158',
          500: '#cf6338',
          600: '#b44c27',
          700: '#943c21',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Arabic"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17,23,32,0.06), 0 8px 24px -12px rgba(17,23,32,0.18)',
      },
    },
  },
  plugins: [],
};
export default config;
