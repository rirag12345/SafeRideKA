import { parsePolygonCollection, type PolygonCollection } from '../../shared/geometry';

let boundaryPromise: Promise<PolygonCollection> | undefined;

export function loadKarlsruheBoundary(): Promise<PolygonCollection> {
	boundaryPromise ??= fetch('/data/karlsruhe.geojson')
		.then(async (response) => {
			if (!response.ok) {
				throw new Error('Die Grenze von Karlsruhe konnte nicht geladen werden.');
			}
			return parsePolygonCollection(await response.json());
		})
		.catch((error: unknown) => {
			boundaryPromise = undefined;
			throw error;
		});

	return boundaryPromise;
}
