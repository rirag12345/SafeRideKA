import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {serverConfig} from './server/config';

export default defineConfig({
	plugins: [react()],
	server: {
		proxy: {
			'/api': serverConfig.apiProxyTarget,
		},
	},
	preview: {
		proxy: {
			'/api': serverConfig.apiProxyTarget,
		},
	},
});
