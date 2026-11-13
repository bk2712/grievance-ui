import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * File-backed shared state. Playwright runs each test FILE in its own worker process,
 * so a module-level object does NOT survive across spec files. We persist to JSON in
 * test-results/ so later specs read what earlier ones wrote.
 */

export interface SharedState {
  citizen: { email: string; password: string; firstname: string; lastname: string } | null;
  grievanceId: string | null;
  departmentId: number | null;
}

const STATE_FILE = join(process.cwd(), 'test-results', 'e2e-state.json');

function load(): SharedState {
  if (!existsSync(STATE_FILE)) {
    return { citizen: null, grievanceId: null, departmentId: null };
  }
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf-8')) as SharedState;
  } catch {
    return { citizen: null, grievanceId: null, departmentId: null };
  }
}

/** Re-load from disk — call at the start of every test that reads state. */
export function readState(): SharedState {
  return load();
}

/** Persist mutations. Call after any update. */
export function saveState(s: SharedState): void {
  mkdirSync(join(process.cwd(), 'test-results'), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2), 'utf-8');
}

// Backward-compat for specs that use the mutable module state + flush() pattern.
export const state: SharedState = load();
export function flush(): void {
  saveState(state);
}
