export function formatDistance(meters: number): string {
	if (meters < 1_000) return `${Math.round(meters)} m`;
	return `${(meters / 1_000).toFixed(1).replace('.', ',')} km`;
}

export function formatDuration(seconds: number): string {
	const minutes = Math.round(seconds / 60);
	if (minutes < 60) return `${minutes} Min.`;
	const hours = Math.floor(minutes / 60);
	return `${hours} Std. ${minutes % 60} Min.`;
}

export function formatAccidentCount(count: number, singular: string, plural: string): string {
	return `${count} ${count === 1 ? singular : plural}`;
}

/** Signed difference, e.g. `+1,2 km` / `−350 m`, using a typographic minus. */
export function formatSignedDifference(
	value: number,
	format: (absolute: number) => string,
): string {
	return `${value < 0 ? '−' : '+'}${format(Math.abs(value))}`;
}
