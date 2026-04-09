/**
 * LLM client for generating supply context
 */

import { execSync } from 'node:child_process';

let credentials = null;

/**
 * Get OpenRouter credentials from Doppler
 */
function getCredentials() {
  if (credentials) return credentials;

  try {
    const secretsOutput = execSync('doppler --project blog --config dev secrets --json', {
      encoding: 'utf-8'
    });

    const secrets = JSON.parse(secretsOutput);

    credentials = {
      apiKey: secrets.OPENROUTER_API_KEY?.computed || secrets.OPENROUTER_API_KEY,
      modelName: secrets.OPENROUTER_MODEL?.computed || secrets.OPENROUTER_MODEL || 'openai/gpt-4o-mini'
    };

    if (!credentials.apiKey) {
      throw new Error('OPENROUTER_API_KEY not found in Doppler secrets');
    }

    return credentials;
  } catch (error) {
    throw new Error('Could not retrieve OpenRouter credentials from Doppler');
  }
}

/**
 * Call LLM to generate supply context
 */
export async function generateSupplyContext(productDescription, systemPrompt) {
  const creds = getCredentials();
  const fetch = globalThis.fetch || (await import('node-fetch')).default;

  const messages = [
    {
      role: 'system',
      content: systemPrompt
    },
    {
      role: 'user',
      content: productDescription
    }
  ];

  const payload = {
    model: creds.modelName,
    messages: messages,
    temperature: 0.7,
    max_tokens: 2000
    // No response_format - allow natural text
  };

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${creds.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/supply-cli',
      'X-Title': 'Supply Context Generator'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

/**
 * Check if OpenRouter is configured
 */
export function isLLMConfigured() {
  try {
    const creds = getCredentials();
    return creds !== null && creds.apiKey !== undefined;
  } catch {
    return false;
  }
}