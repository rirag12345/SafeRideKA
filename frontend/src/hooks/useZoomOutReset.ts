import { useMap, useMapEvents } from 'react-leaflet';

export function useZoomOutReset(minimumZoom: number) {
	const map = useMap();

	useMapEvents({
		zoomend() {
			if (map.getZoom() < minimumZoom) {
				map.setZoom(minimumZoom, { animate: false });
			}
		},
	});

	return map;
}
