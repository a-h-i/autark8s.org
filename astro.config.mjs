import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import { existsSync, readFileSync } from 'node:fs';
import { satteri } from '@astrojs/markdown-satteri';
import { mermaidDiagrams } from './src/mermaid-diagrams';
import { redirectTheme } from './src/redirect-theme';
import { includeInSitemap } from './src/sitemap';

const generated = (name, fallback) =>
  existsSync(`src/generated/${name}`) ? JSON.parse(readFileSync(`src/generated/${name}`, 'utf8')) : fallback;
const { versions, sidebar } = generated('versions.json', { versions: [], sidebar: {} });
const redirects = generated('redirects.json', {});

const sidebarFor = ({ slot }) => ({ label: slot, items: sidebar[slot] ?? [] });

const brandFont = (name, cssVariable, file, weight, fallback) => ({
  provider: fontProviders.local(),
  name,
  cssVariable,
  fallbacks: [fallback],
  options: { variants: [{ src: [`./brand/fonts/${file}`], weight, style: 'normal' }] },
});

export default defineConfig({
  site: 'https://autark8s.org',
  fonts: [
    brandFont('Space Grotesk', '--font-display-face', 'space-grotesk.woff2', '300 700', 'sans-serif'),
    brandFont('Inter', '--font-body-face', 'inter.woff2', '100 900', 'sans-serif'),
    brandFont('JetBrains Mono', '--font-mono-face', 'jetbrains-mono.woff2', '400 800', 'monospace'),
  ],
  redirects,
  markdown: { processor: satteri({ hastPlugins: [mermaidDiagrams] }) },
  integrations: [
    redirectTheme(),
    react(),
    sitemap({ filter: includeInSitemap }),
    starlight({
      title: 'autark8s',
      disable404Route: true,
      description:
        'An open-source platform for running production Kubernetes infrastructure on hardware you control, without assembling an entire platform from scratch.',
      favicon: '/favicon.svg',
      customCss: [
        './src/styles/site.css',
        './src/styles/starlight.css',
        './src/styles/mermaid.css',
        './src/styles/tabs.css',
      ],
      sidebar: versions.map(sidebarFor),
      routeMiddleware: './src/route-middleware.ts',
      components: {
        Sidebar: './src/components/starlight/Sidebar.astro',
        Search: './src/components/starlight/Search.astro',
        PageTitle: './src/components/starlight/PageTitle.astro',
        Head: './src/components/starlight/Head.astro',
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
