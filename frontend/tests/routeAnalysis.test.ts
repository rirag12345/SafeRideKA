import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accident } from '../../shared/tests/fixtures';
import {
	ACCIDENT_RADIUS_METERS,
	accidentPeriod,
	colorForAccidents,
} from '../src/domain/accidentRisk';
import { formatDistance, formatDuration, formatYearRange } from '../src/domain/format';
import { distanceToSegmentInMeters, pointBesideLine } from '../src/domain/geo';
import { analyzeRoute } from '../src/domain/routeAnalysis';
import type { Coordinates } from '../src/types';

const METERS_PER_DEGREE = (6_371_000 * Math.PI) / 180;
const metersToLat = (meters: number) => meters / METERS_PER_DEGREE;
const metersToLng = (meters: number) =>
	meters / (METERS_PER_DEGREE * Math.cos((49 * Math.PI) / 180));

function accidentAt(position: Coordinates, id = 'test-1', count = 3) {
	const feature = accident(id, count);
	feature.geometry.coordinates = [position.lng, position.lat];
	return feature;
}

// A street at latitude 49 running east, about 1.5 km long.
const EAST_WEST_ROUTE = [
	{ lat: 49, lng: 8.39 },
	{ lat: 49, lng: 8.4 },
	{ lat: 49, lng: 8.41 },
];

test('accidents count up to 15 m from the route, in north-south and east-west direction', () => {
	assert.equal(ACCIDENT_RADIUS_METERS, 15);
	const northSouthRoute = [
		{ lat: 49, lng: 8.4 },
		{ lat: 49.01, lng: 8.4 },
	];
	for (const [meters, expected] of [
		[14.9, 3],
		[15.1, 0],
	]) {
		const north = accidentAt({ lat: 49 + metersToLat(meters), lng: 8.395 });
		const east = accidentAt({ lat: 49.005, lng: 8.4 + metersToLng(meters) });
		assert.equal(analyzeRoute(EAST_WEST_ROUTE, [north]).nearbyAccidents, expected);
		assert.equal(analyzeRoute(northSouthRoute, [east]).nearbyAccidents, expected);
	}
});

test('accidents on a parallel or crossing side street are not counted', () => {
	const onStreet = accidentAt({ lat: 49 + metersToLat(6), lng: 8.395 }, 'on-street', 1);
	const parallelStreet = accidentAt({ lat: 49 + metersToLat(40), lng: 8.395 }, 'parallel', 5);
	const sideStreet = accidentAt({ lat: 49 + metersToLat(30), lng: 8.4 }, 'side-street', 7);

	const analysis = analyzeRoute(EAST_WEST_ROUTE, [onStreet, parallelStreet, sideStreet]);

	assert.equal(analysis.nearbyAccidents, 1);
	assert.equal(analysis.affectedLocations, 1);
});

test('a location next to two segments colors both but is counted once for the route', () => {
	const analysis = analyzeRoute(EAST_WEST_ROUTE, [accident()]);
	assert.deepEqual(
		analysis.segments.map((segment) => segment.accidentCount),
		[3, 3],
	);
	assert.equal(analysis.nearbyAccidents, 3);
	assert.equal(analysis.affectedLocations, 1);
	assert.deepEqual([0, 1, 2, 3, 5, 6].map(colorForAccidents), [
		'#16876d',
		'#f2cf4a',
		'#f2cf4a',
		'#ec9f38',
		'#ec9f38',
		'#d1493f',
	]);
});

test('distance to a segment is measured to its closest point, also beyond its ends', () => {
	const start = { lat: 49, lng: 8.4 };
	const end = { lat: 49.002, lng: 8.403 };
	assert.ok(distanceToSegmentInMeters(start, start, end) < 1e-9);
	const beforeStart = { lat: 49 - metersToLat(10), lng: 8.4 };
	assert.ok(Math.abs(distanceToSegmentInMeters(beforeStart, start, end) - 10) < 0.01);
	const besideMiddle = pointBesideLine(start, end, 12);
	assert.ok(Math.abs(distanceToSegmentInMeters(besideMiddle, start, end) - 12) < 0.01);
});

test('analysis handles empty and single-point routes', () => {
	assert.deepEqual(analyzeRoute([], [accident()]), {
		segments: [],
		nearbyAccidents: 0,
		affectedLocations: 0,
	});
	assert.equal(analyzeRoute([{ lat: 49, lng: 8.4 }], [accident()]).segments.length, 0);
});

test('distance and duration are formatted for German UI', () => {
	assert.equal(formatDistance(999.4), '999 m');
	assert.equal(formatDistance(1_250), '1,3 km');
	assert.equal(formatDuration(59 * 60), '59 Min.');
	assert.equal(formatDuration(75 * 60), '1 Std. 15 Min.');
});

test('the accident period spans the first to the last recorded year', () => {
	assert.equal(accidentPeriod([]), null);
	const years = [2023, 2021, 2024].map((year, index) => {
		const feature = accident(`period-${index}`, 1);
		feature.properties.year = year;
		return feature;
	});
	assert.deepEqual(accidentPeriod(years), { firstYear: 2021, lastYear: 2024 });
	assert.equal(formatYearRange(2021, 2024), '2021–2024');
	assert.equal(formatYearRange(2024, 2024), '2024');
});
