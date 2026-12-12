export interface Coordinates {
	lat: number;
	lng: number;
}

export interface RoutePoint extends Coordinates {
	label: string;
}

export type PickMode = 'start' | 'end';

export interface AccidentProperties {
	id: string;
	count: number;
	year: number;
	month?: number;
	category: string;
	street: string;
}

export interface AccidentFeature {
	type: 'Feature';
	properties: AccidentProperties;
	geometry: {
		type: 'Point';
		coordinates: [number, number];
	};
}

export interface AccidentCollection {
	type: 'FeatureCollection';
	features: AccidentFeature[];
}

export interface OsrmRoute {
	distance: number;
	duration: number;
	geometry: {
		coordinates: [number, number][];
		type: 'LineString';
	};
}

export interface OsrmRouteResponse {
	code: string;
	routes?: OsrmRoute[];
	message?: string;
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
