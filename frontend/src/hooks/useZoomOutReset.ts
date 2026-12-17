import { useMap, useMapEvents } from 'react-leaflet';
import type { LatLngBounds } from 'leaflet';

export function useZoomOutReset(minimumZoom: number, maximumZoom: number, bounds: LatLngBounds) {
	const map = useMap();

	useMapEvents({
		zoomend() {
			if (map.getZoom() < minimumZoom) {
				map.setZoom(minimumZoom, { animate: false });
			}
			if (map.getZoom() > maximumZoom) {
				map.setZoom(maximumZoom, { animate: false });
			}
		},
		moveend() {
			map.panInsideBounds(bounds, { animate: false });
		},
	});

	return map;
}
