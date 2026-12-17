import { join, resolve } from 'node:path';
import type { AccidentFeature } from '../../../shared/src/types';
import { getDatabasePath, projectRoot } from '../config';
import { openDatabase, replaceAccidents } from '../database';
import { loadKarlsruheBoundary } from '../resources';
import { findSourceFiles, readBicycleAccidents } from './accidentSource';
import { createStreetNameLookup, loadKarlsruheRoads } from './streetNames';

async function importAccidents(sourceRoot: string): Promise<void> {
	const databasePath = getDatabasePath();
	const boundary = loadKarlsruheBoundary();
	const streetNameFor = createStreetNameLookup(loadKarlsruheRoads());
	const files = findSourceFiles(sourceRoot);
	if (!files.length) {
		throw new Error(`Keine CSV- oder TXT-Dateien unter ${sourceRoot}/YYYY gefunden.`);
	}

	const accidents: AccidentFeature[] = [];
	for (const file of files) {
		const imported = await readBicycleAccidents(file, boundary, streetNameFor);
		accidents.push(...imported);
		console.log(`${file}: ${imported.length} Karlsruher Fahrradunfälle`);
	}

	if (!accidents.length) {
		throw new Error('Keine Karlsruher Fahrradunfälle in den Quelldateien gefunden.');
	}

	const database = openDatabase(databasePath);
	try {
		replaceAccidents(database, accidents);
	} finally {
		database.close();
	}

	console.log(`${accidents.length} Datensätze nach ${databasePath} importiert.`);
}

const sourceRoot = process.argv[2] ? resolve(process.argv[2]) : join(projectRoot, 'data');

importAccidents(sourceRoot).catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
