/** Radius around the route in which accidents are attributed to a segment. */
export const ACCIDENT_RADIUS_METERS = 70;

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
