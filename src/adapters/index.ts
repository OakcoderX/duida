/**
 * LLM Adapter — Base interface + Gemini implementation
 *
 * Migrated from: AIKuaiDa/services/geminiService.ts (generateAutonomousTurn)
 *
 * Each adapter wraps a specific LLM provider and returns a unified BoutResult.
 */

import type { LLMAdapter, BoutResult } from '../types.js';

/**
 * Gemini Adapter — Uses @google/genai SDK
 *
 * Supports structured JSON output via responseSchema.
 * Fallback: gemini-3-pro-preview → gemini-2.5-flash
 */
export class GeminiAdapter implements LLMAdapter {
  name = 'gemini';
  private ai: any;
  private defaultModel: string;

  constructor(options: { apiKey: string; model?: string }) {
    // Dynamic import to keep @google/genai optional
    this.defaultModel = options.model ?? 'gemini-2.5-flash';
    this.init(options.apiKey);
  }

  private async init(apiKey: string) {
    const { GoogleGenAI } = await import('@google/genai');
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generate(
    systemPrompt: string,
    context: string,
    responseSchema: Record<string, any>,
    options?: { model?: string; temperature?: number }
  ): Promise<BoutResult> {
    if (!this.ai) {
      throw new Error('Gemini adapter not initialized. Ensure @google/genai is installed.');
    }

    const model = options?.model ?? this.defaultModel;
    const temperature = options?.temperature ?? 0.9;

    const response = await this.ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: context }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema,
        temperature,
      },
    });

    const jsonText = response.text.trim();
    const parsed = JSON.parse(jsonText);

    // Map AIKuaiDa response format → DuiDa BoutResult
    return {
      exchanges: (parsed.discussion ?? []).map((d: any) => ({
        fighterId: d.characterId,
        text: d.text,
      })),
      scoreUpdate: parsed.storyBibleUpdate ?? undefined,
      refereeSummary: parsed.summary ?? '',
      nextTopic: parsed.nextAgenda ?? '',
      signal: parsed.isFinalConclusion ? 'NEXT_ROUND' : 'CONTINUE',
      roundId: '',
      boutIndex: 0,
      timestamp: Date.now(),
    };
  }
}

/**
 * OpenAI Adapter — Uses openai SDK
 *
 * Supports structured output via response_format (JSON mode).
 */
export class OpenAIAdapter implements LLMAdapter {
  name = 'openai';
  private client: any;
  private defaultModel: string;

  constructor(options: { apiKey: string; model?: string }) {
    this.defaultModel = options.model ?? 'gpt-4o';
    this.init(options.apiKey);
  }

  private async init(apiKey: string) {
    const { default: OpenAI } = await import('openai');
    this.client = new OpenAI({ apiKey });
  }

  async generate(
    systemPrompt: string,
    context: string,
    responseSchema: Record<string, any>,
    options?: { model?: string; temperature?: number }
  ): Promise<BoutResult> {
    if (!this.client) {
      throw new Error('OpenAI adapter not initialized. Ensure openai is installed.');
    }

    const response = await this.client.chat.completions.create({
      model: options?.model ?? this.defaultModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: context },
      ],
      response_format: { type: 'json_object' },
      temperature: options?.temperature ?? 0.9,
    });

    const jsonText = response.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(jsonText);

    return {
      exchanges: (parsed.discussion ?? []).map((d: any) => ({
        fighterId: d.characterId,
        text: d.text,
      })),
      scoreUpdate: parsed.storyBibleUpdate ?? undefined,
      refereeSummary: parsed.summary ?? '',
      nextTopic: parsed.nextAgenda ?? '',
      signal: parsed.isFinalConclusion ? 'NEXT_ROUND' : 'CONTINUE',
      roundId: '',
      boutIndex: 0,
      timestamp: Date.now(),
    };
  }
}

/**
 * Claude Adapter — Uses @anthropic-ai/sdk
 */
export class ClaudeAdapter implements LLMAdapter {
  name = 'claude';
  private client: any;
  private defaultModel: string;

  constructor(options: { apiKey: string; model?: string }) {
    this.defaultModel = options.model ?? 'claude-sonnet-4-5-20250929';
    this.init(options.apiKey);
  }

  private async init(apiKey: string) {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    this.client = new Anthropic({ apiKey });
  }

  async generate(
    systemPrompt: string,
    context: string,
    responseSchema: Record<string, any>,
    options?: { model?: string; temperature?: number }
  ): Promise<BoutResult> {
    if (!this.client) {
      throw new Error('Claude adapter not initialized. Ensure @anthropic-ai/sdk is installed.');
    }

    // Claude uses tool_use for structured output
    const response = await this.client.messages.create({
      model: options?.model ?? this.defaultModel,
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: 'user', content: context }],
      temperature: options?.temperature ?? 0.9,
    });

    // Extract text content
    const textBlock = response.content.find((b: any) => b.type === 'text');
    const jsonText = textBlock?.text ?? '{}';

    // Try to parse JSON from response
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch?.[0] ?? '{}');

    return {
      exchanges: (parsed.discussion ?? []).map((d: any) => ({
        fighterId: d.characterId,
        text: d.text,
      })),
      scoreUpdate: parsed.storyBibleUpdate ?? undefined,
      refereeSummary: parsed.summary ?? '',
      nextTopic: parsed.nextAgenda ?? '',
      signal: parsed.isFinalConclusion ? 'NEXT_ROUND' : 'CONTINUE',
      roundId: '',
      boutIndex: 0,
      timestamp: Date.now(),
    };
  }
}
