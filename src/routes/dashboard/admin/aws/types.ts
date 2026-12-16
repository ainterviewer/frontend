export interface Instance {
	id: string;
	name: string;
	state: string;
	instance_type: string;
	model?: string;
	// Which pool the instance belongs to, from its `Service` tag: 'llm',
	// 'embedding', and whatever the proxy grows next.
	service: string;
	// Health of whichever inference server this pool runs -- vLLM, TEI, ...
	// 'busy' is a server that took the connection but did not answer in time:
	// loaded, still routable, and deliberately not the same as 'error'.
	server: {
		status: 'success' | 'busy' | 'error';
		models?: { name: string }[];
	};
	connections: number;
	idle_time: number;
	// Tagged `Proxy=disabled`: out of rotation for maintenance. The proxy routes
	// nothing to it and never starts or stops it on its own; manual start and
	// stop still work. Optional so an older proxy that doesn't report it reads
	// as enabled.
	disabled?: boolean;
	// Rank from the `Backup` tag: 0 for a regular member, else the place among
	// backups in the start order (1 for `Backup=true`), lowest first. A backup
	// is started only when no instance of a lower rank can be. Optional, as for
	// `disabled`: an older proxy does not report it.
	backup?: number;
	// Availability zone, e.g. 'eu-north-1a'. AWS runs out of capacity per
	// instance type per zone, so this and the type say what a start may hit.
	zone?: string;
}

/** The tunable settings of one pool. Field names match the proxy's own. */
export interface PoolSettings {
	min_instances_running: number;
	max_instances: number | null;
	start_check: boolean;
	stop_check: boolean;
	// [start, end] as "HH:MM:SS" strings, or null when no downtime window is set
	downtime: [string, string] | null;
}

/** Settings for every pool, keyed by service name. */
export type SettingsByService = Record<string, PoolSettings>;

/**
 * A partial update. A field left out keeps whatever each pool already had,
 * which is what makes it safe to apply one form to several pools at once.
 * `downtime: null` is an explicit "no window", distinct from omitting it.
 */
export interface PoolSettingsPatch {
	min_instances_running?: number;
	start_check?: boolean;
	stop_check?: boolean;
	downtime?: [string, string] | null;
}
