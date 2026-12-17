import { isFiniteNumber, isRecord } from '../../../shared/src/validation';
import { environment } from '../config/env';
import type { Coordinates, OsrmRoute } from '../types';

/**
 * Requests bicycle routes through the given waypoints. The first route is OSRM's recommendation;
 * with `alternatives` OSRM may add that many more (only for routes without via points).
 */
export async function requestBicycleRoutes(
	waypoints: Coordinates[],
	signal?: AbortSignal,
	alternatives = 0,
): Promise<OsrmRoute[]> {
	const coordinates = waypoints.map(({ lat, lng }) => `${lng},${lat}`).join(';');
	const alternativesParameter = alternatives > 0 ? `&alternatives=${alternatives}` : '';
	const response = await fetch(
		`${environment.routingBaseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false${alternativesParameter}`,
		{ signal },
	);

	if (!response.ok) {
		throw new Error('Der Routing-Dienst ist momentan nicht erreichbar.');
	}

	const data: unknown = await response.json();
	if (!isRecord(data) || data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes.length) {
		throw new Error('Zwischen diesen Punkten konnte keine Fahrradroute gefunden werden.');
	}

	const routes: unknown[] = data.routes;
	if (!routes.every(isOsrmRoute)) {
		throw new Error('Der Routing-Dienst hat ungültige Routendaten geliefert.');
	}
	return routes;
}

function isOsrmRoute(value: unknown): value is OsrmRoute {
	return (
		isRecord(value) &&
		isFiniteNumber(value.distance) &&
		value.distance >= 0 &&
		isFiniteNumber(value.duration) &&
		value.duration >= 0 &&
		isRecord(value.geometry) &&
		value.geometry.type === 'LineString' &&
		Array.isArray(value.geometry.coordinates) &&
		value.geometry.coordinates.length >= 2 &&
		value.geometry.coordinates.every(
			(point: unknown) =>
				Array.isArray(point) &&
				point.length === 2 &&
				point.every(isFiniteNumber) &&
				Math.abs(point[0]) <= 180 &&
				Math.abs(point[1]) <= 90,
		)
	);
}
