#!/usr/bin/env node

/**
 * DuiDa CLI
 *
 * Usage:
 *   duida fight --arena <path.yaml> [--input <text.txt>] [--model <model>] [--output <dir>]
 *   duida board --project <id>
 *   duida list-templates
 *
 * TODO: Implement in Phase 4
 */

import { Command } from 'commander';

const program = new Command();

program
  .name('duida')
  .description('DuiDa (对打) — Multi-role structured debate framework')
  .version('0.1.0');

program
  .command('fight')
  .description('Start a debate session with an Arena')
  .requiredOption('-a, --arena <path>', 'Path to Arena YAML config')
  .option('-i, --input <path>', 'Path to input text file (for RAG)')
  .option('-m, --model <model>', 'Override LLM model')
  .option('-o, --output <dir>', 'Output directory for results')
  .option('-t, --topic <topic>', 'Initial discussion topic')
  .option('-v, --verbose', 'Verbose output')
  .action(async (options) => {
    // TODO: Implement
    console.log('🥊 DuiDa Fight — Coming soon!');
    console.log('Arena:', options.arena);
    console.log('Input:', options.input ?? '(none)');
    console.log('Model:', options.model ?? '(default)');
  });

program
  .command('board')
  .description('View or export a Board (discussion state)')
  .requiredOption('-p, --project <id>', 'Project ID')
  .option('-f, --format <format>', 'Output format: json|markdown', 'json')
  .action(async (options) => {
    // TODO: Implement
    console.log('📋 DuiDa Board — Coming soon!');
  });

program
  .command('list-templates')
  .description('List available Arena templates')
  .action(async () => {
    // TODO: Scan templates/ directory
    console.log('📁 Available templates:');
    console.log('  screenwriting/short-drama      不挑活儿编剧室');
    console.log('  screenwriting/children-content  少儿内容编剧室');
    console.log('  screenwriting/romance-drama     花千树编剧室');
    console.log('  screenwriting/sci-fi            深空编剧室');
    console.log('  screenwriting/chinese-film      中国电影编剧室');
  });

program.parse();
