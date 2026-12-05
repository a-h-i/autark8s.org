import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import { existsSync, readFileSync } from 'node:fs';

const generated = (name, fallback) =>
  existsSync(`src/generated/${name}`) ? JSON.parse(readFileSync(`src/generated/${name}`, 'utf8')) : fallback;
const { versions, routes } = generated('versions.json', { versions: [], routes: {} });
const redirects = generated('redirects.json', {});

const SECTIONS = [
  ['Runbooks', 'runbooks'],
  ['Procedures', 'procedures'],
  ['Troubleshooting', 'troubleshooting'],
  ['Architecture', 'architecture'],
  ['Releases', 'releases'],
];

const sidebarFor = ({ minor }) => ({
  label: minor,
  items: [
    { label: 'Quickstart', link: `/docs/${minor}/quickstart/` },
    ...SECTIONS.filter(([, dir]) => routes[minor]?.some((route) => route === dir || route.startsWith(`${dir}/`))).map(
      ([label, dir]) => ({ label, items: [{ autogenerate: { directory: `docs/${minor}/${dir}` } }] }),
    ),
  ],
});

export default defineConfig({
  site: 'https://autark8s.org',
  redirects,
  integrations: [
    react(),
    starlight({
      title: 'autark8s',
      description: 'Several production clusters on as many servers as you want.',
      favicon: '/favicon.svg',
      customCss: ['./src/styles/site.css', './src/styles/starlight.css'],
      sidebar: versions.map(sidebarFor),
      routeMiddleware: './src/route-middleware.ts',
      components: {
        Sidebar: './src/components/starlight/Sidebar.astro',
        Search: './src/components/starlight/Search.astro',
        PageTitle: './src/components/starlight/PageTitle.astro',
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
