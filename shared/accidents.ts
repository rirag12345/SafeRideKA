import type { AccidentCollection } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function parseAccidentCollection(value: unknown): AccidentCollection {
	assertAccidentCollection(value);
	return value;
}

function assertAccidentCollection(value: unknown): asserts value is AccidentCollection {
	if (!isRecord(value) || value.type !== 'FeatureCollection' || !Array.isArray(value.features)) {
		throw new Error('Ungültige GeoJSON-Unfalldaten.');
	}

	const ids = new Set<string>();
	for (const feature of value.features) {
		if (!isRecord(feature) || feature.type !== 'Feature') {
			throw new Error('Ungültiges Unfall-Feature.');
		}
		const { properties, geometry } = feature;
		if (
			!isRecord(properties) ||
			typeof properties.id !== 'string' ||
			!properties.id.trim() ||
			ids.has(properties.id) ||
			typeof properties.count !== 'number' ||
			!Number.isInteger(properties.count) ||
			properties.count < 1 ||
			typeof properties.year !== 'number' ||
			!Number.isInteger(properties.year) ||
			(properties.month !== undefined &&
				(typeof properties.month !== 'number' ||
					!Number.isInteger(properties.month) ||
					properties.month < 1 ||
					properties.month > 12)) ||
			typeof properties.category !== 'string' ||
			typeof properties.street !== 'string' ||
			!isRecord(geometry) ||
			geometry.type !== 'Point' ||
			!Array.isArray(geometry.coordinates) ||
			geometry.coordinates.length !== 2 ||
			!geometry.coordinates.every(
				(coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate),
			) ||
			Math.abs(geometry.coordinates[0]) > 180 ||
			Math.abs(geometry.coordinates[1]) > 90
		) {
			throw new Error('Ungültige oder doppelte Unfall-ID, Properties oder Punktgeometrie.');
		}
		ids.add(properties.id);
	}
}
