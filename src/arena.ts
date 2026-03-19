/**
 * Arena Loader — Parse YAML config into Arena object
 */

import { readFileSync } from 'node:fs';
import { parse as parseYAML } from 'yaml';
import type { Arena, Fighter, Round } from './types.js';

/**
 * Load an Arena from a YAML file.
 *
 * Validates required fields and provides sensible defaults.
 */
export function loadArena(filePath: string): Arena {
  const raw = readFileSync(filePath, 'utf-8');
  const data = parseYAML(raw);

  // Validate required fields
  if (!data.id) throw new Error(`Arena missing 'id' in ${filePath}`);
  if (!data.name) throw new Error(`Arena missing 'name' in ${filePath}`);
  if (!data.fighters || !Array.isArray(data.fighters) || data.fighters.length === 0) {
    throw new Error(`Arena must have at least one fighter in ${filePath}`);
  }
  if (!data.referee) throw new Error(`Arena missing 'referee' in ${filePath}`);
  if (!data.recorder) throw new Error(`Arena missing 'recorder' in ${filePath}`);
  if (!data.rounds || !Array.isArray(data.rounds) || data.rounds.length === 0) {
    throw new Error(`Arena must have at least one round in ${filePath}`);
  }

  // Parse fighters with defaults
  const fighters: Fighter[] = data.fighters.map((f: any) => ({
    id: f.id,
    name: f.name,
    role: f.role ?? 'fighter',
    stance: f.stance ?? '',
    speakWhen: f.speakWhen ?? 'always',
    temperature: f.temperature,
    avatar: f.avatar,
    bgColor: f.bgColor,
    textColor: f.textColor,
  }));

  // Validate referee and recorder exist
  if (!fighters.find(f => f.id === data.referee)) {
    throw new Error(`Referee '${data.referee}' not found in fighters`);
  }
  if (!fighters.find(f => f.id === data.recorder)) {
    throw new Error(`Recorder '${data.recorder}' not found in fighters`);
  }

  // Parse rounds with defaults
  const rounds: Round[] = data.rounds.map((r: any) => ({
    id: r.id,
    name: r.name,
    objective: r.objective ?? '',
    doneWhen: r.doneWhen ?? '',
    next: r.next,
    maxBouts: r.maxBouts,
  }));

  const arena: Arena = {
    id: data.id,
    name: data.name,
    description: data.description,
    version: data.version,
    fighters,
    referee: data.referee,
    recorder: data.recorder,
    rounds,
    firstRound: data.firstRound ?? rounds[0].id,
    model: data.model,
    temperature: data.temperature,
    plugins: data.plugins,
  };

  return arena;
}
