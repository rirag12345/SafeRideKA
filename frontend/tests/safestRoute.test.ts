import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceInMeters } from '../src/domain/geo';
import {
	chooseSafestRoute,
	compareRoutes,
	MAX_DETOUR_FACTOR,
	type RatedRoute,
	viaPointsBesideLine,
} from '../src/services/safestRoute';

let nextLng = 8.3;
function ratedRoute(accidents: number, distance = 1_000, duration = 240): RatedRoute {
	nextLng += 0.001;
	const coordinates: [number, number][] = [
		[nextLng, 49],
		[nextLng, 49.01],
	];
	return {
		accidents,
		route: { distance, duration, geometry: { type: 'LineString', coordinates } },
	};
}

test('the route with the fewest accidents wins, ties go to the shorter, then the faster one', () => {
	const standard = ratedRoute(5);
	const fewest = ratedRoute(2, 1_200, 310);
	const candidates = [ratedRoute(3, 900), ratedRoute(2, 1_300), ratedRoute(2, 1_200, 320), fewest];
	assert.equal(chooseSafestRoute(standard, candidates), fewest);
});

test('the standard route is kept unless a candidate has strictly fewer accidents', () => {
	const standard = ratedRoute(3, 1_000, 240);
	assert.equal(chooseSafestRoute(standard, []), standard);
	assert.equal(
		chooseSafestRoute(standard, [ratedRoute(3, 800, 200), ratedRoute(4, 700)]),
		standard,
	);
	assert.deepEqual(compareRoutes(standard, standard), {
		isStandardRoute: true,
		standardAccidents: 3,
		standardDistance: 1_000,
		standardDuration: 240,
		avoidedAccidents: 0,
		extraDistance: 0,
		extraDuration: 0,
	});
});

test('detours longer than 1.5 times the standard route are ignored', () => {
	const standard = ratedRoute(3, 1_000);
	const tooLong = ratedRoute(0, 1_000 * MAX_DETOUR_FACTOR + 1);
	const acceptable = ratedRoute(1, 1_000 * MAX_DETOUR_FACTOR);
	assert.equal(chooseSafestRoute(standard, [tooLong]), standard);
	assert.equal(chooseSafestRoute(standard, [tooLong, acceptable]), acceptable);
});

test('routes riding a street back and forth (dead end) are ignored', () => {
	const standard = ratedRoute(3);
	const deadEnd = ratedRoute(0);
	deadEnd.route.geometry.coordinates = [
		[8.4, 49],
		[8.401, 49],
		[8.401, 49.001],
		[8.401, 49],
		[8.402, 49],
	];
	assert.equal(chooseSafestRoute(standard, [deadEnd]), standard);
});

test('comparison reports avoided accidents and extra distance and duration', () => {
	assert.deepEqual(compareRoutes(ratedRoute(5, 1_000, 240), ratedRoute(1, 1_250, 300)), {
		isStandardRoute: false,
		standardAccidents: 5,
		standardDistance: 1_000,
		standardDuration: 240,
		avoidedAccidents: 4,
		extraDistance: 250,
		extraDuration: 60,
	});
});

test('via points lie beside the middle of the direct line at 15 % and 30 % of its length', () => {
	const start = { lat: 49, lng: 8.39 };
	const end = { lat: 49, lng: 8.41 };
	const middle = { lat: 49, lng: 8.4 };
	const direct = distanceInMeters(start, end);

	const [left15, right15, left30, right30] = viaPointsBesideLine(start, end);

	assert.ok(left15.lat > 49 && left30.lat > 49, 'left of an eastbound line is north');
	assert.ok(right15.lat < 49 && right30.lat < 49);
	for (const [point, share] of [
		[left15, 0.15],
		[right15, 0.15],
		[left30, 0.3],
		[right30, 0.3],
	] as const) {
		assert.ok(Math.abs(point.lng - middle.lng) < 1e-9);
		assert.ok(Math.abs(distanceInMeters(point, middle) - share * direct) < 0.5);
	}
});
