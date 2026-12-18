import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RouteHead } from '@/app/route-head';
import { resolveRoute } from '@/app/routes';

function renderHead(pathname: string) {
  return render(<RouteHead route={resolveRoute(pathname)} pathname={pathname} />);
}

const canonical = () => document.head.querySelector('link[rel="canonical"]');
const robots = () => document.head.querySelector('meta[name="robots"]');

/**
 * What search engines read per route. Asserted on `document.head`, not on the render
 * container: React hoists the tags there, and that is the behaviour the component relies on.
 */
describe('RouteHead', () => {
  it('declara o apex como canonical de uma rota pública', () => {
    renderHead('/imoveis');

    expect(canonical()?.getAttribute('href')).toBe(
      'https://francinegestoraimobiliaria.com/imoveis',
    );
    expect(robots()).toBeNull();
  });

  it('o canonical do detalhe é a URL do próprio imóvel', () => {
    renderHead('/properties/abc-123');

    expect(canonical()?.getAttribute('href')).toBe(
      'https://francinegestoraimobiliaria.com/properties/abc-123',
    );
  });

  it.each(['/login', '/nao-existe'])('%s pede noindex e não declara canonical', (pathname) => {
    renderHead(pathname);

    expect(robots()?.getAttribute('content')).toBe('noindex');
    expect(canonical()).toBeNull();
  });

  it('remove a tag do head ao desmontar', () => {
    const { unmount } = renderHead('/imoveis');
    unmount();

    expect(canonical()).toBeNull();
  });
});
