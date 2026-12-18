import { lazy, type ReactNode } from 'react';
import { Navigate, matchRoutes } from 'react-router-dom';
import type { HTMLMotionProps } from 'motion/react';

import { Home } from '@/pages/home';
import { Properties } from '@/pages/properties';
import { Contact } from '@/pages/contact';
import { Profile } from '@/pages/profile';
import { Login } from '@/pages/login';
import { NotFound } from '@/pages/not-found';

/**
 * As telas acima ficam no chunk inicial porque são a vitrine: quem chega pelo link
 * de um imóvel ou pelo Google entra por uma delas, e um round-trip a mais antes do
 * primeiro pixel é o que menos se quer aí.
 *
 * As cinco abaixo saem dele. Tudo era um bundle único de ~900KB, e o custo maior nem
 * é o tamanho das páginas em si: `property-details` e `property-form` arrastam o
 * Leaflet junto, que é pesado e não serve para nada em quem só abre a home. As três
 * do console então só existem para quem fez login.
 *
 * `.then` remapeando para `default` porque as páginas usam named export, e `lazy`
 * espera um módulo com export default. A alternativa seria mudar o export de cinco
 * arquivos e de todos os specs que os importam — bem mais estrago do que esta linha.
 *
 * O `<Suspense>` que sustenta isso está em `app.tsx`, por dentro da shell: a nav
 * continua na tela enquanto o chunk chega.
 */
const PropertyDetails = lazy(() =>
  import('@/pages/property-details').then((m) => ({ default: m.PropertyDetails })),
);
const Dashboard = lazy(() => import('@/pages/dashboard').then((m) => ({ default: m.Dashboard })));
const Settings = lazy(() => import('@/pages/settings').then((m) => ({ default: m.Settings })));
const Trash = lazy(() => import('@/pages/trash').then((m) => ({ default: m.Trash })));
const PropertyForm = lazy(() =>
  import('@/pages/property-form').then((m) => ({ default: m.PropertyForm })),
);
const GalleryManagement = lazy(() =>
  import('@/pages/gallery-management').then((m) => ({ default: m.GalleryManagement })),
);

/**
 * Which chrome a route renders inside.
 *
 * - `site` — public storefront: top nav on desktop, bottom nav on mobile.
 * - `console` — authenticated operator surface: persistent sidebar.
 *
 * There was a third, `focused` — no chrome at all — which existed for the login screen and
 * nothing else. When login moved to `site` it had zero routes, and a shell kind that no
 * screen uses is a branch nobody exercises and a paragraph of documentation that quietly
 * stops being true. Reintroducing it is the two lines below plus one in `app.tsx`.
 */
export type ShellKind = 'site' | 'console';

export interface AppRoute {
  path: string;
  element: ReactNode;
  shell: ShellKind;
  /** Wrap in `ProtectedRoute`. */
  guarded?: boolean;
  /** Suppress the mobile bottom nav on a single-task screen, in either shell. */
  hideMobileNav?: boolean;
  /** Page transition, forwarded to `PageWrapper`. */
  motion?: HTMLMotionProps<'main'>;
  /** Lock the page to viewport height (avoids the mobile keyboard resizing the layout). */
  noScroll?: boolean;
  /** Always start at the top instead of restoring the previous scroll position. */
  resetScroll?: boolean;
  /**
   * Ask search engines not to index the route (`RouteHead` renders `noindex` instead of a
   * canonical). Guarded routes don't need it: a crawler has no session, so it is sent to
   * `/login`, which carries the flag itself.
   */
  noindex?: boolean;
}

/**
 * The route table, as data.
 *
 * Previously the routes lived as JSX in `app.tsx` while the decision of whether to show
 * the bottom nav lived in a separate `ROUTES_WITHOUT_BOTTOM_NAV` array, and the
 * "always scroll to top" exception for the gallery was hardcoded inside the scroll-
 * restoration effect. Three places had to agree about one route. They now don't have to:
 * each route declares its own chrome and scroll behaviour, and `app.tsx` just renders it.
 */
export const APP_ROUTES: AppRoute[] = [
  // ── Public storefront ──────────────────────────────────────────────────────
  // `/` is a home, not the results grid. The app used to open on a wall of cards with no
  // context or proposition; the listing moved to `/imoveis`.
  { path: '/', element: <Home />, shell: 'site' },
  { path: '/imoveis', element: <Properties />, shell: 'site' },
  { path: '/contact', element: <Contact />, shell: 'site', noScroll: true },
  { path: '/profile', element: <Profile />, shell: 'site' },

  // Keeps links and bookmarks to the retired full-page filters route working. The filter
  // form is now a responsive modal on the listing itself, so there is nowhere else to go —
  // and the query string carries over, so a shared filtered link still lands filtered.
  { path: '/search/filters', element: <Navigate to="/imoveis" replace />, shell: 'site' },

  {
    path: '/properties/:id',
    element: <PropertyDetails />,
    shell: 'site',
    hideMobileNav: true,
    // Slides in from the right, reading as "deeper into" the results.
    motion: {
      initial: { x: '100%' },
      animate: { x: 0 },
      exit: { x: '100%' },
      transition: { type: 'spring', damping: 30, stiffness: 300 },
    },
  },

  // ── Authentication ─────────────────────────────────────────────────────────
  // Storefront chrome, not a bare screen: signing in is reached *from* the nav — the third
  // site item is literally "Entrar" → here — so removing the nav on arrival stranded the
  // visitor with no way back to the listing except the browser's own back button.
  { path: '/login', element: <Login />, shell: 'site', noScroll: true, noindex: true },

  // ── Console ────────────────────────────────────────────────────────────────
  { path: '/dashboard', element: <Dashboard />, shell: 'console', guarded: true },
  { path: '/settings', element: <Settings />, shell: 'console', guarded: true },
  { path: '/trash', element: <Trash />, shell: 'console', guarded: true },
  {
    path: '/properties/new',
    element: <PropertyForm />,
    shell: 'console',
    guarded: true,
    // The wizard has its own fixed "Continuar" bar at the bottom — same position as the
    // console's mobile nav, and without this the nav's higher z-index paints over it.
    hideMobileNav: true,
  },
  {
    path: '/properties/:id/edit',
    element: <PropertyForm />,
    shell: 'console',
    guarded: true,
    hideMobileNav: true,
  },
  {
    path: '/properties/:id/gallery',
    element: <GalleryManagement />,
    shell: 'console',
    guarded: true,
    // Same reason as the wizard: this page owns the bottom of a phone's viewport — its own
    // "Concluir" bar, and the room manager's selection bar. The gallery's bar is `fixed
    // bottom-0` and the console's nav is too, at `z-(--z-fixed)` and rendered *after*
    // `{children}` — so the nav painted over it and the button was in the DOM but invisible
    // and untouchable on mobile.
    hideMobileNav: true,
    // The gallery is a workspace, not a document: reopening it mid-scroll from a
    // previous session is disorienting.
    resetScroll: true,
  },
];

/**
 * Catch-all. There was no `*` route before, so a typo'd or dead URL rendered the shell
 * with an empty content area — a broken-looking page with no way to tell what happened.
 */
export const NOT_FOUND_ROUTE: AppRoute = {
  path: '*',
  element: <NotFound />,
  shell: 'site',
  // The SPA answers 200 for any URL, so without this every dead link is a soft 404 that
  // can end up in the index.
  noindex: true,
};

const MATCHABLE = APP_ROUTES.map((route) => ({ path: route.path }));

/**
 * The route that matches `pathname`, or the catch-all.
 *
 * Uses `matchRoutes` rather than scanning the array with `matchPath`, because the two
 * rank candidates differently and only one of them agrees with the renderer. `/properties/new`
 * matches both `/properties/:id` and `/properties/new`; a linear scan picks whichever is
 * listed first, while `<Routes>` always prefers the static segment over the dynamic one.
 * Getting this wrong is silent and asymmetric: the *page* would be the wizard while the
 * *shell* around it was the public storefront.
 */
export function resolveRoute(pathname: string): AppRoute {
  const matches = matchRoutes(MATCHABLE, pathname);
  const matchedPath = matches?.at(-1)?.route.path;

  return APP_ROUTES.find((route) => route.path === matchedPath) ?? NOT_FOUND_ROUTE;
}
