import L from 'leaflet';
import type {FeatureCollection, Polygon} from 'geojson';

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

function ringContainsPoint(ring: number[][], longitude: number, latitude: number): boolean {
	let inside = false;

	for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
		const [currentLng, currentLat] = ring[index];
		const [previousLng, previousLat] = ring[previous];
		const crossesLatitude =
			currentLat > latitude !== previousLat > latitude;
		const intersectionLongitude =
			((previousLng - currentLng) * (latitude - currentLat)) /
			(previousLat - currentLat) +
			currentLng;

		if (crossesLatitude && longitude < intersectionLongitude) {
			inside = !inside;
		}
	}

	return inside;
}

export function boundaryContainsPoint(
	boundary: KarlsruheBoundary,
	latitude: number,
	longitude: number,
): boolean {
	return boundary.features.some(({geometry}) => {
		const [outerRing, ...holes] = geometry.coordinates;
		return (
			ringContainsPoint(outerRing, longitude, latitude) &&
			!holes.some((ring) => ringContainsPoint(ring, longitude, latitude))
		);
	});
}
