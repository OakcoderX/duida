/**
 * DuiDa Core Types
 *
 * Three core abstractions:
 *   Arena (擂台) — who fights, what rules
 *   Board (白板) — current score, match history
 *   Bout  (回合) — one round of debate → result
 *
 * Mapping from AIKuaiDa:
 *   Character     → Fighter
 *   TeamType      → Arena (YAML config)
 *   AppPhase      → Round
 *   StoryBible    → Board.score (schema defined per template)
 *   ChatMessage   → Exchange
 *   AutonomousResponse → BoutResult
 */

// ============================================================================
// Fighter — 参赛选手
// ============================================================================

/** Fighter role in the Arena */
export type FighterRole =
  | 'referee'    // 裁判/主持人 — drives the discussion, sets agenda, signals
  | 'fighter'    // 选手 — has a stance, debates
  | 'recorder'   // 记录员 — extracts structured output to Board.score
  | 'judge';     // 评委 — evaluates, scores, critiques

/** When should this fighter speak? */
export type SpeakWhen =
  | 'always'                // every bout
  | 'when-relevant'         // AI decides based on topic
  | string;                 // custom condition (e.g. "话题涉及预算时")

export interface Fighter {
  id: string;
  name: string;
  role: FighterRole;
  stance: string;           // persona / system prompt for this fighter
  speakWhen: SpeakWhen;
  temperature?: number;     // 0.1 = strict, 0.9 = creative (default: 0.7)
  avatar?: string;          // emoji or URL
  bgColor?: string;         // for UI rendering
  textColor?: string;       // for UI rendering
}

// ============================================================================
// Round — 阶段
// ============================================================================

export interface Round {
  id: string;
  name: string;             // "总纲撰写" / "详纲撰写" / "评估"
  objective: string;        // what this round aims to achieve
  doneWhen: string;         // condition for completion (interpreted by referee)
  next?: string;            // next round ID (undefined = final round)
  maxBouts?: number;        // safety limit (default: 50)
}

// ============================================================================
// Arena — 擂台 (loaded from YAML)
// ============================================================================

export interface Arena {
  id: string;
  name: string;
  description?: string;
  version?: string;

  // Fighters
  fighters: Fighter[];
  referee: string;          // fighter ID of the referee
  recorder: string;         // fighter ID of the recorder

  // Rounds (stages)
  rounds: Round[];
  firstRound: string;       // starting round ID

  // LLM config
  model?: string;           // default model (e.g. "gemini-2.5-flash")
  temperature?: number;     // default temperature

  // Plugins
  plugins?: {
    rag?: {
      enabled: boolean;
      chunkSize?: number;
      topK?: number;
    };
  };
}

// ============================================================================
// Board — 白板 (discussion state)
// ============================================================================

export interface Board {
  /** Structured output — schema defined by template (e.g. StoryBible) */
  score: Record<string, any>;

  /** Discussion history */
  history: BoutResult[];

  /** Current state */
  currentRound: string;
  currentTopic: string;
  boutCount: number;

  /** Project metadata */
  projectId: string;
  createdAt: number;
  updatedAt: number;
}

// ============================================================================
// Bout — 回合 (one LLM call = one bout)
// ============================================================================

/** Signal from referee to control the loop */
export type Signal =
  | 'CONTINUE'      // keep going, same round
  | 'NEXT_ROUND'    // move to next round
  | 'PAUSE'         // wait for user input
  | 'STOP';         // all done

/** One fighter's speech in a bout */
export interface Exchange {
  fighterId: string;
  text: string;
}

/** Result of one bout (one LLM call) */
export interface BoutResult {
  /** All fighter exchanges in this bout */
  exchanges: Exchange[];

  /** Structured update to Board.score (from recorder) */
  scoreUpdate?: Record<string, any>;

  /** Referee's summary of this bout */
  refereeSummary: string;

  /** Next topic for discussion */
  nextTopic: string;

  /** Signal to control the loop */
  signal: Signal;

  /** Metadata */
  roundId: string;
  boutIndex: number;
  timestamp: number;

  /** RAG context used (if any) */
  retrievedContext?: string[];
}

// ============================================================================
// Engine — 引擎配置
// ============================================================================

export interface EngineConfig {
  /** LLM adapter to use */
  adapter: LLMAdapter;

  /** Delay between bouts in ms (default: 1500) */
  boutDelay?: number;

  /** Max total bouts across all rounds (safety limit, default: 200) */
  maxTotalBouts?: number;

  /** Callback: called after each bout */
  onBout?: (bout: BoutResult, board: Board) => void | Promise<void>;

  /** Callback: called when round changes */
  onRoundChange?: (fromRound: string, toRound: string, board: Board) => void | Promise<void>;

  /** Callback: called when paused (signal = PAUSE) */
  onPause?: (bout: BoutResult, board: Board) => void | Promise<void>;

  /** User input provider (for PAUSE signal) */
  getUserInput?: () => Promise<string>;

  /** RAG plugin */
  rag?: RAGPlugin;
}

// ============================================================================
// LLM Adapter — 模型适配器
// ============================================================================

/** Unified LLM call interface */
export interface LLMAdapter {
  name: string;

  /**
   * Generate a bout from the arena + board context.
   * One LLM call → multiple fighter exchanges + signals.
   */
  generate(
    systemPrompt: string,
    context: string,
    responseSchema: Record<string, any>,
    options?: {
      model?: string;
      temperature?: number;
    }
  ): Promise<BoutResult>;
}

// ============================================================================
// RAG Plugin — 检索增强
// ============================================================================

export interface RAGPlugin {
  /** Index source text (lazy, only on first call) */
  ensureIndex(projectId: string, text: string): Promise<void>;

  /** Retrieve relevant chunks for a query */
  retrieve(projectId: string, query: string, topK?: number): Promise<string[]>;
}

// ============================================================================
// Template — 场景模板
// ============================================================================

/** Board.score schema definition for a template */
export interface TemplateSchema {
  name: string;             // e.g. "StoryBible"
  description: string;
  fields: Record<string, {
    type: string;
    description: string;
    required?: boolean;
  }>;
}

// ============================================================================
// CLI Types
// ============================================================================

export interface CLIOptions {
  arena: string;            // path to arena YAML
  input?: string;           // path to input text file
  output?: string;          // path to output directory
  model?: string;           // override model
  verbose?: boolean;
}
