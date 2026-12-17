tailwind.config = {
  theme: {
    extend: {
      colors: {
        forest: '#134A3C',
        pine: '#0E3A2F',
        moss: '#1F6350',
        ink: '#133B30',
        leaf: '#A8D46F',
        sprout: '#72AF47',
        mist: '#F3F8EE',
        dew: '#E4F0DA',
      },
      fontFamily: {
        display: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(19,59,48,.05), 0 10px 30px -12px rgba(19,59,48,.18)',
        lift: '0 2px 4px rgba(19,59,48,.06), 0 24px 60px -20px rgba(19,59,48,.35)',
      },
    },
  },
};
