module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': 'off',
    // Enforce no unused variables — helps catch stale imports early
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    // This project documents prop shapes via JSDoc comments rather than
    // PropTypes (which is in maintenance mode and adds a runtime dependency).
    'react/prop-types': 'off',
  },
}
