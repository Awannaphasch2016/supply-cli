# Supply CLI

Generate rich product/service context for sales and marketing delivery.

## Features

- 📦 Product positioning analysis
- 💰 Value proposition generation
- 🎯 Market fit assessment
- 🔄 Serverless function support
- 🤖 AI-powered content creation

## Installation

### Via OpenCLI (Recommended)

```bash
opencli install supply
```

### Manual Installation

```bash
git clone https://github.com/supply-cli
cd supply-cli
npm install
npm link
```

## Configuration

Set the following environment variables:

```bash
export OPENROUTER_API_KEY="your-openrouter-api-key"
export OPENROUTER_MODEL="openai/gpt-4o-mini"  # optional
```

## Usage

### Generate product context

```bash
# Basic generation
supply generate "AI-powered code review tool for developers"

# With category specification
supply generate "Eco-friendly water bottle" --category physical --industry consumer-goods

# Using serverless functions
supply generate "SaaS analytics platform" --function v1

# Output formats
supply generate "Mobile app" --format json --output ./product-context.json
```

### Advanced options

```bash
# Target market specification
supply generate "Enterprise CRM software" --target-market "mid-size companies" --category saas

# Template selection
supply generate "Digital course platform" --template digital --format markdown
```

## Serverless Functions

The CLI supports serverless generation functions:

- `--function v1` - Current generation implementation
- `--function v2` - Enhanced generation (coming soon)
- `--function openai` - OpenAI-specific generation
- `--function-url <url>` - Custom function endpoint
- `--local` - Force local generation

## Commands

| Command | Description |
|---------|-------------|
| `generate` | Generate comprehensive product context |
| `analyze` | Analyze existing product descriptions |

## Development

```bash
# Install dependencies
npm install

# Deploy serverless functions
cd lambda
npm install
npm run deploy

# Run tests
npm test
```

## License

MIT