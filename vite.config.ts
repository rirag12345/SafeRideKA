import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { getApiProxyTarget } from './server/config';

export default defineConfig({
	plugins: [react()],
	server: {
		proxy: {
			'/api': getApiProxyTarget(),
		},
	},
	preview: {
		proxy: {
			'/api': getApiProxyTarget(),
		},
	},
});
