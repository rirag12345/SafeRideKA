import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accident } from '../../shared/tests/fixtures';
import { ACCIDENT_RADIUS_METERS, colorForAccidents } from '../src/domain/accidentRisk';
import { formatDistance, formatDuration } from '../src/domain/format';
import { analyzeRoute } from '../src/domain/routeAnalysis';

test('analysis counts a location once across adjacent segments and preserves color thresholds', () => {
	const analysis = analyzeRoute(
		[
			{ lat: 49, lng: 8.399 },
			{ lat: 49, lng: 8.4 },
			{ lat: 49, lng: 8.401 },
		],
		[accident()],
	);
	assert.equal(analysis.nearbyAccidents, 3);
	assert.equal(analysis.affectedLocations, 1);
	assert.deepEqual(
		analysis.segments.map((segment) => segment.accidentCount),
		[3, 3],
	);
	assert.deepEqual([0, 1, 2, 3, 5, 6].map(colorForAccidents), [
		'#16876d',
		'#f2cf4a',
		'#f2cf4a',
		'#ec9f38',
		'#ec9f38',
		'#d1493f',
	]);
	assert.equal(ACCIDENT_RADIUS_METERS, 70);
	const latitudeAtDistance = (meters: number) => 49 + ((meters / 6_371_000) * 180) / Math.PI;
	for (const [meters, expected] of [
		[69.9, 3],
		[70.1, 0],
	]) {
		const feature = accident();
		feature.geometry.coordinates[1] = latitudeAtDistance(meters);
		assert.equal(
			analyzeRoute(
				[
					{ lat: 49, lng: 8.399 },
					{ lat: 49, lng: 8.401 },
				],
				[feature],
			).nearbyAccidents,
			expected,
		);
	}
});

test('distance and duration are formatted for German UI', () => {
	assert.equal(formatDistance(999.4), '999 m');
	assert.equal(formatDistance(1_250), '1,3 km');
	assert.equal(formatDuration(59 * 60), '59 Min.');
	assert.equal(formatDuration(75 * 60), '1 Std. 15 Min.');
});
