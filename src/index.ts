/**
 * DuiDa — Multi-role structured debate framework
 *
 * Public API
 */

export { run, createBoard, applyBout } from './engine.js';
export { loadArena } from './arena.js';
export { buildSystemPrompt, buildContext } from './prompt.js';
export { GeminiAdapter, OpenAIAdapter, ClaudeAdapter } from './adapters/index.js';

export type {
  Arena,
  Board,
  BoutResult,
  Exchange,
  Fighter,
  FighterRole,
  Round,
  Signal,
  EngineConfig,
  LLMAdapter,
  RAGPlugin,
  RunOptions,
  CLIOptions,
} from './types.js';
