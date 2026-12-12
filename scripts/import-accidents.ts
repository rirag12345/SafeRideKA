import Database from 'better-sqlite3';
import {createReadStream, mkdirSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {serverConfig} from '../server/config';
import {boundaryContainsPoint, type PolygonCollection} from '../src/lib/geometry';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = process.argv[2] ? resolve(process.argv[2]) : join(projectRoot, 'data');
const databasePath = serverConfig.databasePath;
const boundary = JSON.parse(
	readFileSync(join(projectRoot, 'public/data/karlsruhe.geojson'), 'utf8'),
) as PolygonCollection;

interface AccidentRow {
	id: string;
	properties: string;
	geometry: string;
}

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
	if (!Number.isFinite(parsed)) {
		throw new Error(`${file}:${lineNumber}: Ungültiger Wert in "${column}": "${value}"`);
	}
	return parsed;
}

function sourceFiles(): string[] {
	return readdirSync(sourceRoot, {withFileTypes: true})
		.filter((entry) => entry.isDirectory() && /^\d{4}$/.test(entry.name))
		.sort((left, right) => left.name.localeCompare(right.name))
		.flatMap((yearDirectory) =>
			readdirSync(join(sourceRoot, yearDirectory.name), {withFileTypes: true})
				.filter(
					(entry) =>
						entry.isFile() && ['.csv', '.txt'].includes(extname(entry.name).toLowerCase()),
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

async function readAccidents(file: string): Promise<AccidentRow[]> {
	const records: AccidentRow[] = [];
	const input = createReadStream(file, {encoding: 'utf8'});
	const lines = createInterface({input, crlfDelay: Infinity});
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
			id: `${year}-${sourceId}`,
			properties: JSON.stringify({
				id: `${year}-${sourceId}`,
				count: 1,
				year,
				month: Number(record.UMONAT),
				category: categoryNames[record.UKATEGORIE] ?? `Kategorie ${record.UKATEGORIE}`,
				street: 'Straßenname nicht enthalten',
			}),
			geometry: JSON.stringify({type: 'Point', coordinates: [longitude, latitude]}),
		});
	}

	return records;
}

async function importAccidents(): Promise<void> {
	const files = sourceFiles();
	if (!files.length) {
		throw new Error(`Keine CSV- oder TXT-Dateien unter ${sourceRoot}/YYYY gefunden.`);
	}

	const accidents: AccidentRow[] = [];
	for (const file of files) {
		const imported = await readAccidents(file);
		accidents.push(...imported);
		console.log(`${file}: ${imported.length} Karlsruher Fahrradunfälle`);
	}

	if (!accidents.length) {
		throw new Error('Keine Karlsruher Fahrradunfälle in den Quelldateien gefunden.');
	}

	mkdirSync(dirname(databasePath), {recursive: true});
	const database = new Database(databasePath);
	database.pragma('foreign_keys = ON');
	database.exec(`
		CREATE TABLE IF NOT EXISTS accidents
		(
			id              TEXT PRIMARY KEY,
			properties_json TEXT NOT NULL CHECK (json_valid(properties_json)),
			geometry_json   TEXT NOT NULL CHECK (
				json_valid(geometry_json)
					AND json_extract(geometry_json, '$.type') = 'Point'
					AND json_array_length(geometry_json, '$.coordinates') = 2
				),
			created_at      TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		);
	`);

	const insert = database.prepare(`
		INSERT INTO accidents (id, properties_json, geometry_json)
		VALUES (@id, @properties, @geometry)
	`);
	const replace = database.transaction((records: AccidentRow[]) => {
		// clear existing DB records before inserting new ones
		database.prepare('DELETE FROM accidents').run();
		for (const record of records) insert.run(record);
	});

	try {
		replace(accidents);
	} finally {
		database.close();
	}

	console.log(`${accidents.length} Datensätze nach ${databasePath} importiert.`);
}

importAccidents().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
