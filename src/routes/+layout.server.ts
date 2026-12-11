import { apiMode } from '#lib/server/api/index.js';
import type { LayoutServerLoad } from './$types';

/**
 * Expose the real backend mode so the layout can show the stub
 * banner exactly when stub data is being served — never as static
 * text that could lie in either direction.
 */
export const load: LayoutServerLoad = () => {
	return { apiMode: apiMode().kind };
};
