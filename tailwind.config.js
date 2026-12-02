/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        parchment: '#F4F1EA',
        charcoal: '#18181B',
        board: {
          sage: '#769656',
          cream: '#EEEED2',
        },
        rarity: {
          common: '#64748B',
          rare: '#2563EB',
          legendary: '#D97706',
          boss: '#DC2626',
        },
      },
      boxShadow: {
        brutal: '4px 4px 0px #000000',
        'brutal-sm': '2px 2px 0px #000000',
        'brutal-lg': '6px 6px 0px #000000',
        'brutal-dark': '4px 4px 0px #09090B',
      },
    },
  },
  plugins: [],
}
