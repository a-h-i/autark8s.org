import { index, routes } from './generated/versions.json';

const latestIndex = (index as Record<string, string>).latest;
const latestRoutes = (routes as Record<string, string[]>).latest ?? [];

// The entry point of the latest docs.
export const docsHref = `/docs/latest/${latestIndex}/`;

// A page of the latest docs, or the docs' entry point when that version has no such page.
export const docsPage = (route: string) => (latestRoutes.includes(route) ? `/docs/latest/${route}/` : docsHref);
export const quickstartHref = docsPage('quickstart');
