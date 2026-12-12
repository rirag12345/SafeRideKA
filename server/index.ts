import { fileURLToPath } from 'node:url';
import { getDatabasePath, getServerConfig } from './config';
import { openDatabase, seedDatabase } from './database';
import { createApp } from './app';

const serverConfig = getServerConfig();
const database = openDatabase(getDatabasePath());
try {
	seedDatabase(database);
} catch (error) {
	database.close();
	throw error;
}
const app = createApp(
	database,
	serverConfig.corsOrigins,
	fileURLToPath(new URL('../dist', import.meta.url)),
);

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
