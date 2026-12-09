import js from '@eslint/js';
import globals from 'globals';
import react from '@eslint-react/eslint-plugin';
import hooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  {
    ...react.configs.recommended,
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ...react.configs.recommended.languageOptions,
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...hooks.configs.recommended.rules,
    },
    plugins: { ...react.configs.recommended.plugins, 'react-hooks': hooks },
  },
  {
    files: ['*.js', 'tests/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
