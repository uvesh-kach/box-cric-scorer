/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      keyframes: {
        'toast-enter': {
          '0%': { transform: 'translateY(100%) scale(0.95)', opacity: '0' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
        'toast-leave': {
          '0%': { transform: 'translateY(0) scale(1)', opacity: '1' },
          '100%': { transform: 'translateY(100%) scale(0.95)', opacity: '0' },
        },
        'overlay-enter': {
          '0%': { transform: 'translateY(-100%) scale(0.95)', opacity: '0' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
        'overlay-leave': {
          '0%': { transform: 'translateY(0) scale(1)', opacity: '1' },
          '100%': { transform: 'translateY(-100%) scale(0.95)', opacity: '0' },
        }
      },
      animation: {
        'toast-enter': 'toast-enter 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'toast-leave': 'toast-leave 0.2s cubic-bezier(0.5, 0, 1, 1) forwards',
        'overlay-enter': 'overlay-enter 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'overlay-leave': 'overlay-leave 0.3s cubic-bezier(0.5, 0, 1, 1) forwards',
      }
    },
  },
  plugins: [],
}