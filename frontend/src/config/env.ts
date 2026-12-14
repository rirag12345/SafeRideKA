function withoutTrailingSlash(value: string | undefined): string {
	return (value ?? '').replace(/\/$/, '');
}

// `import.meta.env` is only defined by Vite; tests import these modules directly in Node.
const env: Partial<ImportMetaEnv> = import.meta.env ?? {};

export const environment = {
	apiBaseUrl: withoutTrailingSlash(env.VITE_API_BASE_URL),
	nominatimBaseUrl: withoutTrailingSlash(env.VITE_NOMINATIM_BASE_URL),
	routingBaseUrl: withoutTrailingSlash(env.VITE_ROUTING_BASE_URL),
};
