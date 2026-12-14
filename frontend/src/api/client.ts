import { environment } from '../config/env';

export async function fetchFromApi(
	path: string,
	errorMessage: string,
	signal?: AbortSignal,
): Promise<unknown> {
	const response = await fetch(`${environment.apiBaseUrl}${path}`, { signal });
	if (!response.ok) {
		throw new Error(errorMessage);
	}
	return response.json();
}
