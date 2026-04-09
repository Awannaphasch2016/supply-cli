/**
 * Lambda function for supply context generation (v1)
 * Extracted from supply-cli/src/lib/llm-client.mjs
 */

import fetch from 'node-fetch';

/**
 * Get credentials from environment variables
 */
function getCredentials() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const modelName = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY environment variable not set');
  }

  return { apiKey, modelName };
}

/**
 * Generate supply context using LLM
 */
async function generateSupplyContext(productDescription, systemPrompt) {
  const creds = getCredentials();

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
  };

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${creds.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://github.com/supply-cli/lambda',
      'X-Title': 'Supply Context Generator Lambda'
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
 * Lambda handler
 */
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
    // Parse request body
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (parseError) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          status: 'error',
          error: 'Invalid JSON in request body'
        })
      };
    }

    const { productDescription, systemPrompt, options = {} } = body;

    // Validate required fields
    if (!productDescription) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          status: 'error',
          error: 'productDescription is required'
        })
      };
    }

    if (!systemPrompt) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          status: 'error',
          error: 'systemPrompt is required'
        })
      };
    }

    // Generate context
    const context = await generateSupplyContext(productDescription, systemPrompt);

    // Return successful response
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
          version: 'v1',
          model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
          timestamp: new Date().toISOString(),
          functionVersion: process.env.FUNCTION_VERSION || 'v1'
        }
      })
    };

  } catch (error) {
    console.error('Lambda function error:', error);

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
          version: 'v1',
          timestamp: new Date().toISOString(),
          functionVersion: process.env.FUNCTION_VERSION || 'v1'
        }
      })
    };
  }
};