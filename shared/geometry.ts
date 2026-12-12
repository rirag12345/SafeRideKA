import type { FeatureCollection, Polygon } from 'geojson';

export type PolygonCollection = FeatureCollection<Polygon>;

export function parsePolygonCollection(value: unknown): PolygonCollection {
	assertPolygonCollection(value);
	return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function assertPolygonCollection(value: unknown): asserts value is PolygonCollection {
	if (
		!isRecord(value) ||
		value.type !== 'FeatureCollection' ||
		!Array.isArray(value.features) ||
		!value.features.length
	) {
		throw new Error('Ungültige GeoJSON-Stadtgrenze.');
	}
	for (const feature of value.features) {
		if (
			!isRecord(feature) ||
			feature.type !== 'Feature' ||
			!isRecord(feature.geometry) ||
			feature.geometry.type !== 'Polygon' ||
			!Array.isArray(feature.geometry.coordinates) ||
			!feature.geometry.coordinates.length ||
			!feature.geometry.coordinates.every(
				(ring: unknown) =>
					Array.isArray(ring) &&
					ring.length >= 4 &&
					ring.every(
						(point: unknown) =>
							Array.isArray(point) &&
							point.length >= 2 &&
							typeof point[0] === 'number' &&
							Number.isFinite(point[0]) &&
							Math.abs(point[0]) <= 180 &&
							typeof point[1] === 'number' &&
							Number.isFinite(point[1]) &&
							Math.abs(point[1]) <= 90,
					) &&
					ring[0][0] === ring[ring.length - 1][0] &&
					ring[0][1] === ring[ring.length - 1][1],
			)
		) {
			throw new Error('Ungültige Polygongeometrie der Stadtgrenze.');
		}
	}
}

function ringContainsPoint(ring: number[][], longitude: number, latitude: number): boolean {
	let inside = false;

	for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
		const [currentLng, currentLat] = ring[index];
		const [previousLng, previousLat] = ring[previous];
		const crossesLatitude = currentLat > latitude !== previousLat > latitude;
		const intersectionLongitude =
			((previousLng - currentLng) * (latitude - currentLat)) / (previousLat - currentLat) +
			currentLng;

		if (crossesLatitude && longitude < intersectionLongitude) {
			inside = !inside;
		}
	}

	return inside;
}

export function boundaryContainsPoint(
	boundary: PolygonCollection,
	latitude: number,
	longitude: number,
): boolean {
	return boundary.features.some(({ geometry }) => {
		const [outerRing, ...holes] = geometry.coordinates;
		return (
			ringContainsPoint(outerRing, longitude, latitude) &&
			!holes.some((ring) => ringContainsPoint(ring, longitude, latitude))
		);
	});
}
