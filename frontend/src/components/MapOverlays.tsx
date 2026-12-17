import { Box, Paper, Stack, Switch, Typography } from '@mui/material';
import { ACCIDENT_RADIUS_METERS, RISK_LEVELS } from '../domain/accidentRisk';

interface MapOverlaysProps {
	showAccidents: boolean;
	onShowAccidentsChange: (show: boolean) => void;
	analysisAvailable: boolean;
}

const LEGEND_ITEMS = RISK_LEVELS.toReversed();

const overlaySx = {
	position: 'absolute',
	zIndex: 500,
	bgcolor: 'rgba(255,255,255,0.93)',
	backdropFilter: 'blur(10px)',
	boxShadow: '0 8px 28px rgba(23,43,39,0.11)',
};

export function MapOverlays({
	showAccidents,
	onShowAccidentsChange,
	analysisAvailable,
}: MapOverlaysProps) {
	return (
		<>
			<Paper
				variant="outlined"
				sx={{
					...overlaySx,
					top: { xs: 12, md: 22 },
					right: { xs: 12, md: 22 },
					maxWidth: 'calc(100% - 24px)',
					px: { xs: 1.25, sm: 1.875 },
					py: 1.25,
				}}
			>
				<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
					<Box>
						<Typography variant="overline" sx={{ fontSize: 8, lineHeight: 1.4 }}>
							Unfalldaten
						</Typography>
						<Typography variant="subtitle2">Unfallpunkte</Typography>
					</Box>
					<Switch
						size="small"
						checked={showAccidents}
						disabled={!analysisAvailable}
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
					width: { xs: 'min(230px, calc(100% - 24px))', sm: 230 },
					p: { xs: 1.5, sm: 2 },
				}}
			>
				<Typography variant="caption" sx={{ fontWeight: 700 }}>
					Registrierte Unfälle je Streckenabschnitt
				</Typography>
				{analysisAvailable ? (
					<Stack direction="row" sx={{ justifyContent: 'space-between', mt: 1.5 }}>
						{LEGEND_ITEMS.map((item) => (
							<Stack key={item.label} spacing={0.5} sx={{ alignItems: 'center' }}>
								<Box
									sx={{
										width: { xs: 32, sm: 39 },
										height: 6,
										borderRadius: 3,
										bgcolor: item.color,
									}}
								/>
								<Typography variant="caption" sx={{ fontSize: 9 }}>
									{item.label}
								</Typography>
							</Stack>
						))}
					</Stack>
				) : (
					<Typography variant="caption" sx={{ display: 'block', mt: 1.5 }}>
						Unfalldaten nicht verfügbar – keine Auswertung.
					</Typography>
				)}
				<Typography variant="caption" sx={{ display: 'block', mt: 1.25, fontSize: 8 }}>
					Nur Unfälle direkt auf der Strecke (≤ {ACCIDENT_RADIUS_METERS} m). Grün heißt: keine
					registrierten Unfälle – nicht: sicher.
				</Typography>
			</Paper>
		</>
	);
}
