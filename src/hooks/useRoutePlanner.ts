import type {LatLng} from 'leaflet';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {DEFAULT_END, DEFAULT_START} from '../config/route';
import {analyzeRoute} from '../lib/geo';
import {geocodeAddress, loadAccidents, requestBicycleRoute} from '../lib/routing';
import type {AccidentFeature, OsrmRoute, PickMode, RoutePoint} from '../types';

function getErrorMessage(error: unknown, fallback: string): string {
	return error instanceof Error ? error.message : fallback;
}

export function useRoutePlanner() {
	const [start, setStart] = useState(DEFAULT_START);
	const [end, setEnd] = useState(DEFAULT_END);
	const [startLabel, setStartLabel] = useState(DEFAULT_START.label);
	const [endLabel, setEndLabel] = useState(DEFAULT_END.label);
	const [route, setRoute] = useState<OsrmRoute | null>(null);
	const [accidents, setAccidents] = useState<AccidentFeature[]>([]);
	const [showAccidents, setShowAccidents] = useState(true);
	const [pickMode, setPickMode] = useState<PickMode | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		loadAccidents()
			.then((collection) => setAccidents(collection.features))
			.catch((loadError: unknown) =>
				setError(getErrorMessage(loadError, 'Unfalldaten konnten nicht geladen werden.')),
			);

		requestBicycleRoute(DEFAULT_START, DEFAULT_END)
			.then(setRoute)
			.catch((routeError: unknown) =>
				setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.')),
			);
	}, []);

	const routeCoordinates = useMemo(
		() => route?.geometry.coordinates.map(([lng, lat]) => ({lat, lng})) ?? [],
		[route],
	);
	const analysis = useMemo(
		() => analyzeRoute(routeCoordinates, accidents),
		[accidents, routeCoordinates],
	);

	const calculateRoute = useCallback(
		async (providedStart?: RoutePoint, providedEnd?: RoutePoint) => {
			setLoading(true);
			setError('');

			try {
				const [resolvedStart, resolvedEnd] =
					providedStart && providedEnd
						? [providedStart, providedEnd]
						: await Promise.all([
							startLabel === start.label ? start : geocodeAddress(startLabel),
							endLabel === end.label ? end : geocodeAddress(endLabel),
						]);

				setStart(resolvedStart);
				setEnd(resolvedEnd);
				setStartLabel(resolvedStart.label);
				setEndLabel(resolvedEnd.label);
				setRoute(await requestBicycleRoute(resolvedStart, resolvedEnd));
			} catch (routeError: unknown) {
				setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.'));
			} finally {
				setLoading(false);
			}
		},
		[end, endLabel, start, startLabel],
	);

	const handleMapClick = useCallback(
		(position: LatLng) => {
			const point: RoutePoint = {
				lat: Number(position.lat.toFixed(6)),
				lng: Number(position.lng.toFixed(6)),
				label: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
			};

			if (pickMode === 'start') {
				setStart(point);
				setStartLabel(point.label);
				setPickMode('end');
				return;
			}

			if (pickMode === 'end') {
				setEnd(point);
				setEndLabel(point.label);
				setPickMode(null);
				void calculateRoute(start, point);
			}
		},
		[calculateRoute, pickMode, start],
	);

	const swapRoute = useCallback(() => {
		setStart(end);
		setEnd(start);
		setStartLabel(end.label);
		setEndLabel(start.label);
		void calculateRoute(end, start);
	}, [calculateRoute, end, start]);

	return {
		start,
		end,
		startLabel,
		endLabel,
		route,
		routeCoordinates,
		analysis,
		accidents,
		showAccidents,
		pickMode,
		loading,
		error,
		setStartLabel,
		setEndLabel,
		setShowAccidents,
		setPickMode,
		calculateRoute,
		handleMapClick,
		swapRoute,
	};
}
