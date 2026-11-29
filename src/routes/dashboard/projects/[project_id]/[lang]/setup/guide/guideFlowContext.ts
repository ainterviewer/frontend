import { createContext } from 'svelte';

// A flow card reports its rendered height, so the layout can stack cards by
// their content rather than by a fixed size.
export const [getCardHeightReporter, setCardHeightReporter] =
	createContext<(id: string, height: number) => void>();
