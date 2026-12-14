export const API_PREFIX = '/api';

export const API_ROUTES = {
	health: `${API_PREFIX}/health`,
	accidents: `${API_PREFIX}/accidents`,
	boundary: `${API_PREFIX}/boundary`,
} as const;

export interface ApiError {
	message: string;
}
