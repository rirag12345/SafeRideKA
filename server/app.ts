import type Database from 'better-sqlite3';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { readAccidents } from './database';

class ForbiddenOriginError extends Error {}

export function createApp(
	database: Database.Database,
	corsOrigins: ReadonlySet<string>,
	distPath: string,
) {
	const app = express();
	app.disable('x-powered-by');
	app.use(express.json({ limit: '100kb' }));
	app.use(
		cors({
			methods: ['GET', 'HEAD', 'OPTIONS'],
			origin(origin, callback) {
				if (!origin || corsOrigins.has(origin)) {
					callback(null, true);
					return;
				}
				callback(new ForbiddenOriginError(`Origin ist nicht erlaubt: ${origin}`));
			},
		}),
	);

	app.get('/api/health', (_request, response) => {
		response.json({ status: 'ok', database: 'sqlite' });
	});
	app.get('/api/accidents', (_request, response) => {
		response.json(readAccidents(database));
	});
	app.use('/api', (_request, response) => {
		response.status(404).json({ message: 'API-Endpunkt nicht gefunden.' });
	});

	if (existsSync(distPath)) {
		app.use(express.static(distPath));
		app.get('*path', (_request, response) => {
			response.sendFile(resolve(distPath, 'index.html'));
		});
	}

	const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
		console.error(error);
		if (error instanceof ForbiddenOriginError) {
			response.status(403).json({ message: 'Diese Origin ist für die API nicht freigegeben.' });
			return;
		}
		response.status(500).json({ message: 'Ein interner Serverfehler ist aufgetreten.' });
	};
	app.use(handleError);
	return app;
}
