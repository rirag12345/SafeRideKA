import { readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { boundaryContainsPoint } from '../../../shared/src/geometry';
import type { AccidentFeature, PolygonCollection } from '../../../shared/src/types';
import { parseGermanNumber, readCsvRows } from './csv';

const categoryNames: Record<string, string> = {
	'1': 'Unfall mit Getöteten',
	'2': 'Unfall mit Schwerverletzten',
	'3': 'Unfall mit Leichtverletzten',
};

export function findSourceFiles(sourceRoot: string): string[] {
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

export async function readBicycleAccidents(
	file: string,
	boundary: PolygonCollection,
	streetNameFor?: (longitude: number, latitude: number) => string | undefined,
): Promise<AccidentFeature[]> {
	const accidents: AccidentFeature[] = [];

	for await (const { lineNumber, record } of readCsvRows(file)) {
		if (!isKarlsruhe(record) || record.IstRad !== '1') continue;

		const number = (column: string): number => {
			const parsed = parseGermanNumber(record[column] ?? '');
			if (parsed === undefined) {
				throw new Error(
					`${file}:${lineNumber}: Ungültiger Wert in "${column}": "${record[column]}"`,
				);
			}
			return parsed;
		};

		const year = number('UJAHR');
		const longitude = number('XGCSWGS84');
		const latitude = number('YGCSWGS84');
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

		accidents.push({
			type: 'Feature',
			properties: {
				id: `${year}-${sourceId}`,
				count: 1,
				year,
				month: number('UMONAT'),
				category: categoryNames[record.UKATEGORIE] ?? `Kategorie ${record.UKATEGORIE}`,
				street: streetNameFor?.(longitude, latitude) ?? 'Straßenname nicht enthalten',
			},
			geometry: { type: 'Point', coordinates: [longitude, latitude] },
		});
	}

	return accidents;
}
