import { json } from '@sveltejs/kit';

/**
 * Liveness probe for container healthchecks and load balancers.
 * Deliberately independent of the example feature and of any
 * backend: it answers "the server process is up and routing",
 * nothing more. Keep it that way — a health endpoint that fails
 * when a downstream dependency blips causes restart loops.
 */
export function GET() {
	return json({ status: 'ok' }, { headers: { 'cache-control': 'no-store' } });
}
