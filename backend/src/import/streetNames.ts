import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { resourcesPath } from '../config';

export interface NamedRoad {
	name: string;
	coordinates: [number, number][];
}

interface RoadSegment {
	name: string;
	startX: number;
	startY: number;
	endX: number;
	endY: number;
}

const metersPerDegree = 111_320;
const referenceLatitude = 49;
const longitudeScale = Math.cos((referenceLatitude * Math.PI) / 180);
const cellSize = 50;
const maxDistance = 25;
const ambiguityMargin = 3;

export function loadKarlsruheRoads(): NamedRoad[] {
	const compressed = readFileSync(resolve(resourcesPath, 'karlsruhe-roads.json.gz'));
	const value: unknown = JSON.parse(gunzipSync(compressed).toString('utf8'));

	if (!isRoadDataset(value)) {
		throw new Error('Der lokale Karlsruher OSM-Straßendatensatz ist ungültig.');
	}

	return value.roads.map(([name, , coordinates]) => ({ name, coordinates }));
}

export function createStreetNameLookup(roads: readonly NamedRoad[]) {
	const grid = new Map<string, RoadSegment[]>();

	for (const road of roads) {
		for (let index = 0; index < road.coordinates.length - 1; index += 1) {
			const [startLongitude, startLatitude] = road.coordinates[index];
			const [endLongitude, endLatitude] = road.coordinates[index + 1];
			const segment: RoadSegment = {
				name: road.name,
				startX: toX(startLongitude),
				startY: toY(startLatitude),
				endX: toX(endLongitude),
				endY: toY(endLatitude),
			};
			const minCellX = cell(Math.min(segment.startX, segment.endX) - maxDistance);
			const maxCellX = cell(Math.max(segment.startX, segment.endX) + maxDistance);
			const minCellY = cell(Math.min(segment.startY, segment.endY) - maxDistance);
			const maxCellY = cell(Math.max(segment.startY, segment.endY) + maxDistance);

			for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
				for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
					const key = `${cellX}:${cellY}`;
					const segments = grid.get(key);
					if (segments) segments.push(segment);
					else grid.set(key, [segment]);
				}
			}
		}
	}

	return (longitude: number, latitude: number): string | undefined => {
		const candidates = grid.get(`${cell(toX(longitude))}:${cell(toY(latitude))}`);
		if (!candidates) return undefined;

		const distanceByName = new Map<string, number>();
		const pointX = toX(longitude);
		const pointY = toY(latitude);
		for (const segment of candidates) {
			const distance = distanceToSegment(pointX, pointY, segment);
			if (distance > maxDistance) continue;
			const current = distanceByName.get(segment.name);
			if (current === undefined || distance < current) distanceByName.set(segment.name, distance);
		}

		const nearest = [...distanceByName.entries()].sort((left, right) => left[1] - right[1]);
		if (!nearest.length || (nearest[1] && nearest[1][1] - nearest[0][1] < ambiguityMargin)) {
			return undefined;
		}
		return nearest[0][0];
	};
}

function distanceToSegment(pointX: number, pointY: number, segment: RoadSegment): number {
	const deltaX = segment.endX - segment.startX;
	const deltaY = segment.endY - segment.startY;
	const lengthSquared = deltaX * deltaX + deltaY * deltaY;
	const projection =
		lengthSquared === 0
			? 0
			: Math.max(
					0,
					Math.min(
						1,
						((pointX - segment.startX) * deltaX + (pointY - segment.startY) * deltaY) /
							lengthSquared,
					),
				);
	return Math.hypot(
		pointX - (segment.startX + projection * deltaX),
		pointY - (segment.startY + projection * deltaY),
	);
}

function toX(longitude: number): number {
	return longitude * metersPerDegree * longitudeScale;
}

function toY(latitude: number): number {
	return latitude * metersPerDegree;
}

function cell(coordinate: number): number {
	return Math.floor(coordinate / cellSize);
}

function isRoadDataset(value: unknown): value is { roads: [string, string, [number, number][]][] } {
	if (!value || typeof value !== 'object' || !('roads' in value) || !Array.isArray(value.roads)) {
		return false;
	}

	return value.roads.every(
		(road: unknown) =>
			Array.isArray(road) &&
			typeof road[0] === 'string' &&
			typeof road[1] === 'string' &&
			Array.isArray(road[2]) &&
			road[2].length >= 2 &&
			road[2].every(
				(point: unknown) =>
					Array.isArray(point) &&
					point.length === 2 &&
					point.every(
						(coordinate: unknown) => typeof coordinate === 'number' && Number.isFinite(coordinate),
					),
			),
	);
}
