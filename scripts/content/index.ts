import { mkdirSync, writeFileSync } from 'node:fs';

// Stub until the content pipeline lands: one placeholder page so Starlight builds.
mkdirSync('src/content/docs/docs', { recursive: true });
writeFileSync('src/content/docs/docs/index.md', '---\ntitle: Documentation\n---\n\nDocumentation is generated at build time.\n');
