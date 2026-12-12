import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
	palette: {
		primary: {
			main: '#15846c',
		},
		secondary: {
			main: '#e85f49',
		},
		background: {
			default: '#f5f4ee',
			paper: '#ffffff',
		},
		text: {
			primary: '#172b27',
			secondary: '#65726f',
		},
	},
	shape: {
		borderRadius: 12,
	},
	typography: {
		fontFamily: 'Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
		button: {
			fontWeight: 700,
			textTransform: 'none',
		},
	},
	components: {
		MuiButton: {
			defaultProps: {
				disableElevation: true,
			},
		},
		MuiTextField: {
			defaultProps: {
				variant: 'outlined',
			},
		},
	},
});
