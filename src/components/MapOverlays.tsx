import { Box, Paper, Stack, Switch, Typography } from '@mui/material';

interface MapOverlaysProps {
	showAccidents: boolean;
	onShowAccidentsChange: (show: boolean) => void;
}

const LEGEND_ITEMS = [
	{ color: '#16876d', label: '0' },
	{ color: '#f2cf4a', label: '1–2' },
	{ color: '#ec9f38', label: '3–5' },
	{ color: '#d1493f', label: '6+' },
];

const overlaySx = {
	position: 'absolute',
	zIndex: 500,
	bgcolor: 'rgba(255,255,255,0.93)',
	backdropFilter: 'blur(10px)',
	boxShadow: '0 8px 28px rgba(23,43,39,0.11)',
};

export function MapOverlays({ showAccidents, onShowAccidentsChange }: MapOverlaysProps) {
	return (
		<>
			<Paper
				variant="outlined"
				sx={{
					...overlaySx,
					top: { xs: 12, md: 22 },
					right: { xs: 12, md: 22 },
					px: 1.875,
					py: 1.25,
				}}
			>
				<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
					<Box>
						<Typography variant="overline" sx={{ fontSize: 8, lineHeight: 1.4 }}>
							Sicherheitsansicht
						</Typography>
						<Typography variant="subtitle2">Unfallpunkte</Typography>
					</Box>
					<Switch
						size="small"
						checked={showAccidents}
						onChange={(event) => onShowAccidentsChange(event.target.checked)}
						slotProps={{
							input: { 'aria-label': 'Unfallpunkte anzeigen' },
						}}
					/>
				</Stack>
			</Paper>

			<Paper
				variant="outlined"
				sx={{
					...overlaySx,
					right: { xs: 12, md: 22 },
					bottom: { xs: 22, md: 28 },
					width: 230,
					p: 2,
				}}
			>
				<Typography variant="caption" sx={{ fontWeight: 700 }}>
					Unfälle je Streckenabschnitt
				</Typography>
				<Stack direction="row" sx={{ justifyContent: 'space-between', mt: 1.5 }}>
					{LEGEND_ITEMS.map((item) => (
						<Stack key={item.label} spacing={0.5} sx={{ alignItems: 'center' }}>
							<Box sx={{ width: 39, height: 6, borderRadius: 3, bgcolor: item.color }} />
							<Typography variant="caption" sx={{ fontSize: 9 }}>
								{item.label}
							</Typography>
						</Stack>
					))}
				</Stack>
				<Typography variant="caption" sx={{ display: 'block', mt: 1.25, fontSize: 8 }}>
					Analyse im Umkreis von 70 Metern
				</Typography>
			</Paper>
		</>
	);
}
