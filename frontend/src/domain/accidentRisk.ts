import type { AccidentFeature } from '../../../shared/src/types';

/**
 * Maximum distance between an accident and the route line for the accident to count as being on
 * the travelled street. The route follows the OSM street centerline; an urban street including
 * cycle lanes and sidewalks is roughly 15–25 m wide (half-width ≈ 8–12 m), and Unfallatlas
 * positions plus OSM geometry add a few meters of tolerance. 15 m covers the street itself while
 * excluding parallel streets (typically 40+ m apart) and side streets beyond the intersection.
 */
export const ACCIDENT_RADIUS_METERS = 15;

export const RISK_LEVELS = [
	{ minAccidents: 6, color: '#d1493f', label: '6+' },
	{ minAccidents: 3, color: '#ec9f38', label: '3–5' },
	{ minAccidents: 1, color: '#f2cf4a', label: '1–2' },
	{ minAccidents: 0, color: '#16876d', label: '0' },
] as const;

export function colorForAccidents(count: number): string {
	const level = RISK_LEVELS.find(({ minAccidents }) => count >= minAccidents);
	return (level ?? RISK_LEVELS[RISK_LEVELS.length - 1]).color;
}

export interface AccidentPeriod {
	firstYear: number;
	lastYear: number;
}

/** The years covered by the recorded accidents; `null` if there are none. */
export function accidentPeriod(accidents: AccidentFeature[]): AccidentPeriod | null {
	if (accidents.length === 0) return null;
	let firstYear = Infinity;
	let lastYear = -Infinity;
	for (const { properties } of accidents) {
		firstYear = Math.min(firstYear, properties.year);
		lastYear = Math.max(lastYear, properties.year);
	}
	return { firstYear, lastYear };
}
