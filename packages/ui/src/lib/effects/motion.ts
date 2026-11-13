export function prefersReducedMotion(): boolean {
	return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export function observeReducedMotion(onChange: (reduced: boolean) => void): () => void {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return () => {};
	}

	const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	const handleChange = (event: MediaQueryListEvent) => onChange(event.matches);

	onChange(mediaQuery.matches);
	mediaQuery.addEventListener('change', handleChange);

	return () => mediaQuery.removeEventListener('change', handleChange);
}
