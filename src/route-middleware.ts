import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { paginate } from './pagination';

// Keeps previous and next links inside the page's own version.
export const onRequest = defineRouteMiddleware((context) => {
  const { pagination } = context.locals.starlightRoute;
  Object.assign(pagination, { prev: undefined, next: undefined }, paginate(context.url.pathname, pagination));
});
