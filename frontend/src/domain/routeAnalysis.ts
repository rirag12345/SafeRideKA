import type { AccidentFeature } from '../../../shared/src/types';
import type { Coordinates, RouteAnalysis, RouteSegment } from '../types';
import { ACCIDENT_RADIUS_METERS, colorForAccidents } from './accidentRisk';

const EARTH_RADIUS_METERS = 6_371_000;

export function distanceInMeters(a: Coordinates, b: Coordinates): number {
	const lat1 = (a.lat * Math.PI) / 180;
	const lat2 = (b.lat * Math.PI) / 180;
	const deltaLat = ((b.lat - a.lat) * Math.PI) / 180;
	const deltaLng = ((b.lng - a.lng) * Math.PI) / 180;
	const h =
		Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

	return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function distanceToSegment(point: Coordinates, start: Coordinates, end: Coordinates): number {
	const segmentLength = distanceInMeters(start, end);
	if (segmentLength === 0) return distanceInMeters(point, start);

	const projection =
		((point.lat - start.lat) * (end.lat - start.lat) +
			(point.lng - start.lng) * (end.lng - start.lng)) /
		((end.lat - start.lat) ** 2 + (end.lng - start.lng) ** 2);
	const clamped = Math.max(0, Math.min(1, projection));
	const nearest: Coordinates = {
		lat: start.lat + clamped * (end.lat - start.lat),
		lng: start.lng + clamped * (end.lng - start.lng),
	};

	return distanceInMeters(point, nearest);
}

export function analyzeRoute(
	coordinates: Coordinates[],
	accidentFeatures: AccidentFeature[],
	radiusMeters = ACCIDENT_RADIUS_METERS,
): RouteAnalysis {
	const routeAccidentIds = new Set<string>();
	const segments: RouteSegment[] = [];

	for (let index = 0; index < coordinates.length - 1; index += 1) {
		const start = coordinates[index];
		const end = coordinates[index + 1];
		let accidentCount = 0;

		accidentFeatures.forEach((feature) => {
			const [lng, lat] = feature.geometry.coordinates;
			const accident = { lat, lng };

			if (distanceToSegment(accident, start, end) <= radiusMeters) {
				accidentCount += feature.properties.count;
				routeAccidentIds.add(feature.properties.id);
			}
		});

		segments.push({
			start,
			end,
			accidentCount,
			color: colorForAccidents(accidentCount),
		});
	}

	const affectedAccidents = routeAccidentIds.size
		? accidentFeatures.filter((feature) => routeAccidentIds.has(feature.properties.id))
		: [];
	const nearbyAccidents = affectedAccidents.reduce(
		(sum, feature) => sum + feature.properties.count,
		0,
	);

	return { segments, nearbyAccidents, affectedLocations: affectedAccidents.length };
}
