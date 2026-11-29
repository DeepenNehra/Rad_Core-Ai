/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
        cursive: ['"Reenie Beanie"', 'cursive'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        softly: {
          bg: '#FDFCF8',
          sage: '#E8EFE8',
          lavender: '#EFEDF4',
          peach: '#FFB7B2',
          blush: '#FFE4E1',
          lilac: '#E6E6FA',
          ink: '#292524',
          muted: '#78716C',
        },
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        peach: '0 8px 24px -4px rgba(255, 183, 178, 0.55)',
      },
    },
  },
  plugins: [],
};
