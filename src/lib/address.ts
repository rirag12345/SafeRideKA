interface AddressResult {
	display_name: string;
	address?: Record<string, unknown>;
}

export function formatNominatimLabel(result: AddressResult): string {
	const street = firstString(result.address, 'road', 'pedestrian', 'footway', 'cycleway');
	const houseNumber = firstString(result.address, 'house_number');

	if (street) return houseNumber ? `${street}, ${houseNumber}` : street;

	const [first = '', second = ''] = result.display_name.split(',').map((part) => part.trim());
	if (/^\d+[a-z]?(?:-\d+[a-z]?)?$/i.test(first) && second) {
		return `${second}, ${first}`;
	}
	return [first, second].filter(Boolean).join(', ');
}

function firstString(
	record: Record<string, unknown> | undefined,
	...keys: string[]
): string | undefined {
	for (const key of keys) {
		const value = record?.[key];
		if (typeof value === 'string' && value.trim()) return value.trim();
	}
	return undefined;
}
