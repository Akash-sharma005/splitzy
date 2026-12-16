import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'docs/**'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  // Node: server, shared, root config files
  {
    files: ['server/**/*.js', 'shared/**/*.js', '*.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  // Tests (Jest)
  {
    files: ['**/*.test.js', 'server/src/test/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
  // React client
  {
    files: ['client/**/*.{js,jsx}'],
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Core no-unused-vars can't see JSX usage; components are PascalCase (same as Vite's template).
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^([A-Z]|_)' }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  prettier,
];
