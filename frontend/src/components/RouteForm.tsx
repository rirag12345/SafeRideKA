import {
	Box,
	Button,
	CircularProgress,
	IconButton,
	InputAdornment,
	TextField,
} from '@mui/material';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import type { RouteMode } from '../types';
import { BikeIcon, SearchIcon } from './Icons';

interface RouteFormProps {
	startLabel: string;
	endLabel: string;
	onStartLabelChange: (value: string) => void;
	onEndLabelChange: (value: string) => void;
	onCalculate: () => void;
	onFindSafest: () => void;
	safestAvailable: boolean;
	onSwap: () => void;
	onPickStart: () => void;
	onPickEnd: () => void;
	/** Which kind of route is currently being calculated, if any. */
	loading: RouteMode | null;
}

export function RouteForm(props: RouteFormProps) {
	const standardLoading = props.loading === 'standard';
	const safestLoading = props.loading === 'safest';

	return (
		<Box
			component="form"
			onSubmit={(event) => {
				event.preventDefault();
				props.onCalculate();
			}}
		>
			<RouteInput
				label="Start"
				value={props.startLabel}
				onChange={props.onStartLabelChange}
				onPick={props.onPickStart}
				color="primary"
			/>

			<Box sx={{ position: 'relative', height: 20, zIndex: 1 }}>
				<Box
					sx={{
						position: 'absolute',
						left: 20,
						top: -3,
						bottom: -3,
						borderLeft: '1px dashed #adb8b4',
					}}
				/>
				<IconButton
					type="button"
					onClick={props.onSwap}
					title="Start und Ziel tauschen"
					size="small"
					sx={{
						position: 'absolute',
						top: -7,
						right: 8,
						border: 1,
						borderColor: 'divider',
						bgcolor: 'background.paper',
					}}
				>
					<SwapVertIcon fontSize="small" />
				</IconButton>
			</Box>

			<RouteInput
				label="Ziel"
				value={props.endLabel}
				onChange={props.onEndLabelChange}
				onPick={props.onPickEnd}
				color="secondary"
			/>

			<Button
				fullWidth
				type="submit"
				variant="contained"
				disabled={props.loading !== null}
				startIcon={
					standardLoading ? <CircularProgress size={18} color="inherit" /> : <BikeIcon size={20} />
				}
				endIcon={!standardLoading ? <SearchIcon /> : undefined}
				sx={{ mt: 2, minHeight: 50 }}
			>
				{standardLoading ? 'Route wird berechnet …' : 'Route finden'}
			</Button>
			<Button
				fullWidth
				type="button"
				variant="outlined"
				onClick={props.onFindSafest}
				disabled={props.loading !== null || !props.safestAvailable}
				title={
					props.safestAvailable
						? 'Vergleicht mehrere Routen und zeigt die mit den wenigsten registrierten Unfällen'
						: 'Ohne Unfalldaten nicht verfügbar'
				}
				startIcon={
					safestLoading ? <CircularProgress size={18} color="inherit" /> : <ShieldOutlinedIcon />
				}
				sx={{ mt: 1.25, minHeight: 46 }}
			>
				{safestLoading ? 'Alternativen werden verglichen …' : 'Unfallbewusste Route finden'}
			</Button>
		</Box>
	);
}

interface RouteInputProps {
	label: string;
	value: string;
	onChange: (value: string) => void;
	onPick: () => void;
	color: 'primary' | 'secondary';
}

function RouteInput({ label, value, onChange, onPick, color }: RouteInputProps) {
	return (
		<TextField
			fullWidth
			required
			aria-label={label}
			value={value}
			placeholder={`${label}punkt`}
			onChange={(event) => onChange(event.target.value)}
			slotProps={{
				htmlInput: { style: { fontSize: 16, fontWeight: 650 } },
				input: {
					startAdornment: (
						<InputAdornment position="start">
							<Box
								sx={{
									width: 10,
									height: 10,
									border: 3,
									borderColor: `${color}.main`,
									borderRadius: '50%',
								}}
							/>
						</InputAdornment>
					),
					endAdornment: (
						<InputAdornment position="end">
							<IconButton
								type="button"
								onClick={onPick}
								edge="end"
								size="small"
								title={`${label} auf Karte wählen`}
							>
								<LocationOnOutlinedIcon fontSize="small" />
							</IconButton>
						</InputAdornment>
					),
				},
			}}
		/>
	);
}
