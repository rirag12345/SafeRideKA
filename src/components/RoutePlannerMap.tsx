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
				minHeight: { xs: 460, sm: 720, md: 650 },
				overflow: 'hidden',
				bgcolor: '#dfe8df',
				cursor: planner.pickMode ? 'crosshair' : 'auto',
			}}
		>
			<RideMap
				start={planner.start}
				end={planner.end}
				routeCoordinates={planner.routeCoordinates}
				routeSegments={planner.analysis.segments}
				accidents={planner.accidents}
				showAccidents={planner.showAccidents}
				pickMode={planner.pickMode}
				onMapClick={planner.handleMapClick}
			/>
			<MapOverlays
				showAccidents={planner.showAccidents}
				onShowAccidentsChange={planner.setShowAccidents}
			/>
		</Box>
	);
}
