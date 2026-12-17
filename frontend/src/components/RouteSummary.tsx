import {
	Alert,
	Box,
	Chip,
	Divider,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Typography,
} from '@mui/material';
import { ACCIDENT_RADIUS_METERS, type AccidentPeriod } from '../domain/accidentRisk';
import {
	formatAccidentCount,
	formatDistance,
	formatDuration,
	formatSignedDifference,
	formatYearRange,
} from '../domain/format';
import type { OsrmRoute, RouteAnalysis, RouteComparison } from '../types';

interface RouteSummaryProps {
	route: OsrmRoute;
	analysis: RouteAnalysis | null;
	/** Only present if the route is the result of "Unfallbewusste Route finden". */
	comparison: RouteComparison | null;
	/** Years covered by the accident data; `null` if there is no data. */
	accidentPeriod: AccidentPeriod | null;
}

export function RouteSummary({ route, analysis, comparison, accidentPeriod }: RouteSummaryProps) {
	const isAlternative = comparison !== null && !comparison.isStandardRoute;
	return (
		<Box component="section" sx={{ mt: 4 }} aria-label="Routenübersicht">
			<Divider sx={{ mb: 3 }} />
			<Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
				<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
					Deine Route
				</Typography>
				<Chip
					size="small"
					label={isAlternative ? 'Unfallbewusste Alternative' : 'Standardroute'}
					color="primary"
					variant={isAlternative ? 'filled' : 'outlined'}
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
							{formatAccidentCount(
								analysis.nearbyAccidents,
								'registrierter Unfall',
								'registrierte Unfälle',
							)}{' '}
							entlang der Route
						</Typography>
						<Typography variant="caption" sx={{ color: '#9a8055' }}>
							Direkt auf der Strecke (≤ {ACCIDENT_RADIUS_METERS} m) ·{' '}
							{formatAccidentCount(analysis.affectedLocations, 'Stelle', 'Stellen')}
						</Typography>
					</Stack>
				</Paper>
			) : (
				<Alert severity="warning" sx={{ mt: 2.25 }}>
					Unfalldaten nicht verfügbar. Die Route ist noch nicht auf Unfallhäufungen geprüft.
				</Alert>
			)}
			{comparison && <ComparisonNote route={route} comparison={comparison} />}
			{analysis && <DataNote accidentPeriod={accidentPeriod} />}
		</Box>
	);
}

function ComparisonNote({ route, comparison }: { route: OsrmRoute; comparison: RouteComparison }) {
	if (comparison.isStandardRoute) {
		return (
			<Alert severity="info" sx={{ mt: 1.5 }}>
				{comparison.standardAccidents === 0
					? 'Auf der Standardroute sind keine Unfälle registriert – es wurde keine Alternative gesucht.'
					: 'Keine praktikable Alternative mit weniger registrierten Unfällen gefunden. Angezeigt wird die Standardroute.'}
			</Alert>
		);
	}

	return (
		<Box sx={{ mt: 2.25 }}>
			<Typography variant="caption" component="h3" sx={{ fontWeight: 700 }}>
				Routenvergleich
			</Typography>
			<Table size="small" sx={{ mt: 0.75, '& td, & th': { px: 0.75, fontSize: 12 } }}>
				<TableHead>
					<TableRow>
						<TableCell>Route</TableCell>
						<TableCell align="right">Fahrzeit</TableCell>
						<TableCell align="right">Länge</TableCell>
						<TableCell align="right">Unfälle</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					<TableRow>
						<TableCell component="th" scope="row">
							Standard
						</TableCell>
						<TableCell align="right">{formatDuration(comparison.standardDuration)}</TableCell>
						<TableCell align="right">{formatDistance(comparison.standardDistance)}</TableCell>
						<TableCell align="right">{comparison.standardAccidents}</TableCell>
					</TableRow>
					<TableRow selected>
						<TableCell component="th" scope="row" sx={{ fontWeight: 700 }}>
							Unfallbewusst
						</TableCell>
						<TableCell align="right">{formatDuration(route.duration)}</TableCell>
						<TableCell align="right">{formatDistance(route.distance)}</TableCell>
						<TableCell align="right">
							{comparison.standardAccidents - comparison.avoidedAccidents}
						</TableCell>
					</TableRow>
				</TableBody>
			</Table>
			<Typography variant="caption" component="p" sx={{ mt: 1, color: 'text.secondary' }}>
				Unterschied der Alternative:{' '}
				{formatSignedDifference(comparison.extraDuration, formatDuration)} ·{' '}
				{formatSignedDifference(comparison.extraDistance, formatDistance)} ·{' '}
				{formatAccidentCount(
					comparison.avoidedAccidents,
					'registrierter Unfall',
					'registrierte Unfälle',
				)}{' '}
				weniger
			</Typography>
		</Box>
	);
}

function DataNote({ accidentPeriod }: { accidentPeriod: AccidentPeriod | null }) {
	if (!accidentPeriod) {
		return (
			<Alert severity="warning" sx={{ mt: 1.5 }}>
				Es sind keine Unfalldaten importiert. Die Angabe „0 Unfälle“ sagt deshalb nichts über die
				Strecke aus.
			</Alert>
		);
	}

	return (
		<Typography
			variant="caption"
			component="p"
			sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.5 }}
		>
			<strong>
				Datenbasis: polizeilich registrierte Fahrradunfälle{' '}
				{formatYearRange(accidentPeriod.firstYear, accidentPeriod.lastYear)}.
			</strong>{' '}
			Wenige oder keine registrierten Unfälle bedeuten nicht automatisch eine sichere Strecke: Ohne
			Verkehrsaufkommen ist keine Aussage zum Risiko pro Fahrt möglich, und nicht jeder Unfall wird
			erfasst.
		</Typography>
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
