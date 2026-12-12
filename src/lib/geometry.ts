import type { FeatureCollection, Polygon } from 'geojson';

export type PolygonCollection = FeatureCollection<Polygon>;

function ringContainsPoint(ring: number[][], longitude: number, latitude: number): boolean {
	let inside = false;

	for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
		const [currentLng, currentLat] = ring[index];
		const [previousLng, previousLat] = ring[previous];
		const crossesLatitude = currentLat > latitude !== previousLat > latitude;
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
