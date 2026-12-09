import js from '@eslint/js' // Import the core ESLint library
import globals from 'globals' // Import global variables for browser environment
import react from 'eslint-plugin-react' // Import the React ESLint plugin
import reactHooks from 'eslint-plugin-react-hooks' // Import the React Hooks ESLint plugin
import reactRefresh from 'eslint-plugin-react-refresh' // Import the React Refresh ESLint plugin
import { defineConfig, globalIgnores } from 'eslint/config' // Import the ESLint configuration helpers

/**
 * ESLint configuration for the project.
 * Defines global ignores, file patterns, plugins, language options, and rules.
 */
export default defineConfig([
  globalIgnores(['dist', 'server', 'api']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      react,
    },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
  'react/jsx-uses-vars': 'error',
  'react-refresh/only-export-components': 'warn',
  'react-hooks/set-state-in-effect': 'warn',
  'react-hooks/purity': 'warn',
    },
  },
])