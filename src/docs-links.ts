import { index, routes } from './generated/versions.json';

const latestIndex = (index as Record<string, string>).latest;
const latestRoutes = (routes as Record<string, string[]>).latest ?? [];

// Latest docs entry point (overview in v0.2+) and direct Quickstart link when present.
export const docsHref = `/docs/latest/${latestIndex}/`;
export const quickstartHref = latestRoutes.includes('quickstart') ? '/docs/latest/quickstart/' : docsHref;
