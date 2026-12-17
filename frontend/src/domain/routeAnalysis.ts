import type { AccidentFeature } from '../../../shared/src/types';
import type { Coordinates, RouteAnalysis, RouteSegment } from '../types';
import { ACCIDENT_RADIUS_METERS, colorForAccidents } from './accidentRisk';
import { distanceToSegmentInMeters } from './geo';

/** Counts the accidents on each route segment, i.e. within `radiusMeters` of the route line. */
export function analyzeRoute(
	coordinates: Coordinates[],
	accidents: AccidentFeature[],
	radiusMeters = ACCIDENT_RADIUS_METERS,
): RouteAnalysis {
	const segments: RouteSegment[] = [];
	// An accident close to two adjacent segments colors both, but counts only once for the route.
	const accidentsOnRoute = new Set<AccidentFeature>();

	for (let index = 0; index < coordinates.length - 1; index += 1) {
		const start = coordinates[index];
		const end = coordinates[index + 1];
		let accidentCount = 0;

		for (const accident of accidents) {
			const [lng, lat] = accident.geometry.coordinates;
			if (distanceToSegmentInMeters({ lat, lng }, start, end) <= radiusMeters) {
				accidentCount += accident.properties.count;
				accidentsOnRoute.add(accident);
			}
		}

		segments.push({ start, end, accidentCount, color: colorForAccidents(accidentCount) });
	}

	let nearbyAccidents = 0;
	for (const accident of accidentsOnRoute) nearbyAccidents += accident.properties.count;

	return { segments, nearbyAccidents, affectedLocations: accidentsOnRoute.size };
}
