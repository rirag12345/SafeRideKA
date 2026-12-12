import Database from 'better-sqlite3';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { AccidentCollection, AccidentFeature } from '../shared/types';
import { parseAccidentCollection } from '../shared/accidents';
import { projectRoot } from './config';

const seedPath = resolve(projectRoot, 'public/data/karlsruhe-accidents.geojson');

interface AccidentRecord {
	id: string;
	properties: string;
	geometry: string;
}

export function openDatabase(databasePath: string): Database.Database {
	mkdirSync(dirname(databasePath), { recursive: true });
	const database = new Database(databasePath);
	try {
		database.pragma('journal_mode = WAL');
		database.pragma('foreign_keys = ON');

		database.exec(`
    CREATE TABLE IF NOT EXISTS accidents (
      id TEXT PRIMARY KEY,
      properties_json TEXT NOT NULL CHECK (json_valid(properties_json)),
      geometry_json TEXT NOT NULL CHECK (
        json_valid(geometry_json)
        AND json_extract(geometry_json, '$.type') = 'Point'
        AND json_array_length(geometry_json, '$.coordinates') = 2
      ),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS accidents_year_idx
      ON accidents (json_extract(properties_json, '$.year'));
  `);

		return database;
	} catch (error) {
		database.close();
		throw error;
	}
}

export function seedDatabase(database: Database.Database): void {
	const count = database.prepare('SELECT COUNT(*) AS count FROM accidents').get() as {
		count: number;
	};

	if (count.count > 0) return;

	const collection = parseAccidentCollection(JSON.parse(readFileSync(seedPath, 'utf8')));
	replaceAccidents(database, collection.features);
}

export function replaceAccidents(database: Database.Database, features: AccidentFeature[]): void {
	parseAccidentCollection({ type: 'FeatureCollection', features });
	const insert = database.prepare(`
    INSERT INTO accidents (id, properties_json, geometry_json)
    VALUES (@id, @properties, @geometry)
  `);
	const insertAll = database.transaction((features: AccidentFeature[]) => {
		database.prepare('DELETE FROM accidents').run();
		for (const feature of features) {
			insert.run({
				id: feature.properties.id,
				properties: JSON.stringify(feature.properties),
				geometry: JSON.stringify(feature.geometry),
			});
		}
	});

	insertAll(features);
}

export function readAccidents(database: Database.Database): AccidentCollection {
	const records = database
		.prepare<[], AccidentRecord>(
			`
      SELECT
        id,
        properties_json AS properties,
        geometry_json AS geometry
      FROM accidents
      ORDER BY id
    `,
		)
		.all();

	return parseAccidentCollection({
		type: 'FeatureCollection',
		features: records.map((record) => ({
			type: 'Feature',
			properties: JSON.parse(record.properties),
			geometry: JSON.parse(record.geometry),
		})),
	});
}
