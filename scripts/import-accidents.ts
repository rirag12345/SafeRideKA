import { createReadStream, readdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { getDatabasePath, projectRoot } from '../server/config';
import { openDatabase, replaceAccidents } from '../server/database';
import { boundaryContainsPoint, parsePolygonCollection } from '../shared/geometry';
import type { AccidentFeature } from '../shared/types';

const sourceRoot = process.argv[2] ? resolve(process.argv[2]) : join(projectRoot, 'data');
const databasePath = getDatabasePath();
const boundary = parsePolygonCollection(
	JSON.parse(readFileSync(join(projectRoot, 'public/data/karlsruhe.geojson'), 'utf8')),
);

const categoryNames: Record<string, string> = {
	'1': 'Unfall mit Getöteten',
	'2': 'Unfall mit Schwerverletzten',
	'3': 'Unfall mit Leichtverletzten',
};

function parseDelimitedLine(line: string): string[] {
	const values: string[] = [];
	let value = '';
	let quoted = false;

	for (let index = 0; index < line.length; index += 1) {
		const character = line[index];

		if (character === '"') {
			if (quoted && line[index + 1] === '"') {
				value += '"';
				index += 1;
			} else {
				quoted = !quoted;
			}
		} else if (character === ';' && !quoted) {
			values.push(value);
			value = '';
		} else {
			value += character;
		}
	}

	values.push(value);
	return values;
}

function parseNumber(value: string, column: string, file: string, lineNumber: number): number {
	const parsed = Number(value.replace(',', '.'));
	if (!value.trim() || !Number.isFinite(parsed)) {
		throw new Error(`${file}:${lineNumber}: Ungültiger Wert in "${column}": "${value}"`);
	}
	return parsed;
}

function sourceFiles(): string[] {
	return readdirSync(sourceRoot, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && /^\d{4}$/.test(entry.name))
		.sort((left, right) => left.name.localeCompare(right.name))
		.flatMap((yearDirectory) =>
			readdirSync(join(sourceRoot, yearDirectory.name), { withFileTypes: true })
				.filter(
					(entry) => entry.isFile() && ['.csv', '.txt'].includes(extname(entry.name).toLowerCase()),
				)
				.map((entry) => join(sourceRoot, yearDirectory.name, entry.name)),
		);
}

function isKarlsruhe(record: Record<string, string>): boolean {
	return (
		record.ULAND === '08' &&
		record.UREGBEZ === '2' &&
		record.UKREIS === '12' &&
		record.UGEMEINDE === '000'
	);
}

async function readAccidents(file: string): Promise<AccidentFeature[]> {
	const records: AccidentFeature[] = [];
	const input = createReadStream(file, { encoding: 'utf8' });
	const lines = createInterface({ input, crlfDelay: Infinity });
	let columns: string[] | undefined;
	let lineNumber = 0;

	for await (const line of lines) {
		lineNumber += 1;
		if (lineNumber === 1) {
			columns = parseDelimitedLine(line.replace(/^\uFEFF/, ''));
			continue;
		}
		if (!line.trim() || !columns) continue;

		const values = parseDelimitedLine(line);
		if (values.length !== columns.length) {
			throw new Error(
				`${file}:${lineNumber}: ${values.length} Werte für ${columns.length} Spalten`,
			);
		}

		const record = Object.fromEntries(columns.map((column, index) => [column, values[index]]));
		if (!isKarlsruhe(record) || record.IstRad !== '1') continue;

		const year = parseNumber(record.UJAHR, 'UJAHR', file, lineNumber);
		const longitude = parseNumber(record.XGCSWGS84, 'XGCSWGS84', file, lineNumber);
		const latitude = parseNumber(record.YGCSWGS84, 'YGCSWGS84', file, lineNumber);
		if (!boundaryContainsPoint(boundary, latitude, longitude)) continue;

		const sourceId =
			record.UIDENTSTLAE ??
			record.UIDENTSTLA ??
			record.OID_ ??
			record.OBJECTID_1 ??
			record.OBJECTID ??
			record.FID;

		if (!sourceId) {
			throw new Error(`${file}:${lineNumber}: Keine Quell-ID gefunden`);
		}

		records.push({
			type: 'Feature',
			properties: {
				id: `${year}-${sourceId}`,
				count: 1,
				year,
				month: parseNumber(record.UMONAT, 'UMONAT', file, lineNumber),
				category: categoryNames[record.UKATEGORIE] ?? `Kategorie ${record.UKATEGORIE}`,
				street: 'Straßenname nicht enthalten',
			},
			geometry: { type: 'Point', coordinates: [longitude, latitude] },
		});
	}

	return records;
}

async function importAccidents(): Promise<void> {
	const files = sourceFiles();
	if (!files.length) {
		throw new Error(`Keine CSV- oder TXT-Dateien unter ${sourceRoot}/YYYY gefunden.`);
	}

	const accidents: AccidentFeature[] = [];
	for (const file of files) {
		const imported = await readAccidents(file);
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

importAccidents().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
