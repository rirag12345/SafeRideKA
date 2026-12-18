import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
	Alert,
	Box,
	Chip,
	Divider,
	IconButton,
	Paper,
	Popover,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Typography,
} from '@mui/material';
import { useState } from 'react';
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

/** Tighter spacing so the sidebar still fits low desktop viewports without scrolling. */
const LOW_VIEWPORT = '@media (min-width: 900px) and (max-height: 680px)';

export function RouteSummary({ route, analysis, comparison, accidentPeriod }: RouteSummaryProps) {
	const isAlternative = comparison !== null && !comparison.isStandardRoute;
	return (
		<Box component="section" sx={{ mt: 3, [LOW_VIEWPORT]: { mt: 2 } }} aria-label="Routenübersicht">
			<Divider sx={{ mb: 2, [LOW_VIEWPORT]: { mb: 1.5 } }} />
			<Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
				<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
					{isAlternative ? 'Routenvergleich' : 'Deine Route'}
				</Typography>
				<Chip
					size="small"
					label={isAlternative ? 'Unfallbewusste Alternative' : 'Standardroute'}
					color="primary"
					variant={isAlternative ? 'filled' : 'outlined'}
				/>
			</Stack>
			{isAlternative ? (
				<ComparisonTable route={route} comparison={comparison} />
			) : (
				<>
					<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', mt: 2 }}>
						<Metric value={formatDuration(route.duration)} label="Fahrzeit" />
						<Metric value={formatDistance(route.distance)} label="Entfernung" divided />
					</Box>
					{analysis ? (
						<AccidentBox analysis={analysis} comparison={comparison} />
					) : (
						<Alert severity="warning" sx={{ mt: 2 }}>
							Unfalldaten nicht verfügbar. Die Route ist noch nicht auf Unfallhäufungen geprüft.
						</Alert>
					)}
				</>
			)}
			{analysis && <DataNote accidentPeriod={accidentPeriod} />}
		</Box>
	);
}

function AccidentBox({
	analysis,
	comparison,
}: {
	analysis: RouteAnalysis;
	comparison: RouteComparison | null;
}) {
	return (
		<Paper
			variant="outlined"
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				mt: 2,
				p: 1.5,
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
					{comparison === null ? (
						<>
							Direkt auf der Strecke (≤ {ACCIDENT_RADIUS_METERS} m) ·{' '}
							{formatAccidentCount(analysis.affectedLocations, 'Stelle', 'Stellen')}
						</>
					) : comparison.standardAccidents === 0 ? (
						'Deshalb wurde keine Alternative gesucht.'
					) : (
						'Keine praktikable Alternative mit weniger registrierten Unfällen gefunden.'
					)}
				</Typography>
			</Stack>
		</Paper>
	);
}

function ComparisonTable({ route, comparison }: { route: OsrmRoute; comparison: RouteComparison }) {
	return (
		<>
			<Table size="small" sx={{ mt: 1.25, '& td, & th': { px: 0.75, fontSize: 12 } }}>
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
				Alternative: {formatSignedDifference(comparison.extraDuration, formatDuration)} |{' '}
				{formatSignedDifference(comparison.extraDistance, formatDistance)} |{' '}
				{formatSignedDifference(-comparison.avoidedAccidents, (count) =>
					formatAccidentCount(count, 'Unfall', 'Unfälle'),
				)}
			</Typography>
		</>
	);
}

/** One line that is always visible; the full explanation opens on demand to save space. */
function DataNote({ accidentPeriod }: { accidentPeriod: AccidentPeriod | null }) {
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	return (
		<>
			<Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', mt: 1 }}>
				<Typography variant="caption" sx={{ color: 'text.secondary' }}>
					{accidentPeriod
						? `Unfalldaten ${formatYearRange(accidentPeriod.firstYear, accidentPeriod.lastYear)}  | keine Aussage zur Sicherheit`
						: 'Keine Unfalldaten importiert · „0 Unfälle“ ist nicht aussagekräftig'}
				</Typography>
				<IconButton
					size="small"
					aria-label="Hinweise zur Datenbasis"
					onClick={(event) => setAnchor(event.currentTarget)}
				>
					<InfoOutlinedIcon fontSize="inherit" />
				</IconButton>
			</Stack>
			<Popover
				open={anchor !== null}
				anchorEl={anchor}
				onClose={() => setAnchor(null)}
				anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
				transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
			>
				<Typography variant="caption" component="p" sx={{ p: 2, maxWidth: 300, lineHeight: 1.5 }}>
					{accidentPeriod ? (
						<>
							<strong>
								Datenbasis: polizeilich registrierte Fahrradunfälle{' '}
								{formatYearRange(accidentPeriod.firstYear, accidentPeriod.lastYear)}
							</strong>
							, gezählt direkt auf der Strecke (≤ {ACCIDENT_RADIUS_METERS} m).
						</>
					) : (
						<strong>Es sind keine Unfalldaten importiert.</strong>
					)}{' '}
					Wenige oder keine registrierten Unfälle bedeuten nicht automatisch eine sichere Strecke:
					Ohne Verkehrsaufkommen ist keine Aussage zum Risiko pro Fahrt möglich, und nicht jeder
					Unfall wird erfasst.
				</Typography>
			</Popover>
		</>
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
