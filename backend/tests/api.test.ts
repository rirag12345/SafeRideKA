import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { API_ROUTES } from '../../shared/src/api';
import { accident, polygon, square } from '../../shared/tests/fixtures';
import { createApp } from '../src/app';
import { openDatabase, replaceAccidents } from '../src/database';

test('API serves GeoJSON and keeps unknown API paths out of the SPA fallback', async () => {
	const directory = mkdtempSync(join(tmpdir(), 'saferide-app-'));
	writeFileSync(join(directory, 'index.html'), '<main>SafeRideKA</main>');
	const database = openDatabase(':memory:');
	replaceAccidents(database, [accident()]);
	const boundary = polygon(square(0, 1));
	const server = createApp({
		database,
		boundary,
		corsOrigins: new Set(['https://app.example.de']),
		staticDir: directory,
	}).listen(0, '127.0.0.1');
	try {
		await once(server, 'listening');
		const address = server.address();
		assert.ok(address && typeof address !== 'string');
		const base = `http://127.0.0.1:${address.port}`;
		const response = await fetch(`${base}${API_ROUTES.accidents}`, {
			headers: { Origin: 'https://app.example.de' },
		});
		assert.equal(response.status, 200);
		assert.equal(response.headers.get('access-control-allow-origin'), 'https://app.example.de');
		assert.deepEqual(await response.json(), { type: 'FeatureCollection', features: [accident()] });
		assert.deepEqual(await (await fetch(`${base}${API_ROUTES.boundary}`)).json(), boundary);
		assert.equal((await fetch(`${base}${API_ROUTES.health}`)).status, 200);
		const forbidden = await fetch(`${base}${API_ROUTES.health}`, {
			headers: { Origin: 'https://evil.example' },
		});
		assert.equal(forbidden.status, 403);
		const sameOrigin = await fetch(`${base}/planner`, { headers: { Origin: base } });
		assert.equal(sameOrigin.status, 200);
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
