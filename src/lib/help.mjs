/**
 * Help system for Supply CLI
 */

const HELP_CONTENT = {
  main: {
    title: "Supply CLI - Product Context Generator",
    description: "Generate rich textual context about products for sales and marketing",
    usage: "supply <command> [options]",
    commands: {
      generate: "Generate rich product context from description",
      analyze: "Analyze existing product documentation"
    },
    examples: [
      'supply generate "AI writing assistant for marketers"',
      'supply generate "CRM software" --category saas --industry tech',
      'supply generate "project management tool" --template saas --output product.md',
      'supply analyze existing-product-doc.md'
    ]
  },

  generate: {
    title: "Generate Product Context",
    description: "Transform a product description into rich contextual narrative",
    usage: "supply generate <product-description> [options]",
    options: {
      "--template <type>": "Use specific template (saas, service, physical, digital)",
      "--category <cat>": "Product category for context optimization",
      "--industry <ind>": "Target industry context",
      "--target-market <market>": "Primary target market",
      "--output <path>": "Output file path (default: stdout)",
      "--format <fmt>": "Output format: markdown, text, json (default: markdown)",
      "--json": "JSON output for programmatic use",
      "--verbose": "Show detailed generation process"
    },
    examples: [
      'supply generate "email marketing platform"',
      'supply generate "fitness tracking app" --template digital --category mobile',
      'supply generate "consulting service" --template service --industry finance',
      'supply generate "SaaS tool" --target-market "enterprise" --output product-context.md'
    ]
  },

  analyze: {
    title: "Analyze Product Documentation",
    description: "Extract product properties from existing documentation",
    usage: "supply analyze <input-file> [options]",
    options: {
      "--output <path>": "Output file path (default: stdout)",
      "--format <fmt>": "Output format: markdown, text, json (default: markdown)",
      "--json": "JSON output for programmatic use"
    },
    examples: [
      'supply analyze product-spec.md',
      'supply analyze website-copy.txt --output analyzed-context.md',
      'cat product-docs.md | supply analyze --json'
    ]
  }
};

export function showHelp(command = null, options = {}) {
  const { json = false } = options;

  if (!command) {
    if (json) {
      console.log(JSON.stringify(HELP_CONTENT.main, null, 2));
    } else {
      showMainHelp();
    }
    return;
  }

  if (HELP_CONTENT[command]) {
    if (json) {
      console.log(JSON.stringify(HELP_CONTENT[command], null, 2));
    } else {
      showCommandHelp(command);
    }
  } else {
    console.error(`No help available for command: ${command}`);
    process.exit(1);
  }
}

function showMainHelp() {
  const help = HELP_CONTENT.main;

  console.log(`\\n📦 ${help.title}`);
  console.log(`${help.description}\\n`);

  console.log(`Usage: ${help.usage}\\n`);

  console.log('Commands:');
  for (const [cmd, desc] of Object.entries(help.commands)) {
    console.log(`  ${cmd.padEnd(10)} ${desc}`);
  }
  console.log();

  console.log('Examples:');
  for (const example of help.examples) {
    console.log(`  ${example}`);
  }
  console.log();

  console.log('For command-specific help:');
  console.log('  supply <command> --help');
  console.log();
}

function showCommandHelp(command) {
  const help = HELP_CONTENT[command];

  console.log(`\\n📦 ${help.title}`);
  console.log(`${help.description}\\n`);

  console.log(`Usage: ${help.usage}\\n`);

  if (help.options) {
    console.log('Options:');
    for (const [option, desc] of Object.entries(help.options)) {
      console.log(`  ${option.padEnd(25)} ${desc}`);
    }
    console.log();
  }

  console.log('Examples:');
  for (const example of help.examples) {
    console.log(`  ${example}`);
  }
  console.log();
}