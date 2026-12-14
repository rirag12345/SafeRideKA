import { API_ROUTES } from '../../../shared/src/api';
import { parsePolygonCollection } from '../../../shared/src/geometry';
import type { PolygonCollection } from '../../../shared/src/types';
import { fetchFromApi } from './client';

let boundaryPromise: Promise<PolygonCollection> | undefined;

export function loadKarlsruheBoundary(): Promise<PolygonCollection> {
	boundaryPromise ??= fetchFromApi(
		API_ROUTES.boundary,
		'Die Grenze von Karlsruhe konnte nicht geladen werden.',
	)
		.then(parsePolygonCollection)
		.catch((error: unknown) => {
			boundaryPromise = undefined;
			throw error;
		});

	return boundaryPromise;
}
