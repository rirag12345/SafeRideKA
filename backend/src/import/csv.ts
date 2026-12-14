import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

export interface CsvRow {
	lineNumber: number;
	record: Record<string, string>;
}

export function parseDelimitedLine(line: string, delimiter = ';'): string[] {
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
		} else if (character === delimiter && !quoted) {
			values.push(value);
			value = '';
		} else {
			value += character;
		}
	}

	values.push(value);
	return values;
}

/** Parses numbers with German decimal commas. */
export function parseGermanNumber(value: string): number | undefined {
	const parsed = Number(value.replace(',', '.'));
	return value.trim() && Number.isFinite(parsed) ? parsed : undefined;
}

export async function* readCsvRows(file: string): AsyncGenerator<CsvRow> {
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

		yield {
			lineNumber,
			record: Object.fromEntries(columns.map((column, index) => [column, values[index]])),
		};
	}
}
