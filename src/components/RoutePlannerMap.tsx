import { Box } from '@mui/material';
import type { useRoutePlanner } from '../hooks/useRoutePlanner';
import { MapOverlays } from './MapOverlays';
import { RideMap } from './RideMap';

type RoutePlanner = ReturnType<typeof useRoutePlanner>;

export function RoutePlannerMap({ planner }: { planner: RoutePlanner }) {
	return (
		<Box
			component="section"
			sx={{
				position: 'relative',
				minHeight: { xs: 'clamp(360px, 58dvh, 520px)', sm: 'clamp(440px, 60dvh, 620px)' },
				height: { md: '100%' },
				overflow: 'hidden',
				bgcolor: '#dfe8df',
				cursor: planner.pickMode ? 'crosshair' : 'auto',
			}}
		>
			<RideMap
				start={planner.start}
				end={planner.end}
				routeCoordinates={planner.routeCoordinates}
				routeSegments={planner.analysis?.segments ?? []}
				boundary={planner.boundary}
				accidents={planner.accidents}
				showAccidents={planner.showAccidents}
				pickMode={planner.pickMode}
				onMapClick={planner.handleMapClick}
			/>
			<MapOverlays
				showAccidents={planner.showAccidents}
				onShowAccidentsChange={planner.setShowAccidents}
				analysisAvailable={planner.analysis !== null}
			/>
		</Box>
	);
}
