import type { FeatureCollection, Polygon } from 'geojson';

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

export type PolygonCollection = FeatureCollection<Polygon>;
