import type { AccidentCollection, OsrmRoute, RoutePoint } from '../../shared/types';
import { parseAccidentCollection } from '../../shared/accidents';
import { environment } from '../config/env';
import { boundaryContainsPoint } from '../../shared/geometry';
import { loadKarlsruheBoundary } from './boundary';
import { formatNominatimLabel } from './address';

interface NominatimResult {
	lat: string;
	lon: string;
	display_name: string;
	address?: Record<string, unknown>;
}

export async function loadAccidents(signal?: AbortSignal): Promise<AccidentCollection> {
	const response = await fetch(`${environment.apiBaseUrl}/api/accidents`, { signal });
	if (!response.ok) {
		throw new Error('Unfalldaten konnten nicht geladen werden.');
	}

	return parseAccidentCollection(await response.json());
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

export async function requestBicycleRoute(
	start: RoutePoint,
	end: RoutePoint,
	signal?: AbortSignal,
): Promise<OsrmRoute> {
	const coordinates = `${start.lng},${start.lat};${end.lng},${end.lat}`;
	const response = await fetch(
		`${environment.routingBaseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`,
		{ signal },
	);

	if (!response.ok) {
		throw new Error('Der Routing-Dienst ist momentan nicht erreichbar.');
	}

	const data: unknown = await response.json();
	if (!isRecord(data) || data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes.length) {
		throw new Error('Zwischen diesen Punkten konnte keine Fahrradroute gefunden werden.');
	}

	const route: unknown = data.routes[0];
	if (!isOsrmRoute(route)) {
		throw new Error('Der Routing-Dienst hat ungültige Routendaten geliefert.');
	}
	return route;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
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

function isOsrmRoute(value: unknown): value is OsrmRoute {
	return (
		isRecord(value) &&
		typeof value.distance === 'number' &&
		Number.isFinite(value.distance) &&
		value.distance >= 0 &&
		typeof value.duration === 'number' &&
		Number.isFinite(value.duration) &&
		value.duration >= 0 &&
		isRecord(value.geometry) &&
		value.geometry.type === 'LineString' &&
		Array.isArray(value.geometry.coordinates) &&
		value.geometry.coordinates.length >= 2 &&
		value.geometry.coordinates.every(
			(point: unknown) =>
				Array.isArray(point) &&
				point.length === 2 &&
				point.every(
					(coordinate: unknown) => typeof coordinate === 'number' && Number.isFinite(coordinate),
				) &&
				Math.abs(point[0]) <= 180 &&
				Math.abs(point[1]) <= 90,
		)
	);
}
