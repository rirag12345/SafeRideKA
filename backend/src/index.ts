import { createApp } from './app';
import { frontendDistPath, getDatabasePath, getServerConfig } from './config';
import { openDatabase } from './database';
import { loadKarlsruheBoundary } from './resources';

const serverConfig = getServerConfig();
const boundary = loadKarlsruheBoundary();
const database = openDatabase(getDatabasePath());
const app = createApp({
	database,
	boundary,
	corsOrigins: serverConfig.corsOrigins,
	staticDir: frontendDistPath,
});

const server = app.listen(serverConfig.port, serverConfig.host, () => {
	const baseUrl = `http://${serverConfig.host}:${serverConfig.port}`;
	console.log(`SafeRideKA Frontend: ${baseUrl}`);
	console.log(`SafeRideKA API: ${baseUrl}/api`);
});

function shutdown(): void {
	server.close(() => {
		database.close();
		process.exit(0);
	});
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
