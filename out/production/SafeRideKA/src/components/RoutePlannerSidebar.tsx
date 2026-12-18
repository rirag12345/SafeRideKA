import { Alert, Box, Button, Typography } from '@mui/material';
import type { RoutePlanner } from '../hooks/useRoutePlanner';
import { RouteForm } from './RouteForm';
import { RouteSummary } from './RouteSummary';

interface RoutePlannerSidebarProps {
	planner: RoutePlanner;
	onCalculate: () => void;
}

/**
 * On desktop the sidebar should fit the screen without scrolling, so the intro gives way on low
 * viewports: first the padding shrinks, then the eyebrow and description and finally the headline disappear.
 */
const lowViewport = (maxHeight: number) =>
	`@media (min-width: 900px) and (max-height: ${maxHeight}px)`;

export function RoutePlannerSidebar({ planner, onCalculate }: RoutePlannerSidebarProps) {
	return (
		<Box
			component="aside"
			sx={{
				position: 'relative',
				zIndex: 2,
				bgcolor: 'background.paper',
				px: { xs: 2, sm: 3 },
				py: { xs: 3, sm: 4, md: 'clamp(24px, 3vw, 44px)' },
				overflowY: { md: 'auto' },
				overscrollBehavior: { md: 'contain' },
				[lowViewport(920)]: { py: 3 },
				[lowViewport(680)]: { py: 1.5 },
			}}
		>
			<Intro />

			<RouteForm
				startLabel={planner.startLabel}
				endLabel={planner.endLabel}
				onStartLabelChange={planner.setStartLabel}
				onEndLabelChange={planner.setEndLabel}
				onCalculate={onCalculate}
				onFindSafest={() => void planner.calculateSafestRoute()}
				safestAvailable={planner.safestRouteAvailable}
				onSwap={planner.swapRoute}
				onPickStart={() => planner.setPickMode('start')}
				onPickEnd={() => planner.setPickMode('end')}
				loading={planner.loading}
			/>

			{planner.pickMode && (
				<Alert
					severity="info"
					sx={{ mt: 1.75 }}
					action={
						<Button color="inherit" size="small" onClick={() => planner.setPickMode(null)}>
							Abbrechen
						</Button>
					}
				>
					Klicke auf die Karte, um {planner.pickMode === 'start' ? 'den Start' : 'das Ziel'}{' '}
					festzulegen.
				</Alert>
			)}

			{planner.error && (
				<Alert severity="error" sx={{ mt: 1.75 }}>
					{planner.error}
				</Alert>
			)}

			{planner.route && (
				<RouteSummary
					route={planner.route}
					analysis={planner.analysis}
					comparison={planner.comparison}
					accidentPeriod={planner.accidentPeriod}
				/>
			)}
			{/*<DataNote/>*/}
		</Box>
	);
}

function Intro() {
	return (
		<Box sx={{ [lowViewport(760)]: { display: 'none' } }}>
			<Typography
				variant="caption"
				sx={{
					mb: 1.75,
					fontWeight: 800,
					letterSpacing: '0.13em',
					textTransform: 'uppercase',
					color: 'primary.main',
					[lowViewport(840)]: { display: 'none' },
				}}
			>
				Fahrradnavigation für Karlsruhe
			</Typography>
			<Typography
				component="h1"
				variant="h2"
				sx={{
					fontWeight: 750,
					fontSize: { xs: 'clamp(36px, 11vw, 46px)', md: 'clamp(42px, 3.5vw, 50px)' },
					lineHeight: 0.98,
					letterSpacing: -2.4,
				}}
			>
				Wähle deinen
				<br />
				Weg{' '}
				<Box
					component="em"
					sx={{ fontFamily: 'Georgia, serif', fontWeight: 400, color: 'primary.main' }}
				>
					bewusst
				</Box>
				.
			</Typography>
			<Typography
				variant="body2"
				sx={{
					mt: 2,
					mb: 3,
					maxWidth: 310,
					lineHeight: 1.6,
					[lowViewport(840)]: { visibility: 'hidden', height: 0, mt: 0 },
				}}
			>
				Vergleiche Routen und erkenne registrierte Unfallhäufungen, bevor du losfährst.
			</Typography>
		</Box>
	);
}

// function DataNote() {
// 	return (
// 		<Stack direction="row" spacing={1} sx={{alignItems: 'flex-start', mt: 3}}>
// 			<Chip label="Demo" size="small" color="primary" variant="outlined"/>
// 			<Typography variant="caption" sx={{color: 'text.secondary', lineHeight: 1.5}}>
// 				Unfalldaten sind derzeit Beispieldaten. Vor einer Echt-Nutzung durch verifizierte Daten
// 				ersetzen.
// 			</Typography>
// 		</Stack>
// 	);
// }
