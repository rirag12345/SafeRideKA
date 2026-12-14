import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
	const { API_PROXY_TARGET } = loadEnv(mode, projectRoot, '');
	if (!API_PROXY_TARGET?.trim()) {
		throw new Error('Die Umgebungsvariable API_PROXY_TARGET fehlt.');
	}
	const proxy = { '/api': API_PROXY_TARGET.trim() };

	return {
		root: fileURLToPath(new URL('frontend', import.meta.url)),
		envDir: projectRoot,
		publicDir: false,
		plugins: [react()],
		build: {
			outDir: fileURLToPath(new URL('dist', import.meta.url)),
			emptyOutDir: true,
			chunkSizeWarningLimit: 700,
		},
		server: { proxy },
		preview: { proxy },
	};
});
