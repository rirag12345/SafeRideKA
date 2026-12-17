import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parsePolygonCollection } from '../../shared/src/geometry';
import type { PolygonCollection } from '../../shared/src/types';
import { resourcesPath } from './config';

function readJson(fileName: string): unknown {
	return JSON.parse(readFileSync(resolve(resourcesPath, fileName), 'utf8'));
}

export function loadKarlsruheBoundary(): PolygonCollection {
	return parsePolygonCollection(readJson('karlsruhe.geojson'));
}
