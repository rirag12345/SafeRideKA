import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAccidentCollection } from '../src/accidents';
import { boundaryContainsPoint, parsePolygonCollection } from '../src/geometry';
import { accident, polygon, square } from './fixtures';

test('shared accident contract rejects invalid and duplicate data', () => {
	const features = [accident()];
	assert.deepEqual(
		parseAccidentCollection({ type: 'FeatureCollection', features }).features,
		features,
	);
	for (const invalidFeatures of [
		[accident('test-1', -1)],
		[accident(), accident()],
		[{ ...accident(), geometry: { type: 'Point', coordinates: [8.4, null] } }],
		[{ ...accident(), properties: { ...accident().properties, month: 13 } }],
	]) {
		assert.throws(() =>
			parseAccidentCollection({ type: 'FeatureCollection', features: invalidFeatures }),
		);
	}
});

test('shared geometry honors polygon holes', () => {
	const boundary = polygon(square(0, 10), square(4, 6));
	assert.equal(boundaryContainsPoint(boundary, 2, 2), true);
	assert.equal(boundaryContainsPoint(boundary, 5, 5), false);
	assert.equal(boundaryContainsPoint(boundary, 11, 11), false);
	assert.deepEqual(parsePolygonCollection(boundary), boundary);
	assert.throws(() => parsePolygonCollection({ type: 'FeatureCollection', features: [] }));
	assert.throws(() =>
		parsePolygonCollection({
			type: 'FeatureCollection',
			features: [{ type: 'Feature', geometry: null }],
		}),
	);
});
