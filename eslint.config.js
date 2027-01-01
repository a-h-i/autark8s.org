import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', '.astro/', 'src/generated/', 'src/content/docs/docs/', '.content-cache/', 'public/'] },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  astro.configs.recommended,
  {
    languageOptions: { parserOptions: { project: true, tsconfigRootDir: import.meta.dirname } },
  },
  // bun:test types `expect(...).rejects` as void, and it has to be awaited.
  { files: ['**/*.test.ts'], rules: { '@typescript-eslint/await-thenable': 'off' } },
  // Astro types every element in a template as any.
  { files: ['**/*.astro'], rules: { '@typescript-eslint/no-unsafe-return': 'off' } },
  { files: ['**/*.{js,mjs}'], extends: [tseslint.configs.disableTypeChecked] },
);
