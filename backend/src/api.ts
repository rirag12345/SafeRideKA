import type Database from 'better-sqlite3';
import { Router } from 'express';
import { API_ROUTES, type ApiError } from '../../shared/src/api';
import type { PolygonCollection } from '../../shared/src/types';
import { readAccidents } from './database';

export function createApiRouter(database: Database.Database, boundary: PolygonCollection): Router {
	const router = Router();

	router.get(API_ROUTES.health, (_request, response) => {
		response.json({ status: 'ok', database: 'sqlite' });
	});
	router.get(API_ROUTES.accidents, (_request, response) => {
		response.json(readAccidents(database));
	});
	router.get(API_ROUTES.boundary, (_request, response) => {
		response.json(boundary);
	});

	return router;
}

export function apiError(message: string): ApiError {
	return { message };
}
