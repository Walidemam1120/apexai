import type { Config } from 'tailwindcss';

/**
 * Palette taken from the shop's own garments, not from a template:
 *
 *   ink    the black hoodies and tracksuits - graphite, faintly cool, no blue;
 *   signal the red piping on the hoodies - the only accent, used sparingly;
 *   marl   the grey marl tracksuit, for quiet surfaces behind white cards;
 *   chrome the chrome mannequins, for hairline borders and dividers.
 *
 * The token names are unchanged from the first build (ink, and clay renamed to
 * signal) so every screen picks up the new colours without being rewritten.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f6f6f7',
          100: '#ececee',
          200: '#d8d9dc',
          300: '#b4b6bb',
          400: '#85888f',
          500: '#5f6268',
          600: '#474a50',
          700: '#33363b',
          800: '#202226',
          900: '#141518',
          950: '#0a0b0c',
        },
        signal: {
          50: '#fff1f2',
          100: '#ffe1e4',
          200: '#ffc4ca',
          300: '#ff97a1',
          400: '#f75f6f',
          500: '#d81f36',
          600: '#b81529',
          700: '#94111f',
        },
        marl: {
          100: '#eef0f1',
          200: '#e0e3e5',
          300: '#c9cdd0',
          400: '#a9aeb3',
          500: '#8b9095',
        },
        chrome: {
          200: '#e9ebee',
          300: '#d3d7db',
          400: '#b0b6bc',
          500: '#8b9299',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Arabic"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(10,11,12,0.05), 0 10px 30px -18px rgba(10,11,12,0.35)',
      },
    },
  },
  plugins: [],
};
export default config;
