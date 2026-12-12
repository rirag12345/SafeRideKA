import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createApp } from '../server/app';
import { openDatabase, readAccidents, replaceAccidents, seedDatabase } from '../server/database';
import { parseAccidentCollection } from '../shared/accidents';
import {
	boundaryContainsPoint,
	parsePolygonCollection,
	type PolygonCollection,
} from '../shared/geometry';
import type { AccidentFeature } from '../shared/types';
import { analyzeRoute, colorForAccidents } from '../src/lib/geo';
import { loadKarlsruheBoundary } from '../src/lib/boundary';

function accident(id = 'test-1', count = 3): AccidentFeature {
	return {
		type: 'Feature',
		properties: { id, count, year: 2025, category: 'Radverkehr', street: 'Teststraße' },
		geometry: { type: 'Point', coordinates: [8.4, 49] },
	};
}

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

test('database replacement is validated and transactional; seeding preserves existing data', () => {
	const database = openDatabase(':memory:');
	try {
		replaceAccidents(database, [accident()]);
		seedDatabase(database);
		assert.deepEqual(readAccidents(database).features, [accident()]);
		assert.throws(() => replaceAccidents(database, [accident('bad', 0)]));
		assert.deepEqual(readAccidents(database).features, [accident()]);

		database.exec(`
      CREATE TRIGGER reject_test BEFORE INSERT ON accidents
      WHEN NEW.id = 'reject'
      BEGIN SELECT RAISE(ABORT, 'test failure'); END;
    `);
		assert.throws(() => replaceAccidents(database, [accident('new'), accident('reject')]));
		assert.deepEqual(readAccidents(database).features, [accident()]);
		replaceAccidents(database, [accident('replacement')]);
		assert.deepEqual(readAccidents(database).features, [accident('replacement')]);
		assert.ok(
			database.prepare("SELECT name FROM sqlite_master WHERE name = 'accidents_year_idx'").get(),
		);
	} finally {
		database.close();
	}
});

test('API serves GeoJSON and keeps unknown API paths out of the SPA fallback', async () => {
	const directory = mkdtempSync(join(tmpdir(), 'saferide-app-'));
	writeFileSync(join(directory, 'index.html'), '<main>SafeRideKA</main>');
	const database = openDatabase(':memory:');
	replaceAccidents(database, [accident()]);
	const server = createApp(database, new Set(['https://app.example.de']), directory).listen(
		0,
		'127.0.0.1',
	);
	try {
		await once(server, 'listening');
		const address = server.address();
		assert.ok(address && typeof address !== 'string');
		const base = `http://127.0.0.1:${address.port}`;
		const response = await fetch(`${base}/api/accidents`, {
			headers: { Origin: 'https://app.example.de' },
		});
		assert.equal(response.status, 200);
		assert.equal(response.headers.get('access-control-allow-origin'), 'https://app.example.de');
		assert.deepEqual(await response.json(), { type: 'FeatureCollection', features: [accident()] });
		assert.equal((await fetch(`${base}/api/health`)).status, 200);
		const missing = await fetch(`${base}/api/missing`);
		assert.equal(missing.status, 404);
		assert.deepEqual(await missing.json(), { message: 'API-Endpunkt nicht gefunden.' });
		assert.match(await (await fetch(`${base}/planner`)).text(), /SafeRideKA/);
	} finally {
		await new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve())),
		);
		database.close();
		rmSync(directory, { recursive: true });
	}
});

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

test('shared geometry honors polygon holes', () => {
	const boundary: PolygonCollection = {
		type: 'FeatureCollection',
		features: [
			{
				type: 'Feature',
				properties: {},
				geometry: {
					type: 'Polygon',
					coordinates: [
						[
							[0, 0],
							[10, 0],
							[10, 10],
							[0, 10],
							[0, 0],
						],
						[
							[4, 4],
							[6, 4],
							[6, 6],
							[4, 6],
							[4, 4],
						],
					],
				},
			},
		],
	};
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

test('failed boundary loads can be retried; successful concurrent loads are shared', async (context) => {
	let requests = 0;
	const boundary: PolygonCollection = {
		type: 'FeatureCollection',
		features: [
			{
				type: 'Feature',
				properties: {},
				geometry: {
					type: 'Polygon',
					coordinates: [
						[
							[0, 0],
							[1, 0],
							[1, 1],
							[0, 0],
						],
					],
				},
			},
		],
	};
	context.mock.method(globalThis, 'fetch', async () => {
		requests += 1;
		return requests === 1 ? new Response('', { status: 503 }) : Response.json(boundary);
	});
	await assert.rejects(loadKarlsruheBoundary(), /nicht geladen/);
	const pending = loadKarlsruheBoundary();
	assert.equal(loadKarlsruheBoundary(), pending);
	assert.deepEqual(await pending, boundary);
	assert.deepEqual(await loadKarlsruheBoundary(), boundary);
	assert.equal(requests, 2);
});

test('import requires only database configuration and rejects bad replacements without data loss', async () => {
	const directory = mkdtempSync(join(tmpdir(), 'saferide-import-'));
	const databasePath = join(directory, 'accidents.sqlite');
	const yearDirectory = join(directory, '2025');
	mkdirSync(yearDirectory);
	const source = join(yearDirectory, 'accidents.csv');
	const header =
		'ULAND;UREGBEZ;UKREIS;UGEMEINDE;IstRad;UJAHR;XGCSWGS84;YGCSWGS84;UIDENTSTLAE;UMONAT;UKATEGORIE\n';
	const validRow = '08;2;12;000;1;2025;8,4;49,0;test;1;3\n';
	writeFileSync(source, header + validRow);
	const env = { ...process.env };
	for (const name of ['HOST', 'PORT', 'CORS_ORIGINS', 'API_PROXY_TARGET']) delete env[name];
	const runImport = () =>
		promisify(execFile)(
			process.execPath,
			['--import', 'tsx', resolve('scripts/import-accidents.ts'), directory],
			{
				env: {
					...env,
					DOTENV_CONFIG_PATH: join(directory, 'missing.env'),
					SQLITE_PATH: databasePath,
				},
			},
		);
	try {
		await runImport();
		let database = openDatabase(databasePath);
		try {
			assert.equal(readAccidents(database).features[0].properties.id, '2025-test');
		} finally {
			database.close();
		}
		writeFileSync(source, header + validRow.replace(';1;3\n', ';13;3\n'));
		await assert.rejects(runImport(), /Ungültige/);
		database = openDatabase(databasePath);
		try {
			assert.equal(readAccidents(database).features[0].properties.month, 1);
			assert.ok(
				database.prepare("SELECT name FROM sqlite_master WHERE name = 'accidents_year_idx'").get(),
			);
		} finally {
			database.close();
		}
	} finally {
		rmSync(directory, { recursive: true });
	}
});
