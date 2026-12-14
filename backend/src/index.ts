import { createApp } from './app';
import { frontendDistPath, getDatabasePath, getServerConfig } from './config';
import { openDatabase, seedDatabase } from './database';
import { loadKarlsruheBoundary } from './resources';

const serverConfig = getServerConfig();
const boundary = loadKarlsruheBoundary();
const database = openDatabase(getDatabasePath());
try {
	seedDatabase(database);
} catch (error) {
	database.close();
	throw error;
}
const app = createApp({
	database,
	boundary,
	corsOrigins: serverConfig.corsOrigins,
	staticDir: frontendDistPath,
});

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
