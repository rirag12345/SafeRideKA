import { useEffect, useState } from 'react';
import type { AccidentFeature, PolygonCollection } from '../../../shared/src/types';
import { loadAccidents } from '../api/accidents';
import { loadKarlsruheBoundary } from '../api/boundary';
import { getErrorMessage } from './errors';

/** Loads the static reference data (accidents, city boundary) from the backend once. */
export function useReferenceData() {
	const [accidents, setAccidents] = useState<AccidentFeature[] | null>(null);
	const [boundary, setBoundary] = useState<PolygonCollection | null>(null);
	const [accidentsError, setAccidentsError] = useState('');
	const [boundaryError, setBoundaryError] = useState('');

	useEffect(() => {
		const controller = new AbortController();
		let active = true;
		loadAccidents(controller.signal)
			.then((collection) => {
				if (active) setAccidents(collection.features);
			})
			.catch((loadError: unknown) => {
				if (active)
					setAccidentsError(
						getErrorMessage(loadError, 'Unfalldaten konnten nicht geladen werden.'),
					);
			});
		void loadKarlsruheBoundary()
			.then((collection) => {
				if (active) setBoundary(collection);
			})
			.catch((loadError: unknown) => {
				if (active)
					setBoundaryError(
						getErrorMessage(loadError, 'Die Stadtgrenze konnte nicht geladen werden.'),
					);
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, []);

	return {
		accidents,
		boundary,
		error: [accidentsError, boundaryError].filter(Boolean).join(' '),
	};
}
