export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: { tablet: '768px', desktop: '992px' },
    extend: {
      colors: Object.fromEntries(
        [
          'sidebar',
          'primary',
          'accent',
          'canvas',
          'surface',
          'ink',
          'danger',
          'warning',
        ].map((token) => [token, `var(--color-${token})`]),
      ),
      fontFamily: { sans: ['var(--font-sans)'] },
    },
  },
};
