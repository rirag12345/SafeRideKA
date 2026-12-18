import { Avatar, Box, Link, Typography } from '@mui/material';
import { BikeIcon } from './Icons';

export function AppHeader() {
	return (
		<Box
			component="header"
			sx={{
				height: { xs: 68, sm: 72, md: 92 },
				px: { xs: 2, sm: 2.5, md: 0 },
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 2,
			}}
		>
			<Link
				href="/"
				aria-label="SafeRideKA Startseite"
				underline="none"
				color="inherit"
				sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}
			>
				<Avatar
					sx={{
						width: { xs: 38, sm: 42 },
						height: { xs: 38, sm: 42 },
						borderRadius: '13px 13px 13px 4px',
						bgcolor: 'primary.main',
					}}
				>
					<BikeIcon size={26} />
				</Avatar>
				<Typography
					sx={{
						fontSize: { xs: 21, sm: 24 },
						fontWeight: 800,
						letterSpacing: '-1px',
						whiteSpace: 'nowrap',
					}}
				>
					SafeRide
					<Box component="span" sx={{ color: 'primary.main' }}>
						KA
					</Box>
				</Typography>
			</Link>
		</Box>
	);
}
