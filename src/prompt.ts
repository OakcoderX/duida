/**
 * Prompt Builder — Constructs system prompts from Arena + Board
 *
 * Migrated from: AIKuaiDa/services/geminiService.ts (generateSystemPrompt + buildContents)
 *
 * The key insight: one LLM call generates ALL fighter exchanges.
 * The system prompt tells the LLM "you are a coordinator managing these fighters".
 */

import type { Arena, Board, Fighter, Round } from './types.js';

// ============================================================================
// System Prompt
// ============================================================================

/**
 * Build the system prompt that instructs the LLM to simulate all fighters.
 *
 * Structure:
 * 1. Coordinator role
 * 2. Fighter descriptions (id, name, role, stance)
 * 3. Current round objective
 * 4. Board.score context (what's been decided so far)
 * 5. Rules (recorder must output scoreUpdate, referee must set signal)
 */
export function buildSystemPrompt(arena: Arena, board: Board): string {
  const fighterDescriptions = arena.fighters
    .map(f => `- ${f.name} (id: ${f.id}, role: ${f.role}): ${f.stance}`)
    .join('\n');

  const currentRound = arena.rounds.find(r => r.id === board.currentRound);
  const roundInstruction = currentRound
    ? `**当前阶段: ${currentRound.name}**\n**目标:** ${currentRound.objective}\n**完成条件:** ${currentRound.doneWhen}`
    : '请根据当前议程进行讨论。';

  const scoreContext = Object.keys(board.score).length > 0
    ? `**白板记录 (Board.score — 目前已做的关键决定):**\n\`\`\`json\n${JSON.stringify(board.score, null, 2)}\n\`\`\``
    : '**白板记录:** (空白，尚未开始记录)';

  const recorder = arena.fighters.find(f => f.id === arena.recorder);
  const recorderName = recorder?.name ?? '记录员';

  return `
你是一位专业的AI协调员，负责管理一场结构化的多角色讨论。

**参与者:**
${fighterDescriptions}

**用户角色:**
用户是讨论的发起者和最终决策者。他们的输入启动并指导整体方向。

${roundInstruction}

${scoreContext}

**当前讨论议题:**
"${board.currentTopic}"

**你的指令:**
1. **遵循流程:** 严格遵循当前阶段指令。裁判（${arena.fighters.find(f => f.id === arena.referee)?.name}）负责推进流程。
2. **生成回应:** 为当前议题创造一场真实的、多角色的讨论。每个角色必须保持自己的立场和风格。
3. **记录员协作 (铁律):** ${recorderName}在收到记录指令后，**必须**在顶层的 \`storyBibleUpdate\` 字段中提供结构化的JSON更新。如果发言说要更新但没有提供数据，视为严重违反指令。
4. **裁判职责:** 裁判必须在每轮结束时提供 \`summary\`、\`nextAgenda\` 和 \`isFinalConclusion\`。当阶段完成条件满足时，设置 \`isFinalConclusion\` 为 true。
5. **JSON输出:** 回应必须是与所提供Schema匹配的有效JSON对象。
`.trim();
}

// ============================================================================
// Context Builder
// ============================================================================

const MAX_HISTORY_CHARS = 12000;

/**
 * Build context string from board history (recent exchanges).
 *
 * Migrated from: AIKuaiDa buildContents() — uses char limit instead of fixed message count.
 */
export function buildContext(board: Board): string {
  if (board.history.length === 0) {
    return '这是讨论的开始。请根据议题开始第一轮讨论。';
  }

  // Take recent bouts, respecting char limit
  const recentExchanges: string[] = [];
  let charCount = 0;

  for (let i = board.history.length - 1; i >= 0; i--) {
    const bout = board.history[i];
    const boutText = bout.exchanges
      .map(e => `[${e.fighterId}]: ${e.text}`)
      .join('\n\n');

    const fullText = `--- 第${bout.boutIndex + 1}回合 ---\n${boutText}\n[裁判总结]: ${bout.refereeSummary}`;

    if (charCount + fullText.length > MAX_HISTORY_CHARS) break;

    recentExchanges.unshift(fullText);
    charCount += fullText.length;
  }

  return `这是最近的讨论历史。请根据系统指令继续讨论。\n\n${recentExchanges.join('\n\n')}`;
}
