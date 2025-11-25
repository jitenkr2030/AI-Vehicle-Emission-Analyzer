/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#D1FAE5',
          500: '#059669',
          700: '#047857',
        },
        secondary: {
          500: '#2563EB',
          700: '#1D4ED8',
        },
        neutral: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
        semantic: {
          warning: '#F59E0B',
          error: '#EF4444',
        }
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '12px',
        'lg': '16px',
        'xl': '24px',
        '2xl': '32px',
        '3xl': '48px',
        '4xl': '64px',
      },
      boxShadow: {
        'md': '0 4px 12px rgba(37, 99, 235, 0.08)',
        'lg': '0 8px 24px rgba(37, 99, 235, 0.12)',
      },
      borderRadius: {
        'card': '16px',
        'button': '12px',
      }
    },
  },
  plugins: [],
}