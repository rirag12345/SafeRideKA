import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestBicycleRoutes } from '../src/services/routing';

test('bicycle routes use the cycling routing profile', async () => {
	const originalFetch = globalThis.fetch;
	let requestedUrl = '';
	globalThis.fetch = async (input) => {
		requestedUrl = String(input);
		return new Response(
			JSON.stringify({
				code: 'Ok',
				routes: [
					{
						distance: 100,
						duration: 30,
						geometry: {
							type: 'LineString',
							coordinates: [
								[8.4, 49],
								[8.401, 49.001],
							],
						},
					},
				],
			}),
		);
	};

	try {
		await requestBicycleRoutes([
			{ lat: 49, lng: 8.4 },
			{ lat: 49.001, lng: 8.401 },
		]);
		assert.match(requestedUrl, /\/route\/v1\/cycling\//);
	} finally {
		globalThis.fetch = originalFetch;
	}
});
