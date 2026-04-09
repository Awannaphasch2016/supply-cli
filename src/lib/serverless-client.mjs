/**
 * Serverless client for supply context generation
 * Handles HTTP calls to deployed Lambda functions
 */

import fetch from 'node-fetch';

/**
 * Get function URL based on function type
 */
function getFunctionUrl(functionType, customUrl) {
  if (customUrl) {
    return customUrl;
  }

  const baseUrl = process.env.SUPPLY_FUNCTION_BASE_URL || 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com';

  switch (functionType) {
    case 'v1':
      return `${baseUrl}/supply/generate/v1`;
    case 'v2':
      return `${baseUrl}/supply/generate/v2`;
    case 'openai':
      return `${baseUrl}/supply/generate/openai`;
    default:
      throw new Error(`Unknown function type: ${functionType}. Available types: v1, v2, openai`);
  }
}

/**
 * Generate supply context using serverless function
 */
export async function generateSupplyContextServerless(productDescription, systemPrompt, options = {}) {
  const functionType = options.function || 'v1';
  const functionUrl = getFunctionUrl(functionType, options['function-url']);

  const payload = {
    productDescription,
    systemPrompt,
    options
  };

  try {
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Serverless function error (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    if (data.status !== 'success') {
      throw new Error(`Function returned error: ${data.error}`);
    }

    return data.context;

  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.message.includes('fetch')) {
      throw new Error(`Cannot connect to serverless function at ${functionUrl}. Make sure the function is deployed and the URL is correct.`);
    }
    throw error;
  }
}