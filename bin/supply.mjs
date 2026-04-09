#!/usr/bin/env node

import { parseArgs } from 'node:util';
import { showHelp } from '../src/lib/help.mjs';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    // Global options
    help: { type: 'boolean', short: 'h', default: false },
    json: { type: 'boolean', default: false },
    verbose: { type: 'boolean', short: 'v', default: false },

    // Generation options
    template: { type: 'string', short: 't' },
    output: { type: 'string', short: 'o' },
    format: { type: 'string', default: 'markdown' },

    // Supply-specific options
    category: { type: 'string' }, // saas, service, physical, digital
    industry: { type: 'string' },
    'target-market': { type: 'string' },

    // Serverless function options
    function: { type: 'string' }, // v1, v2, openai
    'function-url': { type: 'string' }, // custom function URL
    local: { type: 'boolean' }, // force local generation
  },
});

const [command, ...rest] = positionals;

// Show help if no command or help flag
if (values.help || !command) {
  showHelp(command, { json: values.json });
  process.exit(0);
}

try {
  if (command === 'generate') {
    const { generate } = await import('../src/commands/generate.mjs');
    const productDescription = rest[0];

    if (!productDescription) {
      if (values.json) {
        console.log(JSON.stringify({
          status: 'error',
          error: {
            code: 'MISSING_INPUT',
            message: 'Product description is required',
            usage: 'supply generate "product description" [options]'
          }
        }));
      } else {
        console.error('Error: Product description is required');
        console.error('Usage: supply generate "product description" [options]');
        console.error('Try: supply generate --help');
      }
      process.exit(1);
    }

    await generate(productDescription, {
      template: values.template,
      output: values.output,
      format: values.format,
      category: values.category,
      industry: values.industry,
      'target-market': values['target-market'],
      json: values.json,
      verbose: values.verbose,
      help: values.help,
      function: values.function,
      'function-url': values['function-url'],
      local: values.local
    });

  } else if (command === 'analyze') {
    const { analyze } = await import('../src/commands/analyze.mjs');
    const inputFile = rest[0];

    await analyze(inputFile, {
      output: values.output,
      format: values.format,
      json: values.json,
      verbose: values.verbose,
      help: values.help
    });

  } else {
    if (values.json) {
      console.log(JSON.stringify({
        status: 'error',
        error: {
          code: 'UNKNOWN_COMMAND',
          message: `Unknown command: ${command}`,
          available_commands: ['generate', 'analyze'],
          suggestion: 'Try: supply --help'
        }
      }));
    } else {
      console.error(`Error: Unknown command '${command}'`);
      console.error('Available commands: generate, analyze');
      console.error('Try: supply --help');
    }
    process.exit(1);
  }
} catch (error) {
  if (values.json) {
    console.log(JSON.stringify({
      status: 'error',
      error: {
        code: 'EXECUTION_ERROR',
        message: error.message,
        stack: values.verbose ? error.stack : undefined
      }
    }));
  } else {
    console.error('Error:', error.message);
    if (values.verbose) {
      console.error(error.stack);
    }
  }
  process.exit(1);
}