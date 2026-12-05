import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://autark8s.org',
  integrations: [
    react(),
    starlight({
      title: 'autark8s',
      description: 'Several production clusters on as many servers as you want.',
      favicon: '/favicon.svg',
      customCss: ['./src/styles/site.css', './src/styles/starlight.css'],
      components: {
        Header: './src/components/starlight/Header.astro',
        Footer: './src/components/starlight/Footer.astro',
        ThemeProvider: './src/components/starlight/ThemeProvider.astro',
        ThemeSelect: './src/components/starlight/Empty.astro',
      },
      expressiveCode: {
        themes: ['github-dark', 'github-light'],
        styleOverrides: {
          borderRadius: 'var(--radius-md)',
          borderColor: 'var(--border-subtle)',
          codeBackground: 'var(--bg-code)',
          codeFontFamily: 'var(--font-mono)',
          uiFontFamily: 'var(--font-body)',
          frames: { frameBoxShadowCssValue: 'none' },
        },
      },
    }),
  ],
});
