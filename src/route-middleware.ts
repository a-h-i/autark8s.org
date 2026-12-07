import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { inSection } from './pagination';

// Keeps previous and next links inside the page's own version, and on its side of the release notes.
export const onRequest = defineRouteMiddleware((context) => {
  const { pagination } = context.locals.starlightRoute;
  pagination.prev = inSection(context.url.pathname, pagination.prev);
  pagination.next = inSection(context.url.pathname, pagination.next);
});
