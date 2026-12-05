import { memo } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { BASEMAP_ATTRIBUTION, BASEMAP_REFERRER_POLICY, BASEMAP_TILE_URL } from '@/shared/basemap';
import '@/shared/leaflet-default-icon';

interface PropertyMapProps {
  /**
   * Tupla, não `LatLngExpression`: o comparador do `memo` abaixo indexa por
   * posição, e com um `{ lat, lng }` ele compararia `undefined === undefined`,
   * concluiria "igual" e o mapa nunca re-renderizaria ao trocar de coordenada —
   * em silêncio. Os dois call sites já passam tupla.
   */
  center: [number, number];
  interactive?: boolean;
  className?: string;
}

/**
 * Optimized Leaflet map component for property locations.
 * Configured for performance and smooth tile loading.
 */
export const PropertyMap = memo<PropertyMapProps>(
  ({ center, interactive = true, className }) => {
    return (
      <div className={className}>
        <MapContainer
          center={center}
          zoom={15}
          minZoom={10}
          maxZoom={18}
          zoomSnap={0.5}
          zoomDelta={0.5}
          dragging={interactive}
          touchZoom={interactive}
          scrollWheelZoom={interactive}
          doubleClickZoom={interactive}
          boxZoom={interactive}
          keyboard={interactive}
          zoomControl={interactive}
          // O controle de atribuição fica LIGADO: o tier grátis do CARTO exige o
          // crédito visível em todo mapa. Ele era `false` aqui, o que tornava
          // inerte a string passada ao `TileLayer` logo abaixo.
          preferCanvas={true}
          wheelPxPerZoomLevel={120}
          tapTolerance={15}
          wheelDebounceTime={100}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url={BASEMAP_TILE_URL}
            attribution={BASEMAP_ATTRIBUTION}
            // A chave do basemap é validada pelo `Referer` e recusa (403) um
            // pedido sem ele. Ver `shared/basemap.ts`.
            referrerPolicy={BASEMAP_REFERRER_POLICY}
            // 19, not 18: with detectRetina on, Leaflet auto-decrements the layer's own
            // maxZoom by 1 on retina screens (to compensate for @2x tiles), which used to
            // leave it one level below the map's maxZoom=18 and blanked tiles at max zoom
            // on retina devices. 19 here lands on 18 after that adjustment.
            maxZoom={19}
            maxNativeZoom={18}
            minZoom={10}
            tileSize={256}
            keepBuffer={interactive ? 3 : 2}
            updateWhenIdle={true}
            updateWhenZooming={false}
            opacity={1}
            zIndex={1}
            detectRetina={true}
            crossOrigin={true}
          />
          <Marker position={center} />
        </MapContainer>
      </div>
    );
  },
  // Only re-render if something that affects the map actually changes.
  // `className` entra na conta porque o call site do detalhe o usa para
  // dimensionar o mapa; ignorá-lo deixaria o box desatualizado.
  (prevProps, nextProps) =>
    prevProps.center[0] === nextProps.center[0] &&
    prevProps.center[1] === nextProps.center[1] &&
    prevProps.interactive === nextProps.interactive &&
    prevProps.className === nextProps.className,
);

PropertyMap.displayName = 'PropertyMap';
