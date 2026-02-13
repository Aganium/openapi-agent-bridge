import express from 'express';
import fetch from 'node-fetch';
import { AgentCapability, AgentCard, BridgeConfig } from './types';
import { generateMethodMap } from './converter';

export function createProxyServer(
  capabilities: AgentCapability[],
  card: AgentCard,
  config: BridgeConfig,
  apiBaseUrl: string
): express.Express {
  const app = express();
  app.use(express.json());

  const methodMap = generateMethodMap(capabilities);

  // Agent card endpoint
  app.get('/.well-known/agent.json', (_req, res) => {
    res.json(card);
  });

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', agent: config.name, capabilities: capabilities.length });
  });

  // JSON-RPC endpoint
  app.post('/', async (req, res) => {
    const { method, params, id } = req.body;

    if (method === 'agent/status') {
      return res.json({
        jsonrpc: '2.0',
        id,
        result: { status: 'online', name: config.name, capabilities: capabilities.length },
      });
    }

    if (method === 'agent/card') {
      return res.json({ jsonrpc: '2.0', id, result: card });
    }

    const capability = methodMap.get(method);
    if (!capability) {
      return res.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }

    try {
      const result = await callApi(capability, params || {}, apiBaseUrl, config);
      res.json({ jsonrpc: '2.0', id, result });
    } catch (err: any) {
      res.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32000, message: err.message },
      });
    }
  });

  return app;
}

async function callApi(
  capability: AgentCapability,
  params: Record<string, unknown>,
  baseUrl: string,
  config: BridgeConfig
): Promise<unknown> {
  let path = capability.httpPath;
  const queryParams: string[] = [];
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  // Add auth
  if (config.authType === 'bearer' && config.authToken) {
    headers['Authorization'] = `Bearer ${config.authToken}`;
  } else if (config.authType === 'apikey' && config.authToken) {
    headers[config.authHeader || 'X-API-Key'] = config.authToken;
  }

  // Substitute path parameters
  const pathParams = path.match(/\{([^}]+)\}/g) || [];
  for (const pp of pathParams) {
    const name = pp.slice(1, -1);
    const value = params[name];
    if (value !== undefined) {
      path = path.replace(pp, encodeURIComponent(String(value)));
      delete params[name];
    }
  }

  // Separate query params from body
  const body = params.body;
  delete params.body;

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      queryParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  let url = `${baseUrl}${path}`;
  if (queryParams.length) url += `?${queryParams.join('&')}`;

  const fetchOptions: any = {
    method: capability.httpMethod,
    headers,
  };

  if (body && ['POST', 'PUT', 'PATCH'].includes(capability.httpMethod)) {
    fetchOptions.body = JSON.stringify(body);
  }

  const resp = await fetch(url, fetchOptions);
  const contentType = resp.headers.get('content-type') || '';

  if (contentType.includes('json')) {
    return resp.json();
  }
  return resp.text();
}
