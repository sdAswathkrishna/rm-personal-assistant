export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'bg-main': '#0e0e0e',
        'bg-sidebar': '#111111',
        'bg-card': '#191919',
        'bg-card-hover': '#1f1f1f',
        'border-dim': '#252525',
        'text-primary': '#f0f0f0',
        'text-secondary': '#898989',
        'text-muted': '#505050',
        'accent': '#c27d3e',
        'accent-muted': 'rgba(194,125,62,0.12)',
        'tag-risk': '#df7055',
        'tag-decision': '#7aaae0',
        'tag-save': '#6ec89a',
        'tag-nba': '#c0a0f0',
        'tag-auto': '#888888',
        'green-status': '#3d8a5e',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      }
    }
  },
  plugins: []
}
