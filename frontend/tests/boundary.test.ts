import assert from 'node:assert/strict';
import { test } from 'node:test';
import { API_ROUTES } from '../../shared/src/api';
import { polygon } from '../../shared/tests/fixtures';
import { loadKarlsruheBoundary } from '../src/api/boundary';

test('failed boundary loads can be retried; successful concurrent loads are shared', async (context) => {
	const requestedUrls: string[] = [];
	const boundary = polygon([
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 0],
	]);
	context.mock.method(globalThis, 'fetch', async (url: string) => {
		requestedUrls.push(url);
		return requestedUrls.length === 1 ? new Response('', { status: 503 }) : Response.json(boundary);
	});
	await assert.rejects(loadKarlsruheBoundary(), /nicht geladen/);
	const pending = loadKarlsruheBoundary();
	assert.equal(loadKarlsruheBoundary(), pending);
	assert.deepEqual(await pending, boundary);
	assert.deepEqual(await loadKarlsruheBoundary(), boundary);
	assert.deepEqual(requestedUrls, [API_ROUTES.boundary, API_ROUTES.boundary]);
});
