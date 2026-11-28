/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        clinical: {
          bg: '#f5f7fa',
          card: '#ffffff',
          subtle: '#f8fafc',
          border: '#e2e8f0',
          ink: '#0f172a',
          body: '#334155',
          muted: '#64748b',
          teal: '#0f766e',
          tealHover: '#115e59',
          blue: '#0369a1',
        }
      }
    }
  },
  plugins: []
}
