import express, { type ErrorRequestHandler } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, readAccidents } from './database';

const app = express();
const database = openDatabase();
const port = Number(process.env.PORT ?? 3001);
const distPath = fileURLToPath(new URL('../dist', import.meta.url));

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: 'sqlite' });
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
  response.status(500).json({ message: 'Ein interner Serverfehler ist aufgetreten.' });
};
app.use(handleError);

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`SafeRideKA API listening on http://127.0.0.1:${port}`);
});

function shutdown(): void {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
