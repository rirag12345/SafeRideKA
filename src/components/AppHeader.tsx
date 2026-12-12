import { Avatar, Box, Link, Stack, Typography } from '@mui/material';
import { BikeIcon } from './Icons';

export function AppHeader() {
	return (
		<Box
			component="header"
			sx={{
				height: { xs: 72, md: 92 },
				px: { xs: 2.5, md: 0 },
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
			}}
		>
			<Link
				href="/"
				aria-label="SafeRideKA Startseite"
				underline="none"
				color="inherit"
				sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}
			>
				<Avatar
					sx={{
						width: 42,
						height: 42,
						borderRadius: '13px 13px 13px 4px',
						bgcolor: 'primary.main',
					}}
				>
					<BikeIcon size={26} />
				</Avatar>
				<Typography sx={{ fontSize: 24, fontWeight: 800, letterSpacing: '-1px' }}>
					SafeRide
					<Box component="span" sx={{ color: 'primary.main' }}>
						KA
					</Box>
				</Typography>
			</Link>
			<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
				<Box
					sx={{
						width: 7,
						height: 7,
						borderRadius: '50%',
						bgcolor: 'secondary.main',
						boxShadow: '0 0 0 4px rgba(232,95,73,0.12)',
					}}
				/>
				<Typography
					variant="caption"
					sx={{ fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}
				>
					Karlsruhe
				</Typography>
			</Stack>
		</Box>
	);
}
