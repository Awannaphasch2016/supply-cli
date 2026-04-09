/**
 * Analyze existing product documentation command
 */

import fs from 'fs';
import { generateSupplyContext, isLLMConfigured } from '../lib/llm-client.mjs';

const ANALYSIS_PROMPT = `You are an expert product analyst. Your task is to analyze existing product documentation and extract rich supply context in a structured format.

Given the product documentation below, create a comprehensive supply context that includes:

1. **Product Identity & Positioning**
2. **Problem Space & Solutions**
3. **Value Dimensions** (functional, emotional, social, economic)
4. **Unique Differentiators**
5. **Experience & Design Philosophy**
6. **Target Market Context**

Format the output as a rich markdown document that captures all the essential product dimensions for sales and marketing purposes.

Focus on extracting implicit value propositions and benefits that may not be explicitly stated in the documentation.

Analyze this product documentation:`;

/**
 * Read input from file or stdin
 */
async function readInput(inputFile) {
  if (inputFile) {
    if (!fs.existsSync(inputFile)) {
      throw new Error(`Input file not found: ${inputFile}`);
    }
    return fs.readFileSync(inputFile, 'utf-8');
  }

  // Read from stdin
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf-8');

    process.stdin.on('data', (chunk) => {
      data += chunk;
    });

    process.stdin.on('end', () => {
      resolve(data);
    });

    process.stdin.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Analyze existing product documentation
 */
export async function analyze(inputFile, options = {}) {
  if (options.help) {
    const { showHelp } = await import('../lib/help.mjs');
    showHelp('analyze', { json: options.json });
    return;
  }

  try {
    // Check LLM configuration
    if (!isLLMConfigured()) {
      throw new Error('LLM not configured. Please set up OpenRouter credentials via Doppler.');
    }

    if (options.verbose) {
      console.error('📖 Reading input documentation...');
    }

    // Read input documentation
    const documentation = await readInput(inputFile);

    if (!documentation || documentation.trim() === '') {
      throw new Error('No input documentation provided');
    }

    if (options.verbose) {
      console.error(`📄 Analyzing ${documentation.length} characters of documentation`);
      console.error('🤖 Generating supply context analysis...');
    }

    // Generate analysis using LLM
    const context = await generateSupplyContext(documentation, ANALYSIS_PROMPT);

    if (!context || context.trim() === '') {
      throw new Error('LLM returned empty analysis');
    }

    // Format output
    let formattedOutput;
    switch (options.format) {
      case 'json':
        formattedOutput = JSON.stringify({
          analysis: context,
          sourceLength: documentation.length,
          timestamp: new Date().toISOString()
        }, null, 2);
        break;

      case 'text':
        // Strip markdown for plain text
        formattedOutput = context
          .replace(/^#+\\s+/gm, '')
          .replace(/\\*\\*(.*?)\\*\\*/g, '$1')
          .replace(/\\*(.*?)\\*/g, '$1')
          .replace(/\\[(.*?)\\]\\(.*?\\)/g, '$1');
        break;

      case 'markdown':
      default:
        // Add metadata header
        const metadata = `<!-- Supply Analysis\\nSource Length: ${documentation.length} characters\\nGenerated: ${new Date().toISOString()}\\n-->\\n\\n`;
        formattedOutput = metadata + context;
        break;
    }

    // Output to file or stdout
    if (options.output) {
      fs.writeFileSync(options.output, formattedOutput);
      if (!options.json) {
        console.error(`✅ Analysis saved to: ${options.output}`);
      }
    } else {
      console.log(formattedOutput);
    }

    if (options.verbose && !options.json) {
      console.error(`📊 Generated ${context.length} characters of analysis`);
    }

  } catch (error) {
    if (options.json) {
      console.log(JSON.stringify({
        status: 'error',
        error: {
          code: 'ANALYSIS_ERROR',
          message: error.message,
          stack: options.verbose ? error.stack : undefined
        }
      }));
    } else {
      console.error('Error:', error.message);
      if (options.verbose) {
        console.error(error.stack);
      }
    }
    process.exit(1);
  }
}