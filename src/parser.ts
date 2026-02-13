import SwaggerParser from '@apidevtools/swagger-parser';
import { ParsedSpec, OperationInfo, ParameterInfo, SecurityScheme } from './types';

export async function parseSpec(specPath: string): Promise<ParsedSpec> {
  const api = await SwaggerParser.validate(specPath) as any;
  const isV2 = !!(api as any).swagger;

  const baseUrl = isV2
    ? `${(api.schemes?.[0] || 'https')}://${api.host || 'localhost'}${api.basePath || ''}`
    : api.servers?.[0]?.url || 'http://localhost';

  const operations: OperationInfo[] = [];
  const paths = api.paths || {};

  for (const [path, methods] of Object.entries(paths)) {
    for (const [method, op] of Object.entries(methods as Record<string, any>)) {
      if (['get', 'post', 'put', 'delete', 'patch'].indexOf(method) === -1) continue;

      const parameters: ParameterInfo[] = (op.parameters || []).map((p: any) => ({
        name: p.name,
        in: p.in,
        required: p.required || false,
        schema: p.schema || { type: p.type || 'string' },
        description: p.description,
      }));

      let requestBody: any = undefined;
      if (op.requestBody) {
        const content = op.requestBody.content || {};
        const ct = Object.keys(content)[0] || 'application/json';
        requestBody = {
          contentType: ct,
          schema: content[ct]?.schema || {},
          description: op.requestBody.description,
        };
      } else if (isV2 && op.parameters) {
        const bodyParam = op.parameters.find((p: any) => p.in === 'body');
        if (bodyParam) {
          requestBody = {
            contentType: 'application/json',
            schema: bodyParam.schema || {},
            description: bodyParam.description,
          };
        }
      }

      const responses: Record<string, any> = {};
      for (const [code, resp] of Object.entries((op.responses || {}) as Record<string, any>)) {
        if (resp.content) {
          const ct = Object.keys(resp.content)[0];
          responses[code] = { contentType: ct, schema: resp.content[ct]?.schema || {}, description: resp.description };
        } else if (resp.schema) {
          responses[code] = { contentType: 'application/json', schema: resp.schema, description: resp.description };
        }
      }

      const security = (op.security || api.security || [])
        .flatMap((s: any) => Object.keys(s));

      operations.push({
        operationId: op.operationId || `${method}_${path.replace(/[^a-zA-Z0-9]/g, '_')}`,
        method: method.toUpperCase(),
        path,
        summary: op.summary || '',
        description: op.description || op.summary || '',
        parameters,
        requestBody,
        responses,
        security,
        tags: op.tags || [],
      });
    }
  }

  const securitySchemes: Record<string, SecurityScheme> = {};
  const schemeDefs = isV2
    ? api.securityDefinitions || {}
    : api.components?.securitySchemes || {};

  for (const [name, scheme] of Object.entries(schemeDefs as Record<string, any>)) {
    securitySchemes[name] = {
      type: scheme.type,
      scheme: scheme.scheme,
      name: scheme.name,
      in: scheme.in,
      flows: scheme.flows,
    };
  }

  return {
    title: api.info?.title || 'Untitled API',
    description: api.info?.description || '',
    version: api.info?.version || '1.0.0',
    baseUrl,
    operations,
    securitySchemes,
  };
}
