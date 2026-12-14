import { Box, Paper } from '@mui/material';
import { AppHeader } from './components/AppHeader';
import { RoutePlannerMap } from './components/RoutePlannerMap';
import { RoutePlannerSidebar } from './components/RoutePlannerSidebar';
import { useRoutePlanner } from './hooks/useRoutePlanner';

export default function App() {
	const planner = useRoutePlanner();

	function calculateRoute() {
		void planner.calculateRoute();
	}

	return (
		<Box
			component="main"
			sx={{
				minHeight: '100dvh',
				px: { md: 'clamp(16px, 4vw, 64px)' },
				pb: { md: 3 },
			}}
		>
			<AppHeader />

			<Paper
				component="section"
				elevation={4}
				sx={{
					display: { xs: 'flex', md: 'grid' },
					flexDirection: 'column',
					minHeight: { md: 'calc(100dvh - 116px)' },
					height: { md: 'calc(100dvh - 116px)' },
					gridTemplateColumns: {
						md: 'minmax(320px, 360px) minmax(0, 1fr)',
						lg: 'minmax(340px, 390px) minmax(0, 1fr)',
					},
					overflow: 'hidden',
					border: 1,
					borderColor: 'divider',
					borderRadius: { xs: 0, md: 3 },
				}}
			>
				<RoutePlannerSidebar planner={planner} onCalculate={calculateRoute} />
				<RoutePlannerMap planner={planner} />
			</Paper>
		</Box>
	);
}
