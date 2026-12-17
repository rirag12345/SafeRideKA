import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_END, DEFAULT_START } from '../config/route';
import { accidentPeriod } from '../domain/accidentRisk';
import { analyzeRoute } from '../domain/routeAnalysis';
import { geocodeAddress } from '../services/geocoding';
import { requestBicycleRoutes } from '../services/routing';
import { findSafestRoute } from '../services/safestRoute';
import type {
	Coordinates,
	OsrmRoute,
	PickMode,
	RouteComparison,
	RouteMode,
	RoutePoint,
} from '../types';
import { getErrorMessage } from './errors';
import { useReferenceData } from './useReferenceData';

export type RoutePlanner = ReturnType<typeof useRoutePlanner>;

export function useRoutePlanner() {
	const referenceData = useReferenceData();
	const { accidents } = referenceData;
	const [start, setStart] = useState(DEFAULT_START);
	const [end, setEnd] = useState(DEFAULT_END);
	const [startLabel, setStartLabel] = useState(DEFAULT_START.label);
	const [endLabel, setEndLabel] = useState(DEFAULT_END.label);
	const [route, setRoute] = useState<OsrmRoute | null>(null);
	/** Only set for a "Sicherste Route" search: how the result compares to the standard route. */
	const [comparison, setComparison] = useState<RouteComparison | null>(null);
	const [showAccidents, setShowAccidents] = useState(true);
	const [pickMode, setPickMode] = useState<PickMode | null>(null);
	/** Which kind of route is currently being calculated, if any. */
	const [loading, setLoading] = useState<RouteMode | null>('standard');
	const [error, setError] = useState('');
	const activeRequest = useRef<AbortController | null>(null);

	/** Calculates a new route; a still running calculation is cancelled. */
	const runRoute = useCallback(
		async (
			resolvePoints: (signal: AbortSignal) => Promise<[RoutePoint, RoutePoint]>,
			mode: RouteMode,
		) => {
			activeRequest.current?.abort();
			const controller = new AbortController();
			activeRequest.current = controller;
			const { signal } = controller;
			setLoading(mode);
			setError('');
			setRoute(null);
			setComparison(null);

			try {
				const [resolvedStart, resolvedEnd] = await resolvePoints(signal);
				let newRoute: OsrmRoute;
				let newComparison: RouteComparison | null = null;
				if (mode === 'safest') {
					const safestRoute = await findSafestRoute(
						resolvedStart,
						resolvedEnd,
						accidents ?? [],
						signal,
					);
					newRoute = safestRoute.route;
					newComparison = safestRoute.comparison;
				} else {
					[newRoute] = await requestBicycleRoutes([resolvedStart, resolvedEnd], signal);
				}
				signal.throwIfAborted();

				setStart(resolvedStart);
				setEnd(resolvedEnd);
				setStartLabel(resolvedStart.label);
				setEndLabel(resolvedEnd.label);
				setRoute(newRoute);
				setComparison(newComparison);
			} catch (routeError: unknown) {
				if (!signal.aborted) {
					setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.'));
				}
			} finally {
				if (!signal.aborted) setLoading(null);
			}
		},
		[accidents],
	);

	useEffect(() => {
		const controller = new AbortController();
		activeRequest.current = controller;
		requestBicycleRoutes([DEFAULT_START, DEFAULT_END], controller.signal)
			.then(([initialRoute]) => {
				if (!controller.signal.aborted) setRoute(initialRoute);
			})
			.catch((routeError: unknown) => {
				if (!controller.signal.aborted) {
					setError(getErrorMessage(routeError, 'Die Route konnte nicht berechnet werden.'));
				}
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(null);
			});
		return () => activeRequest.current?.abort();
	}, []);

	const routeCoordinates = useMemo(
		() => route?.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) ?? [],
		[route],
	);
	const analysis = useMemo(
		() => (accidents === null ? null : analyzeRoute(routeCoordinates, accidents)),
		[accidents, routeCoordinates],
	);

	const period = useMemo(
		() => (accidents === null ? null : accidentPeriod(accidents)),
		[accidents],
	);

	const calculateRoute = useCallback(
		(providedStart?: RoutePoint, providedEnd?: RoutePoint) =>
			runRoute(
				(signal) =>
					Promise.all([
						providedStart ?? resolvePoint(startLabel, start, signal),
						providedEnd ?? resolvePoint(endLabel, end, signal),
					]),
				'standard',
			),
		[end, endLabel, start, startLabel, runRoute],
	);

	const calculateSafestRoute = useCallback(() => {
		if (accidents === null) return Promise.resolve();
		return runRoute(
			(signal) =>
				Promise.all([resolvePoint(startLabel, start, signal), resolvePoint(endLabel, end, signal)]),
			'safest',
		);
	}, [accidents, end, endLabel, start, startLabel, runRoute]);

	const handleMapClick = useCallback(
		(position: Coordinates) => {
			const point: RoutePoint = {
				lat: Number(position.lat.toFixed(6)),
				lng: Number(position.lng.toFixed(6)),
				label: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
			};

			if (pickMode === 'start') {
				activeRequest.current?.abort();
				setLoading(null);
				setError('');
				setRoute(null);
				setComparison(null);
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
		void runRoute(
			(signal) =>
				Promise.all([resolvePoint(endLabel, end, signal), resolvePoint(startLabel, start, signal)]),
			'standard',
		);
	}, [end, endLabel, start, startLabel, runRoute]);

	return {
		start,
		end,
		startLabel,
		endLabel,
		route,
		comparison,
		routeCoordinates,
		analysis,
		accidentPeriod: period,
		accidents: accidents ?? [],
		safestRouteAvailable: accidents !== null,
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
		calculateSafestRoute,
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
