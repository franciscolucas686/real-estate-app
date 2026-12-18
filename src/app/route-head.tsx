import type { AppRoute } from '@/app/routes';

/**
 * The site's official address, fixed on purpose. Read from `window.location.origin` it
 * would let `www.` and the project's `*.vercel.app` declare themselves canonical — the
 * duplicates this exists to fold into the apex.
 *
 * Not a `VITE_*` variable: it is the same in every environment, and a dev build pointing
 * its canonical at production is harmless.
 */
const SITE_ORIGIN = 'https://francinegestoraimobiliaria.com';

/**
 * The per-route `<head>` tags search engines read: a canonical URL, or `noindex`.
 *
 * Renders `<link>`/`<meta>` straight from JSX — React 19 hoists both into `document.head`
 * and removes them on unmount, so there is no effect and no manual DOM work.
 *
 * The canonical drops the query string deliberately. Filters live in the URL, and
 * `/imoveis?tipo=…&utm_source=…` must consolidate into `/imoveis` rather than become a
 * separate indexed page per combination.
 *
 * Not in `index.html`: that file is served for every route, so a static canonical there
 * would point every page at the home.
 */
export function RouteHead({ route, pathname }: { route: AppRoute; pathname: string }) {
  if (route.noindex) return <meta name="robots" content="noindex" />;
  return <link rel="canonical" href={`${SITE_ORIGIN}${pathname}`} />;
}
