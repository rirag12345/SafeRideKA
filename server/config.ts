import 'dotenv/config';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function required(name: string): string {
	const value = process.env[name]?.trim();
	if (!value) {
		throw new Error(`Die Umgebungsvariable ${name} fehlt.`);
	}

	return value;
}

const port = Number(required('PORT'));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
	throw new Error('PORT muss eine gültige Portnummer sein.');
}

export const serverConfig = {
	host: required('HOST'),
	port,
	databasePath: resolve(projectRoot, required('SQLITE_PATH')),
	corsOrigins: new Set(
		required('CORS_ORIGINS')
			.split(',')
			.map((origin) => origin.trim())
			.filter(Boolean),
	),
	apiProxyTarget: required('API_PROXY_TARGET'),
};
