/**
 * DuiDa Engine — Core fight loop
 *
 * The heart of DuiDa: three lines of logic.
 *
 *   do {
 *     bout = await fight(arena, board);
 *     board = applyBout(board, bout);
 *   } while (bout.signal === 'CONTINUE');
 *
 * Everything else is plumbing.
 *
 * Migrated from: AIKuaiDa/services/geminiService.ts (generateAutonomousTurn)
 * + AIKuaiDa/App.tsx (autopilot useEffect loop)
 */

import type {
  Arena,
  Board,
  BoutResult,
  EngineConfig,
  Signal,
  Fighter,
  Round,
} from './types.js';
import { buildSystemPrompt, buildContext } from './prompt.js';

// ============================================================================
// Board Operations
// ============================================================================

/** Create a fresh board for a new project */
export function createBoard(arena: Arena, projectId: string, topic: string): Board {
  return {
    score: {},
    history: [],
    currentRound: arena.firstRound,
    currentTopic: topic,
    boutCount: 0,
    projectId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/** Apply a bout result to the board (immutable) */
export function applyBout(board: Board, bout: BoutResult): Board {
  const updated: Board = {
    ...board,
    history: [...board.history, bout],
    currentTopic: bout.nextTopic || board.currentTopic,
    boutCount: board.boutCount + 1,
    updatedAt: Date.now(),
  };

  // Apply score update from recorder
  if (bout.scoreUpdate) {
    updated.score = mergeScore(updated.score, bout.scoreUpdate);
  }

  // Handle round transition
  if (bout.signal === 'NEXT_ROUND') {
    const currentRound = findRound(board.currentRound, /* arena needed — passed via bout */);
    if (bout.roundId) {
      // Find the round definition to get next
      updated.currentRound = bout.nextTopic; // Will be refined
    }
  }

  return updated;
}

/** Deep merge score updates (recorder output → board.score) */
function mergeScore(
  current: Record<string, any>,
  update: Record<string, any>
): Record<string, any> {
  const merged = { ...current };

  for (const [key, value] of Object.entries(update)) {
    if (Array.isArray(value) && Array.isArray(merged[key])) {
      // For arrays: merge by index or append
      // Smart merge: if items have 'episodeNumber' or 'id', merge by that key
      merged[key] = mergeArrays(merged[key], value);
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      merged[key] = mergeScore(merged[key] || {}, value);
    } else if (value !== undefined && value !== null) {
      merged[key] = value;
    }
  }

  return merged;
}

/** Smart array merge: by id/key field, or append */
function mergeArrays(existing: any[], incoming: any[]): any[] {
  const result = [...existing];

  for (const item of incoming) {
    // Try to find matching item by common key fields
    const keyField = item.episodeNumber !== undefined ? 'episodeNumber'
      : item.id !== undefined ? 'id'
      : item.name !== undefined ? 'name'
      : null;

    if (keyField) {
      const idx = result.findIndex(e => e[keyField] === item[keyField]);
      if (idx >= 0) {
        result[idx] = { ...result[idx], ...item };
      } else {
        result.push(item);
      }
    } else {
      result.push(item);
    }
  }

  return result;
}

function findRound(roundId: string): Round | undefined {
  // This will be called with arena context
  return undefined; // placeholder
}

// ============================================================================
// Core Fight Loop
// ============================================================================

/**
 * Execute one bout: build prompt → call LLM → parse result
 */
async function fight(
  arena: Arena,
  board: Board,
  config: EngineConfig
): Promise<BoutResult> {
  // 1. Build system prompt from arena + board
  const systemPrompt = buildSystemPrompt(arena, board);

  // 2. Build context (recent history + current state)
  let context = buildContext(board);

  // 3. RAG retrieval (if plugin provided)
  let retrievedContext: string[] = [];
  if (config.rag) {
    retrievedContext = await config.rag.retrieve(
      board.projectId,
      `${board.currentRound}: ${board.currentTopic}`,
      arena.plugins?.rag?.topK ?? 3
    );
    if (retrievedContext.length > 0) {
      context += `\n\n**检索到的相关原文片段 (RAG Context):**\n"""\n${retrievedContext.join('\n\n---\n\n')}\n"""`;
    }
  }

  // 4. Define response schema for structured output
  const responseSchema = buildResponseSchema();

  // 5. Call LLM
  const bout = await config.adapter.generate(
    systemPrompt,
    context,
    responseSchema,
    {
      model: arena.model,
      temperature: arena.temperature ?? 0.9,
    }
  );

  // 6. Attach metadata
  bout.roundId = board.currentRound;
  bout.boutIndex = board.boutCount;
  bout.timestamp = Date.now();
  bout.retrievedContext = retrievedContext;

  return bout;
}

/** Build the JSON response schema for LLM structured output */
function buildResponseSchema(): Record<string, any> {
  return {
    type: 'object',
    properties: {
      discussion: {
        type: 'array',
        description: 'Fighter exchanges in this bout',
        items: {
          type: 'object',
          properties: {
            characterId: { type: 'string' },
            text: { type: 'string' },
          },
          required: ['characterId', 'text'],
        },
      },
      storyBibleUpdate: {
        type: 'object',
        description: 'Structured update to Board.score from recorder. Only include changed fields.',
      },
      summary: {
        type: 'string',
        description: 'Referee summary of this bout.',
      },
      nextAgenda: {
        type: 'string',
        description: 'Next discussion topic, set by referee.',
      },
      isFinalConclusion: {
        type: 'boolean',
        description: 'True when current round is complete.',
      },
    },
    required: ['discussion', 'summary', 'nextAgenda', 'isFinalConclusion'],
  };
}

// ============================================================================
// Engine — Main Entry Point
// ============================================================================

export interface RunOptions {
  /** Initial topic / user brief */
  topic: string;

  /** Project ID */
  projectId?: string;

  /** Source text for RAG indexing */
  sourceText?: string;

  /** Resume from existing board */
  board?: Board;
}

/**
 * Run the DuiDa engine.
 *
 * This is the main entry point. It:
 * 1. Creates or resumes a Board
 * 2. Runs the fight loop until STOP
 * 3. Returns the final Board with all results
 */
export async function run(
  arena: Arena,
  config: EngineConfig,
  options: RunOptions
): Promise<Board> {
  // Initialize or resume board
  let board = options.board ?? createBoard(
    arena,
    options.projectId ?? `project-${Date.now()}`,
    options.topic
  );

  // Index source text for RAG (if provided)
  if (options.sourceText && config.rag) {
    await config.rag.ensureIndex(board.projectId, options.sourceText);
  }

  const maxBouts = config.maxTotalBouts ?? 200;

  // ========================================
  // THE CORE LOOP — three lines of logic
  // ========================================
  let bout: BoutResult;

  do {
    // Fight one bout
    bout = await fight(arena, board, config);

    // Apply result to board
    board = applyBout(board, bout);

    // Callback
    if (config.onBout) {
      await config.onBout(bout, board);
    }

    // Handle signals
    if (bout.signal === 'NEXT_ROUND') {
      const currentRound = arena.rounds.find(r => r.id === board.currentRound);
      if (currentRound?.next) {
        const prevRound = board.currentRound;
        board = { ...board, currentRound: currentRound.next };
        if (config.onRoundChange) {
          await config.onRoundChange(prevRound, currentRound.next, board);
        }
      } else {
        // No next round — we're done
        break;
      }
    }

    if (bout.signal === 'PAUSE') {
      if (config.onPause) {
        await config.onPause(bout, board);
      }
      if (config.getUserInput) {
        const userInput = await config.getUserInput();
        board = {
          ...board,
          currentTopic: userInput || board.currentTopic,
        };
      }
    }

    // Safety: delay between bouts
    if (bout.signal === 'CONTINUE' || bout.signal === 'NEXT_ROUND') {
      await sleep(config.boutDelay ?? 1500);
    }

    // Safety: max bouts
    if (board.boutCount >= maxBouts) {
      console.warn(`[DuiDa] Max bouts (${maxBouts}) reached, stopping.`);
      break;
    }

  } while (bout.signal !== 'STOP');

  return board;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
