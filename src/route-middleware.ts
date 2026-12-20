import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { paginate } from './pagination';
import { isArchivedDocsPath } from './sitemap';

// Keeps previous/next links inside the page's version and omits canonical on noindex archived docs.
export const onRequest = defineRouteMiddleware((context) => {
  const { pagination, head } = context.locals.starlightRoute;
  Object.assign(pagination, { prev: undefined, next: undefined }, paginate(context.url.pathname, pagination));
  if (isArchivedDocsPath(context.url.pathname)) {
    for (let i = head.length - 1; i >= 0; i--) {
      if (head[i].tag === 'link' && head[i].attrs?.rel === 'canonical') head.splice(i, 1);
    }
  }
});
