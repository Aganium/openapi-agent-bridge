export interface BridgeConfig {
  specPath: string;
  apiKey: string;
  name: string;
  dnsServer: string;
  port: number;
  baseUrl?: string;
  authType?: 'bearer' | 'apikey' | 'oauth2' | 'none';
  authToken?: string;
  authHeader?: string;
  hotReload?: boolean;
}

export interface AgentCapability {
  name: string;
  method: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  httpMethod: string;
  httpPath: string;
}

export interface AgentCard {
  name: string;
  description: string;
  url: string;
  version: string;
  capabilities: Omit<AgentCapability, 'httpMethod' | 'httpPath'>[];
  authentication: {
    schemes: string[];
  };
}

export interface ParsedSpec {
  title: string;
  description: string;
  version: string;
  baseUrl: string;
  operations: OperationInfo[];
  securitySchemes: Record<string, SecurityScheme>;
}

export interface OperationInfo {
  operationId: string;
  method: string;
  path: string;
  summary: string;
  description: string;
  parameters: ParameterInfo[];
  requestBody?: SchemaInfo;
  responses: Record<string, SchemaInfo>;
  security: string[];
  tags: string[];
}

export interface ParameterInfo {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required: boolean;
  schema: Record<string, unknown>;
  description?: string;
}

export interface SchemaInfo {
  contentType: string;
  schema: Record<string, unknown>;
  description?: string;
}

export interface SecurityScheme {
  type: string;
  scheme?: string;
  name?: string;
  in?: string;
  flows?: Record<string, unknown>;
}
