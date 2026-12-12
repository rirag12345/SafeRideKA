import React from 'react';
import ReactDOM from 'react-dom/client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import App from './App';
import { theme } from './theme';

const rootElement = document.getElementById('root');

if (!rootElement) {
	throw new Error('Root element "#root" was not found.');
}

ReactDOM.createRoot(rootElement).render(
	<React.StrictMode>
		<ThemeProvider theme={theme}>
			<CssBaseline />
			<App />
		</ThemeProvider>
	</React.StrictMode>,
);
