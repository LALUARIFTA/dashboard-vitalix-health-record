export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        surface: {
          canvas: '#E8EDF5',
          shell: '#FFFFFF',
          card: '#F4F6FA',
          subtle: '#EEF1F7',
          dark: '#0F172A',
        }
      },
      boxShadow: {
        'shell': '0 24px 60px -15px rgba(15, 23, 42, 0.12)',
        'card-hover': '0 14px 32px -10px rgba(79, 70, 229, 0.14)',
        'soft': '0 4px 16px -4px rgba(15, 23, 42, 0.06)',
      }
    }
  }
};
