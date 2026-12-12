import cors from 'cors';
import express, {type ErrorRequestHandler} from 'express';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {serverConfig} from './config';
import {openDatabase, readAccidents} from './database';

const app = express();
const database = openDatabase();
const distPath = fileURLToPath(new URL('../dist', import.meta.url));

class ForbiddenOriginError extends Error {
}

app.disable('x-powered-by');
app.use(express.json({limit: '100kb'}));
app.use(
	cors({
		methods: ['GET', 'HEAD', 'OPTIONS'],
		origin(origin, callback) {
			if (!origin || serverConfig.corsOrigins.has(origin)) {
				callback(null, true);
				return;
			}

			callback(new ForbiddenOriginError(`Origin ist nicht erlaubt: ${origin}`));
		},
	}),
);

app.get('/api/health', (_request, response) => {
	response.json({status: 'ok', database: 'sqlite'});
});

app.get('/api/accidents', (_request, response) => {
	response.json(readAccidents(database));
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
		response.status(403).json({message: 'Diese Origin ist für die API nicht freigegeben.'});
		return;
	}

	response.status(500).json({message: 'Ein interner Serverfehler ist aufgetreten.'});
};
app.use(handleError);

const server = app.listen(serverConfig.port, serverConfig.host, () => {
	console.log(`SafeRideKA API listening on http://${serverConfig.host}:${serverConfig.port}`);
});

function shutdown(): void {
	server.close(() => {
		database.close();
		process.exit(0);
	});
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
