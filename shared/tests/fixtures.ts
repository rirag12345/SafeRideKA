import type { AccidentFeature, PolygonCollection } from '../src/types';

export function accident(id = 'test-1', count = 3): AccidentFeature {
	return {
		type: 'Feature',
		properties: { id, count, year: 2025, category: 'Radverkehr', street: 'Teststraße' },
		geometry: { type: 'Point', coordinates: [8.4, 49] },
	};
}

export function polygon(...rings: number[][][]): PolygonCollection {
	return {
		type: 'FeatureCollection',
		features: [
			{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: rings } },
		],
	};
}

export const square = (min: number, max: number) => [
	[min, min],
	[max, min],
	[max, max],
	[min, max],
	[min, min],
];
