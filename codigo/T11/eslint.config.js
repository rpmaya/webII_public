// eslint.config.js
import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    rules: {
      // Express reconoce el error handler por sus 4 parámetros, aunque no se usen todos
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }]
    }
  }
];
