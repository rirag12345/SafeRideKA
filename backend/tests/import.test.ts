import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { openDatabase, readAccidents } from '../src/database';
import { parseDelimitedLine, parseGermanNumber } from '../src/import/csv';
import { createStreetNameLookup } from '../src/import/streetNames';

test('CSV helpers handle quotes and German decimal commas', () => {
	assert.deepEqual(parseDelimitedLine('a;"b;c";"d""e"'), ['a', 'b;c', 'd"e']);
	assert.equal(parseGermanNumber('8,4'), 8.4);
	assert.equal(parseGermanNumber(' '), undefined);
	assert.equal(parseGermanNumber('x'), undefined);
});

test('street lookup picks the nearest unambiguous named road', () => {
	const streetNameFor = createStreetNameLookup([
		{
			name: 'Teststraße',
			coordinates: [
				[8.4, 49],
				[8.401, 49],
			],
		},
	]);

	assert.equal(streetNameFor(8.4005, 49.00005), 'Teststraße');
	assert.equal(streetNameFor(8.4005, 49.001), undefined);
});

test('street lookup leaves intersections without a confidently nearest street unnamed', () => {
	const streetNameFor = createStreetNameLookup([
		{
			name: 'Teststraße',
			coordinates: [
				[8.4, 49],
				[8.401, 49],
			],
		},
		{
			name: 'Querstraße',
			coordinates: [
				[8.4005, 48.9995],
				[8.4005, 49.0005],
			],
		},
	]);

	assert.equal(streetNameFor(8.4005, 49), undefined);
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
			['--import', 'tsx', resolve('backend/src/import/import-accidents.ts'), directory],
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
