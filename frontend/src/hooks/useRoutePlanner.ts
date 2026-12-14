import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_END, DEFAULT_START } from '../config/route';
import { analyzeRoute } from '../domain/routeAnalysis';
import { geocodeAddress } from '../services/geocoding';
import { requestBicycleRoute } from '../services/routing';
import type { Coordinates, OsrmRoute, PickMode, RoutePoint } from '../types';
import { getErrorMessage } from './errors';
import { useReferenceData } from './useReferenceData';

export type RoutePlanner = ReturnType<typeof useRoutePlanner>;

export function useRoutePlanner() {
	const referenceData = useReferenceData();
	const [start, setStart] = useState(DEFAULT_START);
	const [end, setEnd] = useState(DEFAULT_END);
	const [startLabel, setStartLabel] = useState(DEFAULT_START.label);
	const [endLabel, setEndLabel] = useState(DEFAULT_END.label);
	const [route, setRoute] = useState<OsrmRoute | null>(null);
	const [showAccidents, setShowAccidents] = useState(true);
	const [pickMode, setPickMode] = useState<PickMode | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const activeRequest = useRef<AbortController | null>(null);

	const runRoute = useCallback(
		async (resolvePoints: (signal: AbortSignal) => Promise<[RoutePoint, RoutePoint]>) => {
			activeRequest.current?.abort();
			const controller = new AbortController();
			activeRequest.current = controller;
			const { signal } = controller;
			setLoading(true);
			setError('');
			setRoute(null);

			try {
				const [resolvedStart, resolvedEnd] = await resolvePoints(signal);
				signal.throwIfAborted();
				const nextRoute = await requestBicycleRoute(resolvedStart, resolvedEnd, signal);
				signal.throwIfAborted();
				setStart(resolvedStart);
				setEnd(resolvedEnd);
				setStartLabel(resolvedStart.label);
				setEndLabel(resolvedEnd.label);
				setRoute(nextRoute);
			} catch (routeError: unknown) {
				if (!signal.aborted) {
					setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.'));
				}
			} finally {
				if (!signal.aborted) setLoading(false);
			}
		},
		[],
	);

	useEffect(() => {
		const controller = new AbortController();
		activeRequest.current = controller;
		requestBicycleRoute(DEFAULT_START, DEFAULT_END, controller.signal)
			.then((initialRoute) => {
				if (!controller.signal.aborted) setRoute(initialRoute);
			})
			.catch((routeError: unknown) => {
				if (!controller.signal.aborted) {
					setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.'));
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});
		return () => activeRequest.current?.abort();
	}, []);

	const routeCoordinates = useMemo(
		() => route?.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) ?? [],
		[route],
	);
	const { accidents } = referenceData;
	const analysis = useMemo(
		() => (accidents === null ? null : analyzeRoute(routeCoordinates, accidents)),
		[accidents, routeCoordinates],
	);

	const calculateRoute = useCallback(
		(providedStart?: RoutePoint, providedEnd?: RoutePoint) =>
			runRoute((signal) =>
				Promise.all([
					providedStart ?? resolvePoint(startLabel, start, signal),
					providedEnd ?? resolvePoint(endLabel, end, signal),
				]),
			),
		[end, endLabel, start, startLabel, runRoute],
	);

	const handleMapClick = useCallback(
		(position: Coordinates) => {
			const point: RoutePoint = {
				lat: Number(position.lat.toFixed(6)),
				lng: Number(position.lng.toFixed(6)),
				label: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
			};

			if (pickMode === 'start') {
				activeRequest.current?.abort();
				setLoading(false);
				setError('');
				setRoute(null);
				setStart(point);
				setStartLabel(point.label);
				setPickMode('end');
				return;
			}

			if (pickMode === 'end') {
				setEnd(point);
				setEndLabel(point.label);
				setPickMode(null);
				void calculateRoute(undefined, point);
			}
		},
		[calculateRoute, pickMode],
	);

	const swapRoute = useCallback(() => {
		setStart(end);
		setEnd(start);
		setStartLabel(endLabel);
		setEndLabel(startLabel);
		void runRoute((signal) =>
			Promise.all([resolvePoint(endLabel, end, signal), resolvePoint(startLabel, start, signal)]),
		);
	}, [end, endLabel, start, startLabel, runRoute]);

	return {
		start,
		end,
		startLabel,
		endLabel,
		route,
		routeCoordinates,
		analysis,
		accidents: accidents ?? [],
		boundary: referenceData.boundary,
		showAccidents,
		pickMode,
		loading,
		error: [error, referenceData.error].filter(Boolean).join(' '),
		setStartLabel,
		setEndLabel,
		setShowAccidents,
		setPickMode,
		calculateRoute,
		handleMapClick,
		swapRoute,
	};
}

function resolvePoint(
	label: string,
	point: RoutePoint,
	signal: AbortSignal,
): RoutePoint | Promise<RoutePoint> {
	return label === point.label ? point : geocodeAddress(label, signal);
}
