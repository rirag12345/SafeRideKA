import type Database from 'better-sqlite3';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { API_PREFIX } from '../../shared/src/api';
import type { PolygonCollection } from '../../shared/src/types';
import { apiError, createApiRouter } from './api';

class ForbiddenOriginError extends Error {}

export interface AppOptions {
	database: Database.Database;
	boundary: PolygonCollection;
	corsOrigins: ReadonlySet<string>;
	/** Optional build output of the frontend, served for production deployments. */
	staticDir?: string;
}

export function createApp({ database, boundary, corsOrigins, staticDir }: AppOptions) {
	const app = express();
	app.disable('x-powered-by');
	app.use(express.json({ limit: '100kb' }));
	app.use(
		cors((request, callback) => {
			const origin = request.headers.origin;
			// Browsers also send Origin for same-origin requests (e.g. module scripts when the frontend is served by this server).
			const sameOrigin =
				origin !== undefined && origin === `${request.protocol}://${request.headers.host}`;
			if (!origin || sameOrigin || corsOrigins.has(origin)) {
				callback(null, { methods: ['GET', 'HEAD', 'OPTIONS'], origin: true });
				return;
			}
			callback(new ForbiddenOriginError(`Origin ist nicht erlaubt: ${origin}`));
		}),
	);

	app.use(createApiRouter(database, boundary));
	app.use(API_PREFIX, (_request, response) => {
		response.status(404).json(apiError('API-Endpunkt nicht gefunden.'));
	});

	if (staticDir && existsSync(staticDir)) {
		app.use(express.static(staticDir));
		app.get('*path', (_request, response) => {
			response.sendFile(resolve(staticDir, 'index.html'));
		});
	}

	const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
		console.error(error);
		if (error instanceof ForbiddenOriginError) {
			response.status(403).json(apiError('Diese Origin ist für die API nicht freigegeben.'));
			return;
		}
		response.status(500).json(apiError('Ein interner Serverfehler ist aufgetreten.'));
	};
	app.use(handleError);
	return app;
}
