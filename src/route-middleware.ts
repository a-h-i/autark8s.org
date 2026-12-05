import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// Keeps previous and next links inside the page's own minor.
export const onRequest = defineRouteMiddleware((context) => {
  const minor = /^\/docs\/([^/]+)\//.exec(context.url.pathname)?.[1];
  const { pagination } = context.locals.starlightRoute;
  const inMinor = (link?: { href: string }) => (link && minor && link.href.startsWith(`/docs/${minor}/`) ? link : undefined);
  pagination.prev = inMinor(pagination.prev);
  pagination.next = inMinor(pagination.next);
});
