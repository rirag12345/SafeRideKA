import type { AccidentFeature } from '../../../shared/src/types';
import { distanceInMeters, pointBesideLine } from '../domain/geo';
import { analyzeRoute } from '../domain/routeAnalysis';
import type { Coordinates, OsrmRoute, RouteComparison } from '../types';
import { requestBicycleRoutes } from './routing';

/** A candidate may be at most 50 % longer than the standard route; longer detours are unrealistic. */
export const MAX_DETOUR_FACTOR = 1.5;

/** OSRM can suggest up to three alternatives to its standard route. */
const OSRM_ALTERNATIVES = 3;

/** How far the via points lie beside the direct A–B line, as a share of its length. */
const VIA_POINT_OFFSETS = [0.15, 0.3];

export interface RatedRoute {
	route: OsrmRoute;
	accidents: number;
}

/**
 * Searches the route with the fewest accidents between start and end:
 * 1. the standard route plus up to three alternatives suggested by OSRM,
 * 2. if the standard route has accidents: routes via four points beside the direct line,
 * 3. the candidate with the fewest accidents wins (see `chooseSafestRoute`).
 */
export async function findSafestRoute(
	start: Coordinates,
	end: Coordinates,
	accidents: AccidentFeature[],
	signal: AbortSignal,
): Promise<{ route: OsrmRoute; comparison: RouteComparison }> {
	const rate = (route: OsrmRoute): RatedRoute => ({
		route,
		accidents: analyzeRoute(toCoordinates(route), accidents).nearbyAccidents,
	});

	const [standardRoute, ...alternatives] = await requestBicycleRoutes(
		[start, end],
		signal,
		OSRM_ALTERNATIVES,
	);
	const standard = rate(standardRoute);
	const candidates = alternatives.map(rate);

	if (standard.accidents > 0) {
		for (const via of viaPointsBesideLine(start, end)) {
			try {
				const [detour] = await requestBicycleRoutes([start, via, end], signal);
				candidates.push(rate(detour));
			} catch {
				// A failed detour is just one candidate less – unless the user cancelled the search.
				signal.throwIfAborted();
			}
		}
	}

	const safest = chooseSafestRoute(standard, candidates);
	return { route: safest.route, comparison: compareRoutes(standard, safest) };
}

/** Four points beside the middle of the A–B line: 15 % and 30 % of its length, on both sides. */
export function viaPointsBesideLine(start: Coordinates, end: Coordinates): Coordinates[] {
	const directDistance = distanceInMeters(start, end);
	return VIA_POINT_OFFSETS.flatMap((share) => [
		pointBesideLine(start, end, share * directDistance),
		pointBesideLine(start, end, -share * directDistance),
	]);
}

/**
 * The standard route is kept unless a candidate has strictly fewer accidents. Among the safer
 * candidates the one with the fewest accidents wins; ties go to the shorter, then the faster one.
 * Too long detours and routes riding a street back and forth are ignored.
 */
export function chooseSafestRoute(standard: RatedRoute, candidates: RatedRoute[]): RatedRoute {
	const maxDistance = standard.route.distance * MAX_DETOUR_FACTOR;
	const saferCandidates = candidates.filter(
		({ route, accidents }) =>
			accidents < standard.accidents && route.distance <= maxDistance && !ridesBackAndForth(route),
	);

	saferCandidates.sort(
		(a, b) =>
			a.accidents - b.accidents ||
			a.route.distance - b.route.distance ||
			a.route.duration - b.route.duration,
	);
	return saferCandidates[0] ?? standard;
}

export function compareRoutes(standard: RatedRoute, safest: RatedRoute): RouteComparison {
	return {
		isStandardRoute: safest === standard,
		standardAccidents: standard.accidents,
		standardDistance: standard.route.distance,
		standardDuration: standard.route.duration,
		avoidedAccidents: standard.accidents - safest.accidents,
		extraDistance: safest.route.distance - standard.route.distance,
		extraDuration: safest.route.duration - standard.route.duration,
	};
}

/**
 * A via point in a dead end makes OSRM ride in and back out the same way. We detect this by
 * checking whether any piece of the route is ridden again in the opposite direction.
 */
function ridesBackAndForth(route: OsrmRoute): boolean {
	const ridden = new Set<string>();
	const points = route.geometry.coordinates.map((point) => point.join(','));
	for (let index = 0; index < points.length - 1; index += 1) {
		const from = points[index];
		const to = points[index + 1];
		if (from === to) continue;
		if (ridden.has(`${to} -> ${from}`)) return true;
		ridden.add(`${from} -> ${to}`);
	}
	return false;
}

function toCoordinates(route: OsrmRoute): Coordinates[] {
	return route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
}
