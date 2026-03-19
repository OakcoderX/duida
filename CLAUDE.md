# CLAUDE.md — DuiDa Project Guide

## What is DuiDa?

DuiDa (对打) is a multi-role structured debate framework for AI agents.
One LLM call generates multiple fighter exchanges → signal-driven auto-loop → structured output.

**Tagline:** "Where AI agents debate, so you don't have to."
**Positioning:** CrewAI lets agents do things. DuiDa lets agents think things.

## Core Architecture

Three abstractions:

```
Arena (擂台) — who fights, what rules (loaded from YAML)
Board (白板) — current score + match history (JSON state)
Bout  (回合) — one LLM call = one round of debate → BoutResult
```

Core loop (three lines):

```typescript
do {
  bout = await fight(arena, board);    // one LLM call
  board = applyBout(board, bout);      // update state
} while (bout.signal !== 'STOP');      // referee controls
```

## Signal System

- `CONTINUE` — keep debating, same round
- `NEXT_ROUND` — move to next stage (e.g. synopsis → detailed outline)
- `PAUSE` — wait for user input
- `STOP` — all done

Signals come from the **referee** fighter (defined in Arena YAML).

## Key Design Decisions

1. **Single LLM call, multiple roles** — NOT independent agents. One call generates all fighter exchanges. Saves tokens, reduces latency. Trade-off: less "independent thinking" per role.
2. **YAML-driven** — Arena configs are YAML files. No code needed to create a new debate scenario.
3. **CLI-first** — Core engine is a TypeScript library + CLI. Web UI is optional.
4. **Recorder pattern** — One fighter (role: recorder) is responsible for extracting structured output into `Board.score`. This is the bridge between free-form discussion and structured data.

## File Structure

```
src/
├── types.ts          # All type definitions (Arena/Board/Bout/Fighter/Round/Signal)
├── engine.ts         # Core fight loop + board operations
├── prompt.ts         # System prompt builder (Arena+Board → prompt string)
├── arena.ts          # YAML loader → Arena object
├── adapters/
│   └── index.ts      # LLM adapters (Gemini/OpenAI/Claude)
├── plugins/
│   └── rag.ts        # RAG plugin (optional, for text retrieval)
├── cli/
│   └── index.ts      # CLI entry point
└── index.ts          # Public API exports

templates/
└── screenwriting/    # First scenario: screenwriting room
    ├── short-drama.yaml
    ├── children-content.yaml
    ├── romance-drama.yaml
    ├── sci-fi.yaml
    └── chinese-film.yaml
```

## Origin: AIKuaiDa

DuiDa is abstracted from AIKuaiDa (AI快打编剧室), a screenwriting tool.

Migration mapping:
- `constants.ts` (5 team definitions) → `templates/screenwriting/*.yaml`
- `geminiService.ts` (generateAutonomousTurn) → `engine.ts` (fight) + `prompt.ts` + `adapters/`
- `App.tsx` (autopilot useEffect loop) → `engine.ts` (run loop)
- `types.ts` (StoryBible) → `Board.score` (schema per template)
- `Character` → `Fighter`
- `AppPhase` → `Round`
- `ChatMessage` → `Exchange`
- `AutonomousResponse` → `BoutResult`

## LLM Response Format

Every bout expects this JSON from the LLM:

```json
{
  "discussion": [
    { "characterId": "writer-wang", "text": "我认为..." },
    { "characterId": "writer-zhao", "text": "不对，应该..." },
    { "characterId": "writer-zhang", "text": "【编剧手册更新】..." }
  ],
  "storyBibleUpdate": {
    "newOrUpdatedEpisodes": [{ "episodeNumber": 1, "synopsis": "..." }]
  },
  "summary": "本轮讨论确定了...",
  "nextAgenda": "下一步讨论第2集的...",
  "isFinalConclusion": false
}
```

The `storyBibleUpdate` field maps to `BoutResult.scoreUpdate` → merged into `Board.score`.

## Development Phases

1. **Phase 1 (current):** Core engine — types, engine, prompt, arena loader
2. **Phase 2:** LLM adapters — Gemini (primary), OpenAI, Claude
3. **Phase 3:** Screenwriting templates — migrate 5 YAML configs from AIKuaiDa
4. **Phase 4:** CLI — `duida fight --arena xxx.yaml --input xxx.txt`
5. **Phase 5:** Docs + publish

## Tech Stack

- TypeScript (ESM)
- Node.js ≥ 18
- YAML for config
- Optional: @google/genai, openai, @anthropic-ai/sdk

## Commands

```bash
npm run build    # TypeScript → dist/
npm run dev      # Watch mode
npm test         # Vitest
duida fight --arena templates/screenwriting/short-drama.yaml --input novel.txt
```
