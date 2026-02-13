import { ParsedSpec, AgentCapability } from './types';

export function convertToCapabilities(spec: ParsedSpec): AgentCapability[] {
  return spec.operations.map((op) => {
    const inputProperties: Record<string, unknown> = {};
    const required: string[] = [];

    // Path and query parameters become input properties
    for (const param of op.parameters) {
      inputProperties[param.name] = {
        ...param.schema,
        description: param.description || `${param.in} parameter`,
      };
      if (param.required) required.push(param.name);
    }

    // Request body schema
    if (op.requestBody?.schema) {
      inputProperties['body'] = op.requestBody.schema;
    }

    const inputSchema: Record<string, unknown> = {
      type: 'object',
      properties: inputProperties,
    };
    if (required.length) inputSchema.required = required;

    // Output from first success response
    const successCode = Object.keys(op.responses).find((c) => c.startsWith('2')) || Object.keys(op.responses)[0];
    const outputSchema = successCode ? op.responses[successCode]?.schema || {} : {};

    // Generate readable method name
    const methodName = op.operationId
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');

    return {
      name: op.summary || methodName,
      method: methodName,
      description: op.description || op.summary || `${op.method} ${op.path}`,
      inputSchema,
      outputSchema,
      httpMethod: op.method,
      httpPath: op.path,
    };
  });
}

export function generateMethodMap(capabilities: AgentCapability[]): Map<string, AgentCapability> {
  const map = new Map<string, AgentCapability>();
  for (const cap of capabilities) {
    map.set(cap.method, cap);
  }
  return map;
}
