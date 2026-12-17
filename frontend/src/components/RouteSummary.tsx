import { Alert, Box, Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { ACCIDENT_RADIUS_METERS } from '../domain/accidentRisk';
import {
	formatAccidentCount,
	formatDistance,
	formatDuration,
	formatSignedDifference,
} from '../domain/format';
import type { OsrmRoute, RouteAnalysis, RouteComparison } from '../types';

interface RouteSummaryProps {
	route: OsrmRoute;
	analysis: RouteAnalysis | null;
	/** Only present if the route is the result of "Sicherste Route finden". */
	comparison: RouteComparison | null;
}

export function RouteSummary({ route, analysis, comparison }: RouteSummaryProps) {
	const isSafestRoute = comparison !== null;
	return (
		<Box component="section" sx={{ mt: 4 }} aria-label="Routenübersicht">
			<Divider sx={{ mb: 3 }} />
			<Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
				<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
					Deine Route
				</Typography>
				<Chip
					size="small"
					label={isSafestRoute ? 'Sicherste Route' : 'Standardroute'}
					color="primary"
					variant={isSafestRoute ? 'filled' : 'outlined'}
				/>
			</Stack>
			<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', mt: 2.25 }}>
				<Metric value={formatDuration(route.duration)} label="Fahrzeit" />
				<Metric value={formatDistance(route.distance)} label="Entfernung" divided />
			</Box>
			{analysis ? (
				<Paper
					variant="outlined"
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1.5,
						mt: 2.25,
						p: 1.625,
						borderColor: '#f2e0ba',
						bgcolor: '#fffaf0',
					}}
				>
					<Box
						sx={{
							display: 'grid',
							placeItems: 'center',
							flexShrink: 0,
							width: 30,
							height: 30,
							borderRadius: 1.125,
							bgcolor: '#e5a53c',
							color: 'common.white',
							fontFamily: 'serif',
							fontWeight: 700,
						}}
					>
						!
					</Box>
					<Stack spacing={0.25}>
						<Typography variant="caption" sx={{ fontWeight: 700, color: '#5b4828' }}>
							{analysis.nearbyAccidents} Unfälle entlang der Route
						</Typography>
						<Typography variant="caption" sx={{ color: '#9a8055' }}>
							Direkt auf der Strecke (≤ {ACCIDENT_RADIUS_METERS} m) · {analysis.affectedLocations}{' '}
							Stellen
						</Typography>
					</Stack>
				</Paper>
			) : (
				<Alert severity="warning" sx={{ mt: 2.25 }}>
					Unfalldaten nicht verfügbar. Die Route ist noch nicht auf Unfallhäufungen geprüft.
				</Alert>
			)}
			{comparison && <ComparisonNote comparison={comparison} />}
		</Box>
	);
}

function ComparisonNote({ comparison }: { comparison: RouteComparison }) {
	if (comparison.isStandardRoute) {
		return (
			<Alert severity="info" sx={{ mt: 1.5 }}>
				{comparison.standardAccidents === 0
					? 'Die Standardroute ist bereits unfallfrei – kein Umweg nötig.'
					: 'Keine Alternative mit weniger Unfällen gefunden. Die Standardroute ist die sicherste Option.'}
			</Alert>
		);
	}

	return (
		<Alert severity="success" sx={{ mt: 1.5 }}>
			<Typography variant="caption" component="p" sx={{ fontWeight: 700 }}>
				{formatAccidentCount(comparison.avoidedAccidents, 'Unfall', 'Unfälle')} weniger als die
				Standardroute ({comparison.standardAccidents})
			</Typography>
			<Typography variant="caption" component="p">
				{formatSignedDifference(comparison.extraDistance, formatDistance)} ·{' '}
				{formatSignedDifference(comparison.extraDuration, formatDuration)} gegenüber der
				Standardroute
			</Typography>
		</Alert>
	);
}

function Metric({
	value,
	label,
	divided = false,
}: {
	value: string;
	label: string;
	divided?: boolean;
}) {
	return (
		<Box sx={{ pl: divided ? 3 : 0, borderLeft: divided ? 1 : 0, borderColor: 'divider' }}>
			<Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: -0.7 }}>
				{value}
			</Typography>
			<Typography
				variant="caption"
				sx={{
					mt: 0.5,
					fontWeight: 600,
					textTransform: 'uppercase',
					color: 'text.secondary',
				}}
			>
				{label}
			</Typography>
		</Box>
	);
}
