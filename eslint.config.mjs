import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['**/dist/**', '**/node_modules/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  // "essential" catches errors only; formatting rules would rewrite the whole code base.
  ...vue.configs['flat/essential'],
  {
    files: ['**/*.{ts,vue,js}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { parser: ts.parser }
    },
    rules: {
      // Component names mirror the public API (NmButton comes from Button.vue).
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': 'off'
    }
  },
  // TypeScript already reports undefined identifiers, and does so with type information.
  { files: ['**/*.{ts,vue}'], rules: { 'no-undef': 'off' } }
)
