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
