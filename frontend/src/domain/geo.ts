import type { Coordinates } from '../types';

/*
 * On city scale we can treat lat/lng as a flat plane: one degree of latitude is always ~111 km,
 * one degree of longitude is shorter by the factor cos(latitude). With that scaling, school
 * geometry (Pythagoras, projections) gives distances in meters - accurate to centimeters for street segments and to a few meters
 * over several kilometers, which is plenty for this app.
 */
const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180;

function metersPerDegreeLongitude(lat: number): number {
	return METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
}

/** How many meters `to` lies east and north of `from`. */
function offsetInMeters(from: Coordinates, to: Coordinates) {
	return {
		east: (to.lng - from.lng) * metersPerDegreeLongitude(from.lat),
		north: (to.lat - from.lat) * METERS_PER_DEGREE,
	};
}

export function distanceInMeters(a: Coordinates, b: Coordinates): number {
	const { east, north } = offsetInMeters(a, b);
	return Math.hypot(east, north);
}

/** Shortest distance from `point` to the straight line piece between `start` and `end`. */
export function distanceToSegmentInMeters(
	point: Coordinates,
	start: Coordinates,
	end: Coordinates,
): number {
	const segment = offsetInMeters(start, end);
	const toPoint = offsetInMeters(start, point);
	const segmentLengthSquared = segment.east ** 2 + segment.north ** 2;
	if (segmentLengthSquared === 0) return distanceInMeters(start, point);

	// Position of the closest point on the segment: 0 = at start, 1 = at end.
	const projection =
		(toPoint.east * segment.east + toPoint.north * segment.north) / segmentLengthSquared;
	const t = Math.min(1, Math.max(0, projection));
	return Math.hypot(toPoint.east - t * segment.east, toPoint.north - t * segment.north);
}

/**
 * Point next to the middle of the line start → end, `offsetMeters` away at a right angle.
 * Positive offsets lie to the left of the travel direction, negative ones to the right.
 */
export function pointBesideLine(
	start: Coordinates,
	end: Coordinates,
	offsetMeters: number,
): Coordinates {
	const middle = { lat: (start.lat + end.lat) / 2, lng: (start.lng + end.lng) / 2 };
	const direction = offsetInMeters(start, end);
	const length = Math.hypot(direction.east, direction.north);
	if (length === 0) return middle;

	// Turning the direction (east, north) by 90° to the left gives (−north, east).
	const east = (-direction.north / length) * offsetMeters;
	const north = (direction.east / length) * offsetMeters;
	return {
		lat: middle.lat + north / METERS_PER_DEGREE,
		lng: middle.lng + east / metersPerDegreeLongitude(middle.lat),
	};
}
