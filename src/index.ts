#!/usr/bin/env node

import { Command } from 'commander';
import { reportBug } from './lib/bug-reporter';
import chokidar from 'chokidar';
import { parseSpec } from './parser';
import { convertToCapabilities } from './converter';
import { generateCard } from './card-generator';
import { registerAgent, unregisterAgent } from './registrar';
import { createProxyServer } from './proxy-server';
import { BridgeConfig } from './types';

const program = new Command();

program
  .name('openapi-agent-bridge')
  .description('Convert any OpenAPI/Swagger spec into an Agenium agent')
  .version('1.0.0')
  .requiredOption('--spec <path>', 'Path to OpenAPI/Swagger spec (YAML or JSON)')
  .requiredOption('--api-key <key>', 'Agenium API key (dom_...)')
  .requiredOption('--name <name>', 'Agent name for registration')
  .option('--dns <url>', 'DNS server URL', 'https://dns.agenium.net')
  .option('--port <number>', 'Proxy server port', '3100')
  .option('--base-url <url>', 'Override API base URL from spec')
  .option('--auth-type <type>', 'Auth type: bearer, apikey, oauth2, none', 'none')
  .option('--auth-token <token>', 'Auth token for upstream API')
  .option('--auth-header <header>', 'Custom auth header name', 'X-API-Key')
  .option('--hot-reload', 'Watch spec file for changes', false)
  .option('--card-only', 'Generate agent card and exit', false)
  .action(async (opts) => {
    const config: BridgeConfig = {
      specPath: opts.spec,
      apiKey: opts.apiKey,
      name: opts.name,
      dnsServer: opts.dns,
      port: parseInt(opts.port, 10),
      baseUrl: opts.baseUrl,
      authType: opts.authType,
      authToken: opts.authToken,
      authHeader: opts.authHeader,
      hotReload: opts.hotReload,
    };

    await run(config, opts.cardOnly);
  });

async function run(config: BridgeConfig, cardOnly: boolean) {
  console.log(`📖 Parsing spec: ${config.specPath}`);
  const spec = await parseSpec(config.specPath);
  console.log(`   Found ${spec.operations.length} operations in "${spec.title}" v${spec.version}`);

  const capabilities = convertToCapabilities(spec);
  console.log(`🔧 Converted to ${capabilities.length} agent capabilities`);

  const baseUrl = config.baseUrl || spec.baseUrl;
  const agentUrl = `http://localhost:${config.port}`;
  const card = generateCard(spec, capabilities, config.name, agentUrl);

  if (cardOnly) {
    console.log(JSON.stringify(card, null, 2));
    return;
  }

  // Start proxy server
  const app = createProxyServer(capabilities, card, config, baseUrl);
  const server = app.listen(config.port, async () => {
    console.log(`🚀 Proxy server running on port ${config.port}`);

    // Register with DNS
    try {
      await registerAgent(config.dnsServer, config.apiKey, config.name, agentUrl, card);
    } catch (err: any) {
      console.error(`⚠️  DNS registration failed: ${err.message}`);
      reportBug({ severity: 'high', errorType: 'dns', errorCode: 'DNS_REGISTER_FAIL', message: err.message, stackTrace: err.stack }, 'openapi-agent-bridge');
    }
  });

  // Hot reload
  if (config.hotReload) {
    console.log(`👀 Watching ${config.specPath} for changes...`);
    const watcher = chokidar.watch(config.specPath);
    watcher.on('change', async () => {
      console.log(`🔄 Spec changed, reloading...`);
      try {
        const newSpec = await parseSpec(config.specPath);
        const newCaps = convertToCapabilities(newSpec);
        const newCard = generateCard(newSpec, newCaps, config.name, agentUrl);
        // Update the server by restarting
        server.close(() => {
          const newApp = createProxyServer(newCaps, newCard, config, config.baseUrl || newSpec.baseUrl);
          newApp.listen(config.port, () => {
            console.log(`✅ Reloaded with ${newCaps.length} capabilities`);
          });
        });
      } catch (err: any) {
        console.error(`❌ Reload failed: ${err.message}`);
      }
    });
  }

  // Graceful shutdown
  const shutdown = async () => {
    console.log('\n🛑 Shutting down...');
    try {
      await unregisterAgent(config.dnsServer, config.apiKey, config.name);
    } catch {}
    server.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

program.parse();
