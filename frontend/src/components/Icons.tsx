interface IconProps {
	size?: number;
}

export function BikeIcon({ size = 22 }: IconProps) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<circle cx="5.5" cy="16.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
			<circle cx="18.5" cy="16.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
			<path
				d="m5.5 16.5 4-8 4 8m-8 0h8M9.5 8.5 12 5h2m-.5 11.5 4-8h-8"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function SearchIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
			<path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
		</svg>
	);
}

export function PinIcon() {
	return (
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<path
				d="M12 21s6-6.1 6-12a6 6 0 1 0-12 0c0 5.9 6 12 6 12Z"
				stroke="currentColor"
				strokeWidth="1.8"
			/>
			<circle cx="12" cy="9" r="2" stroke="currentColor" strokeWidth="1.8" />
		</svg>
	);
}
