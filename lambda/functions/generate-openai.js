/**
 * Lambda function for supply context generation (OpenAI/GPT)
 * OpenAI-optimized implementation
 */

import fetch from 'node-fetch';

/**
 * Generate supply context using OpenAI API
 */
async function generateSupplyContextOpenAI(productDescription, systemPrompt) {
  const apiKey = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY or OPENROUTER_API_KEY environment variable not set');
  }

  // Use OpenAI directly if we have the key, otherwise use OpenRouter
  const isDirectOpenAI = process.env.OPENAI_API_KEY;

  let endpoint, headers, payload;

  if (isDirectOpenAI) {
    // Direct OpenAI API call
    endpoint = 'https://api.openai.com/v1/chat/completions';
    headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };
    payload = {
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: productDescription
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    };
  } else {
    // OpenRouter with GPT-4 model
    endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/supply-cli/lambda',
      'X-Title': 'Supply Context Generator (OpenAI)'
    };
    payload = {
      model: 'openai/gpt-4',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: productDescription
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

export const handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      },
      body: ''
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { productDescription, systemPrompt, options = {} } = body;

    if (!productDescription || !systemPrompt) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          status: 'error',
          error: 'productDescription and systemPrompt are required'
        })
      };
    }

    const context = await generateSupplyContextOpenAI(productDescription, systemPrompt);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        status: 'success',
        context: context,
        metadata: {
          version: 'openai',
          model: process.env.OPENAI_API_KEY ? 'gpt-4' : 'openai/gpt-4',
          provider: process.env.OPENAI_API_KEY ? 'openai' : 'openrouter',
          timestamp: new Date().toISOString(),
          functionVersion: process.env.FUNCTION_VERSION || 'openai'
        }
      })
    };

  } catch (error) {
    console.error('OpenAI Lambda function error:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        status: 'error',
        error: error.message,
        metadata: {
          version: 'openai',
          timestamp: new Date().toISOString()
        }
      })
    };
  }
};