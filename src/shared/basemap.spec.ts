import { describe, expect, it } from 'vitest';
import { BASEMAP_ATTRIBUTION, BASEMAP_REFERRER_POLICY, BASEMAP_TILE_URL } from '@/shared/basemap';

/**
 * Três requisitos que não se defendem sozinhos, porque violá-los **não** produz erro
 * visível: sem chave o CARTO responde 200 com um tile escrito "API KEY REQUIRED", sem
 * atribuição o mapa fica bonito e fora da licença, e sem `Referer` a chave devolve 403.
 * Nenhum dos três aparece como falha no Network.
 *
 * Deliberadamente **não** se afirma aqui que a chave está preenchida: em `MODE === 'test'`
 * a variável é `undefined` de propósito (o Vitest não carrega `.env.development`), então o
 * asserto seria vermelho sempre. Quem cobre isso é o `console.warn` do módulo em dev.
 */
describe('BASEMAP_TILE_URL', () => {
  it('passa a chave na query — foi a ausência disso que apagou o mapa em produção', () => {
    expect(BASEMAP_TILE_URL).toContain('?key=');
  });

  it('mantém os placeholders que o Leaflet substitui, o {r} do retina incluído', () => {
    expect(BASEMAP_TILE_URL).toContain('{z}/{x}/{y}');
    expect(BASEMAP_TILE_URL).toContain('{r}');
  });

  it('usa o host único documentado, sem o {s} do sharding', () => {
    expect(BASEMAP_TILE_URL).toContain('https://basemaps.cartocdn.com/rastertiles/');
    expect(BASEMAP_TILE_URL).not.toContain('{s}');
  });
});

describe('BASEMAP_ATTRIBUTION', () => {
  it('credita OpenStreetMap e CARTO, com link nos dois', () => {
    // Condição do tier grátis ("CARTO and OpenStreetMap must be credited on every map"),
    // não escolha visual. Os dois mapas já passaram por um estado em que o controle estava
    // desligado e esta string era inerte.
    expect(BASEMAP_ATTRIBUTION).toContain('openstreetmap.org/copyright');
    expect(BASEMAP_ATTRIBUTION).toContain('carto.com/attributions');
    expect(BASEMAP_ATTRIBUTION).toMatch(/>OpenStreetMap</);
    expect(BASEMAP_ATTRIBUTION).toMatch(/>CARTO</);
  });
});

describe('BASEMAP_REFERRER_POLICY', () => {
  it('é uma política que preserva o Referer num pedido cross-origin', () => {
    // As chaves são restritas por host no painel do CARTO e recusam (403, verificado) um
    // pedido que chegue sem `Referer`. Sair desta lista — para `no-referrer` ou
    // `same-origin`, por exemplo — derruba o mapa **só em produção**, com a tela vazia e
    // nada ligando a causa ao mapa.
    const PRESERVA_O_HEADER = [
      'strict-origin-when-cross-origin',
      'strict-origin',
      'origin',
      'origin-when-cross-origin',
      'no-referrer-when-downgrade',
      'unsafe-url',
    ];

    expect(PRESERVA_O_HEADER).toContain(BASEMAP_REFERRER_POLICY);
  });
});
