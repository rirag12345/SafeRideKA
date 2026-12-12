import type { AccidentCollection, OsrmRoute, OsrmRouteResponse, RoutePoint } from '../types';
import {environment} from '../config/env';
import { boundaryContainsPoint, loadKarlsruheBoundary } from '../config/map';

interface NominatimResult {
	lat: string;
	lon: string;
	display_name: string;
}

export async function loadAccidents(): Promise<AccidentCollection> {
	const response = await fetch(`${environment.apiBaseUrl}/api/accidents`);
	if (!response.ok) {
		throw new Error('Unfalldaten konnten nicht geladen werden.');
	}

	return await response.json() as Promise<AccidentCollection>;
}

export async function geocodeAddress(query: string): Promise<RoutePoint> {
	const params = new URLSearchParams({
		format: 'jsonv2',
		limit: '1',
		q: query,
		bounded: '1',
		viewbox: '8.28,49.08,8.54,48.95',
		'accept-language': 'de',
	});
	const response = await fetch(`${environment.nominatimBaseUrl}/search?${params}`);

	if (!response.ok) {
		throw new Error('Die Adresssuche ist momentan nicht verfügbar.');
	}

	const results = (await response.json()) as NominatimResult[];
	if (!results.length) {
		throw new Error(`Kein Ort in Karlsruhe gefunden für „${query}“.`);
	}

	const boundary = await loadKarlsruheBoundary();
	const latitude = Number(results[0].lat);
	const longitude = Number(results[0].lon);
	if (!boundaryContainsPoint(boundary, latitude, longitude)) {
		throw new Error(`Kein Ort innerhalb der Karlsruher Stadtgrenze gefunden für „${query}“.`);
	}

	return {
		lat: latitude,
		lng: longitude,
		label: results[0].display_name.split(',').slice(0, 2).join(', '),
	};
}

export async function requestBicycleRoute(start: RoutePoint, end: RoutePoint): Promise<OsrmRoute> {
	const coordinates = `${start.lng},${start.lat};${end.lng},${end.lat}`;
	const response = await fetch(
		`${environment.routingBaseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`,
	);

	if (!response.ok) {
		throw new Error('Der Routing-Dienst ist momentan nicht erreichbar.');
	}

	const data = (await response.json()) as OsrmRouteResponse;
	if (data.code !== 'Ok' || !data.routes?.length) {
		throw new Error('Zwischen diesen Punkten konnte keine Fahrradroute gefunden werden.');
	}

	return data.routes[0];
}
