import {Box, Paper} from '@mui/material';
import {AppHeader} from './components/AppHeader';
import {RoutePlannerMap} from './components/RoutePlannerMap';
import {RoutePlannerSidebar} from './components/RoutePlannerSidebar';
import {useRoutePlanner} from './hooks/useRoutePlanner';

export default function App() {
	const planner = useRoutePlanner();

	function calculateRoute() {
		void planner.calculateRoute();
	}

	return (
		<Box component="main" sx={{minHeight: '100vh', px: {md: '4vw'}, pb: {md: 7}}}>
			<AppHeader/>

			<Paper
				component="section"
				elevation={4}
				sx={{
					display: {xs: 'flex', sm: 'grid'},
					flexDirection: 'column-reverse',
					minHeight: {sm: 'calc(100vh - 72px)', md: 'calc(100vh - 128px)'},
					gridTemplateColumns: {
						sm: '340px minmax(0, 1fr)',
						md: 'minmax(300px, 390px) minmax(0, 1fr)',
					},
					overflow: 'hidden',
					border: 1,
					borderColor: 'divider',
					borderRadius: {xs: 0, md: 3},
				}}
			>
				<RoutePlannerSidebar planner={planner} onCalculate={calculateRoute}/>
				<RoutePlannerMap planner={planner}/>
			</Paper>
		</Box>
	);
}
