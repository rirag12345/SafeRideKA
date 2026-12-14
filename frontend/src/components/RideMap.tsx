import type { LatLngExpression } from 'leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import {
	CircleMarker,
	GeoJSON,
	MapContainer,
	Marker,
	Polygon,
	Polyline,
	Popup,
	TileLayer,
	Tooltip,
	useMap,
	useMapEvents,
} from 'react-leaflet';
import { boundaryContainsPoint } from '../../../shared/src/geometry';
import type { AccidentFeature, PolygonCollection } from '../../../shared/src/types';
import { DEFAULT_MAP_ZOOM, KARLSRUHE_BOUNDS, KARLSRUHE_CENTER } from '../config/map';
import { colorForAccidents } from '../domain/accidentRisk';
import { formatAccidentCount } from '../domain/format';
import type { Coordinates, PickMode, RoutePoint, RouteSegment } from '../types';
import { useZoomOutReset } from '../hooks/useZoomOutReset';

const markerIcon = (fill: string) =>
	L.divIcon({
		className: 'custom-marker-wrap',
		html: `<span class="custom-marker" style="--marker-color:${fill}"><span></span></span>`,
		iconSize: [34, 42],
		iconAnchor: [17, 40],
	});

interface MapInteractionProps {
	onMapClick: (position: Coordinates) => void;
	pickMode: PickMode | null;
	boundary: PolygonCollection | null;
}

function ZoomOutReset() {
	useZoomOutReset(DEFAULT_MAP_ZOOM);
	return null;
}

function ResizeMap() {
	const map = useMap();

	useEffect(() => {
		const container = map.getContainer();
		const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
		observer.observe(container);

		return () => observer.disconnect();
	}, [map]);

	return null;
}

function MapInteractions({ onMapClick, pickMode, boundary }: MapInteractionProps) {
	useMapEvents({
		click(event) {
			if (
				pickMode &&
				boundary &&
				boundaryContainsPoint(boundary, event.latlng.lat, event.latlng.lng)
			) {
				onMapClick(event.latlng);
			}
		},
	});
	return null;
}

function FitRoute({
	coordinates,
	boundary,
}: {
	coordinates: Coordinates[];
	boundary: PolygonCollection | null;
}) {
	const map = useMap();

	useEffect(() => {
		if (coordinates.length && boundary) {
			const boundedCoordinates = coordinates.filter(({ lat, lng }) =>
				boundaryContainsPoint(boundary, lat, lng),
			);
			if (!boundedCoordinates.length) return;

			map.fitBounds(
				boundedCoordinates.map(({ lat, lng }) => [lat, lng] as const),
				{
					padding: [55, 55],
					maxZoom: 15,
				},
			);
		}
	}, [boundary, coordinates, map]);

	return null;
}

function BoundaryMask({ boundary }: { boundary: PolygonCollection | null }) {
	if (!boundary) return null;

	const boundaryRings = boundary.features.flatMap(({ geometry }) =>
		geometry.coordinates.map((ring) =>
			ring.map(([longitude, latitude]) => [latitude, longitude] as LatLngExpression),
		),
	);
	const worldRing: LatLngExpression[] = [
		[-85, -180],
		[-85, 180],
		[85, 180],
		[85, -180],
	];

	return (
		<>
			<GeoJSON
				data={boundary}
				interactive={false}
				style={{ color: '#16876d', weight: 2, fill: false }}
			/>
			<Polygon
				positions={[worldRing, ...boundaryRings]}
				interactive={false}
				pathOptions={{
					stroke: false,
					fill: true,
					fillColor: '#dfe8df',
					fillOpacity: 0.82,
					fillRule: 'evenodd',
				}}
			/>
		</>
	);
}

interface RideMapProps {
	start: RoutePoint | null;
	end: RoutePoint | null;
	routeCoordinates: Coordinates[];
	routeSegments: RouteSegment[];
	accidents: AccidentFeature[];
	showAccidents: boolean;
	pickMode: PickMode | null;
	onMapClick: (position: Coordinates) => void;
	boundary: PolygonCollection | null;
}

export function RideMap({
	start,
	end,
	routeCoordinates,
	routeSegments,
	accidents,
	showAccidents,
	pickMode,
	onMapClick,
	boundary,
}: RideMapProps) {
	const leafletCoordinates: LatLngExpression[] = routeCoordinates.map(({ lat, lng }) => [lat, lng]);

	return (
		<MapContainer
			center={KARLSRUHE_CENTER}
			zoom={DEFAULT_MAP_ZOOM}
			minZoom={DEFAULT_MAP_ZOOM}
			maxZoom={19}
			maxBounds={KARLSRUHE_BOUNDS}
			maxBoundsViscosity={1}
			worldCopyJump={false}
			zoomControl={false}
			className="ride-map"
		>
			<TileLayer
				attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
				url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
			/>
			<MapInteractions onMapClick={onMapClick} pickMode={pickMode} boundary={boundary} />
			<ZoomOutReset />
			<ResizeMap />
			<FitRoute coordinates={routeCoordinates} boundary={boundary} />

			{routeSegments.map((segment, index) => (
				<Polyline
					key={`${index}-${segment.accidentCount}`}
					positions={[
						[segment.start.lat, segment.start.lng],
						[segment.end.lat, segment.end.lng],
					]}
					pathOptions={{
						color: segment.color,
						opacity: 0.95,
						weight: 7,
						lineCap: 'round',
					}}
				/>
			))}

			{routeCoordinates.length > 0 && (
				<>
					{routeSegments.length === 0 && (
						<Polyline
							positions={leafletCoordinates}
							pathOptions={{ color: '#697773', weight: 7 }}
						/>
					)}
					<Polyline
						positions={leafletCoordinates}
						pathOptions={{ color: '#ffffff', opacity: 0.7, weight: 3, interactive: false }}
					/>
				</>
			)}

			{showAccidents &&
				accidents.map((feature) => {
					const [lng, lat] = feature.geometry.coordinates;
					const { count, year, category, street } = feature.properties;
					return (
						<CircleMarker
							key={feature.properties.id}
							center={[lat, lng]}
							radius={5 + Math.min(count, 6)}
							pathOptions={{
								color: '#ffffff',
								weight: 2,
								fillColor: colorForAccidents(count),
								fillOpacity: 0.85,
							}}
						>
							<Tooltip direction="top" offset={[0, -8]}>
								{formatAccidentCount(count, 'Unfall', 'Unfälle')}
							</Tooltip>
							<Popup>
								<strong>{street}</strong>
								<br />
								{formatAccidentCount(count, 'registrierter Unfall', 'registrierte Unfälle')}
								<br />
								{category} · Datenstand {year}
							</Popup>
						</CircleMarker>
					);
				})}

			{start && (
				<Marker position={start} icon={markerIcon('#16876d')}>
					<Popup>Start: {start.label}</Popup>
				</Marker>
			)}
			{end && (
				<Marker position={end} icon={markerIcon('#e85f49')}>
					<Popup>Ziel: {end.label}</Popup>
				</Marker>
			)}
			<BoundaryMask boundary={boundary} />
		</MapContainer>
	);
}
