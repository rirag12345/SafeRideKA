import L from 'leaflet';
import type {FeatureCollection, Polygon} from 'geojson';
export { boundaryContainsPoint } from '../lib/geometry';

export const KARLSRUHE_CENTER = L.latLng(49.009, 8.404);
export const DEFAULT_MAP_ZOOM = 12;
export const KARLSRUHE_BOUNDARY_URL = '/data/karlsruhe.geojson';

export type KarlsruheBoundary = FeatureCollection<Polygon>;

export const KARLSRUHE_BOUNDS = L.latLngBounds(
	L.latLng(48.9404481, 8.2774334),
	L.latLng(49.0912838, 8.5417299),
);

let boundaryPromise: Promise<KarlsruheBoundary> | undefined;

export function loadKarlsruheBoundary(): Promise<KarlsruheBoundary> {
	boundaryPromise ??= fetch(KARLSRUHE_BOUNDARY_URL).then((response) => {
		if (!response.ok) {
			throw new Error('Die Grenze von Karlsruhe konnte nicht geladen werden.');
		}
		return response.json() as Promise<KarlsruheBoundary>;
	});

	return boundaryPromise;
}
