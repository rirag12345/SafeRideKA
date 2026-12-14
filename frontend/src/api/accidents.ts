import { parseAccidentCollection } from '../../../shared/src/accidents';
import { API_ROUTES } from '../../../shared/src/api';
import type { AccidentCollection } from '../../../shared/src/types';
import { fetchFromApi } from './client';

export async function loadAccidents(signal?: AbortSignal): Promise<AccidentCollection> {
	return parseAccidentCollection(
		await fetchFromApi(API_ROUTES.accidents, 'Unfalldaten konnten nicht geladen werden.', signal),
	);
}
