function withoutTrailingSlash(value: string): string {
	return value.replace(/\/$/, '');
}

export const environment = {
	apiBaseUrl: withoutTrailingSlash(import.meta.env.VITE_API_BASE_URL),
	nominatimBaseUrl: withoutTrailingSlash(import.meta.env.VITE_NOMINATIM_BASE_URL),
	routingBaseUrl: withoutTrailingSlash(import.meta.env.VITE_ROUTING_BASE_URL),
};
