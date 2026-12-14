import { boundaryContainsPoint } from '../../../shared/src/geometry';
import { isRecord } from '../../../shared/src/validation';
import { loadKarlsruheBoundary } from '../api/boundary';
import { environment } from '../config/env';
import type { RoutePoint } from '../types';

interface NominatimResult {
	lat: string;
	lon: string;
	display_name: string;
	address?: Record<string, unknown>;
}

export async function geocodeAddress(query: string, signal?: AbortSignal): Promise<RoutePoint> {
	if (!query.trim()) {
		throw new Error('Bitte gib einen Start- und Zielort ein.');
	}
	const params = new URLSearchParams({
		format: 'jsonv2',
		limit: '1',
		q: query,
		addressdetails: '1',
		bounded: '1',
		viewbox: '8.28,49.08,8.54,48.95',
		'accept-language': 'de',
	});
	const response = await fetch(`${environment.nominatimBaseUrl}/search?${params}`, { signal });

	if (!response.ok) {
		throw new Error('Die Adresssuche ist momentan nicht verfügbar.');
	}

	const results: unknown = await response.json();
	if (!Array.isArray(results) || !results.every(isNominatimResult)) {
		throw new Error('Die Adresssuche hat ungültige Daten geliefert.');
	}
	if (!results.length) {
		throw new Error(`Kein Ort in Karlsruhe gefunden für „${query}“.`);
	}

	const boundary = await loadKarlsruheBoundary();
	const latitude = Number(results[0].lat);
	const longitude = Number(results[0].lon);
	signal?.throwIfAborted();
	if (
		!Number.isFinite(latitude) ||
		!Number.isFinite(longitude) ||
		!boundaryContainsPoint(boundary, latitude, longitude)
	) {
		throw new Error(`Kein Ort innerhalb der Karlsruher Stadtgrenze gefunden für „${query}“.`);
	}

	return {
		lat: latitude,
		lng: longitude,
		label: formatNominatimLabel(results[0]),
	};
}

export function formatNominatimLabel(
	result: Pick<NominatimResult, 'display_name' | 'address'>,
): string {
	const street = firstString(result.address, 'road', 'pedestrian', 'footway', 'cycleway');
	const houseNumber = firstString(result.address, 'house_number');

	if (street) return houseNumber ? `${street}, ${houseNumber}` : street;

	const [first = '', second = ''] = result.display_name.split(',').map((part) => part.trim());
	if (/^\d+[a-z]?(?:-\d+[a-z]?)?$/i.test(first) && second) {
		return `${second}, ${first}`;
	}
	return [first, second].filter(Boolean).join(', ');
}

function firstString(
	record: Record<string, unknown> | undefined,
	...keys: string[]
): string | undefined {
	for (const key of keys) {
		const value = record?.[key];
		if (typeof value === 'string' && value.trim()) return value.trim();
	}
	return undefined;
}

function isNominatimResult(value: unknown): value is NominatimResult {
	return (
		isRecord(value) &&
		typeof value.lat === 'string' &&
		typeof value.lon === 'string' &&
		typeof value.display_name === 'string' &&
		(value.address === undefined || isRecord(value.address))
	);
}
