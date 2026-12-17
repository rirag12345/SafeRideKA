export interface Coordinates {
	lat: number;
	lng: number;
}

export interface RoutePoint extends Coordinates {
	label: string;
}

export type PickMode = 'start' | 'end';

export interface OsrmRoute {
	distance: number;
	duration: number;
	geometry: {
		coordinates: [number, number][];
		type: 'LineString';
	};
}

export interface RouteSegment {
	start: Coordinates;
	end: Coordinates;
	accidentCount: number;
	color: string;
}

export interface RouteAnalysis {
	segments: RouteSegment[];
	nearbyAccidents: number;
	affectedLocations: number;
}

export type RouteMode = 'standard' | 'safest';

export interface RouteComparison {
	/** True if no candidate had fewer recorded accidents than the standard route. */
	isStandardRoute: boolean;
	standardAccidents: number;
	/** Meters of the standard route. */
	standardDistance: number;
	/** Seconds of the standard route. */
	standardDuration: number;
	avoidedAccidents: number;
	/** Additional meters compared to the standard route (may be negative). */
	extraDistance: number;
	/** Additional seconds compared to the standard route (may be negative). */
	extraDuration: number;
}
