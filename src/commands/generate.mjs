/**
 * Generate supply context command
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSupplyContext, isLLMConfigured } from '../lib/llm-client.mjs';
import { generateSupplyContextServerless } from '../lib/serverless-client.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Load system prompt template
 */
function loadPromptTemplate(templateName = 'generic') {
  const templatePath = path.join(__dirname, '..', 'templates', 'prompts', `${templateName}.md`);

  if (!fs.existsSync(templatePath)) {
    // Fallback to generic template
    const genericPath = path.join(__dirname, '..', 'templates', 'prompts', 'generic.md');
    if (!fs.existsSync(genericPath)) {
      throw new Error(`Template not found: ${templateName}, and generic template is missing`);
    }
    return fs.readFileSync(genericPath, 'utf-8');
  }

  return fs.readFileSync(templatePath, 'utf-8');
}

/**
 * Format output based on format option
 */
function formatOutput(content, format, metadata = {}) {
  switch (format) {
    case 'json':
      return JSON.stringify({
        content,
        metadata,
        timestamp: new Date().toISOString()
      }, null, 2);

    case 'text':
      // Strip markdown formatting for plain text
      return content
        .replace(/^#+\\s+/gm, '') // Remove headings
        .replace(/\\*\\*(.*?)\\*\\*/g, '$1') // Remove bold
        .replace(/\\*(.*?)\\*/g, '$1') // Remove italic
        .replace(/\\[(.*?)\\]\\(.*?\\)/g, '$1'); // Remove links

    case 'markdown':
    default:
      return content;
  }
}

/**
 * Add metadata header to content
 */
function addMetadata(content, options) {
  const metadata = [];

  if (options.category) metadata.push(`Category: ${options.category}`);
  if (options.industry) metadata.push(`Industry: ${options.industry}`);
  if (options['target-market']) metadata.push(`Target Market: ${options['target-market']}`);

  metadata.push(`Generated: ${new Date().toISOString()}`);
  metadata.push(`Template: ${options.template || 'generic'}`);

  if (metadata.length > 0) {
    const metadataBlock = '<!-- Supply Context Metadata\\n' +
      metadata.map(m => `${m}`).join('\\n') +
      '\\n-->\\n\\n';
    return metadataBlock + content;
  }

  return content;
}

/**
 * Generate supply context from product description
 */
export async function generate(productDescription, options = {}) {
  if (options.help) {
    const { showHelp } = await import('../lib/help.mjs');
    showHelp('generate', { json: options.json });
    return;
  }

  try {
    // Determine if using serverless functions
    const useServerless = !options.local && (options.function || options['function-url']);

    // Check configuration based on mode
    if (!useServerless && !isLLMConfigured()) {
      throw new Error('LLM not configured. Please set up OpenRouter credentials via Doppler, or use --function to use serverless functions.');
    }

    // Determine template to use
    let template = options.template || 'generic';

    // Auto-detect template from category if not specified
    if (!options.template && options.category) {
      const categoryTemplateMap = {
        'saas': 'saas',
        'software': 'saas',
        'service': 'service',
        'physical': 'physical',
        'digital': 'digital'
      };
      template = categoryTemplateMap[options.category.toLowerCase()] || 'generic';
    }

    if (options.verbose) {
      console.error(`🔧 Using template: ${template}`);
      console.error(`📝 Product: ${productDescription.substring(0, 50)}...`);
      console.error(`⚡ Mode: ${useServerless ? `serverless (${options.function || 'custom'})` : 'local'}`);
    }

    // Load system prompt
    const systemPrompt = loadPromptTemplate(template);

    // Generate context using LLM
    if (options.verbose) {
      console.error('🤖 Generating context with LLM...');
    }

    let context;
    if (useServerless) {
      context = await generateSupplyContextServerless(productDescription, systemPrompt, options);
    } else {
      context = await generateSupplyContext(productDescription, systemPrompt);
    }

    if (!context || context.trim() === '') {
      throw new Error('LLM returned empty context');
    }

    // Add metadata if markdown format
    let finalContent = context;
    if (options.format !== 'text' && options.format !== 'json') {
      finalContent = addMetadata(context, { ...options, template });
    }

    // Format output
    const formattedOutput = formatOutput(finalContent, options.format, {
      productDescription,
      template,
      category: options.category,
      industry: options.industry,
      targetMarket: options['target-market']
    });

    // Output to file or stdout
    if (options.output) {
      // Ensure output directory exists
      const outputDir = path.dirname(options.output);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      fs.writeFileSync(options.output, formattedOutput);

      if (!options.json) {
        console.error(`✅ Supply context saved to: ${options.output}`);
      }
    } else {
      console.log(formattedOutput);
    }

    if (options.verbose && !options.json) {
      console.error(`📊 Generated ${context.length} characters of context`);
      console.error(`⏱️  Template: ${template}`);
    }

  } catch (error) {
    if (options.json) {
      console.log(JSON.stringify({
        status: 'error',
        error: {
          code: 'GENERATION_ERROR',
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