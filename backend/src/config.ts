import 'dotenv/config';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const resourcesPath = resolve(projectRoot, 'backend/resources');
export const frontendDistPath = resolve(projectRoot, 'dist');

function required(name: string): string {
	const value = process.env[name]?.trim();
	if (!value) {
		throw new Error(`Die Umgebungsvariable ${name} fehlt.`);
	}

	return value;
}

export function getDatabasePath(): string {
	return resolve(projectRoot, required('SQLITE_PATH'));
}

export function getServerConfig() {
	const port = Number(required('PORT'));
	if (!Number.isInteger(port) || port < 1 || port > 65535) {
		throw new Error('PORT muss eine gültige Portnummer sein.');
	}

	return {
		host: required('HOST'),
		port,
		corsOrigins: new Set(
			required('CORS_ORIGINS')
				.split(',')
				.map((origin) => origin.trim())
				.filter(Boolean),
		),
	};
}
