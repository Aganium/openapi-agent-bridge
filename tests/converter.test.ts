import { convertToCapabilities } from '../src/converter';
import { ParsedSpec } from '../src/types';

describe('convertToCapabilities', () => {
  const mockSpec: ParsedSpec = {
    title: 'Test API',
    description: 'A test API',
    version: '1.0.0',
    baseUrl: 'http://localhost:8080',
    operations: [
      {
        operationId: 'getUsers',
        method: 'GET',
        path: '/users',
        summary: 'List users',
        description: 'Get all users',
        parameters: [
          { name: 'limit', in: 'query', required: false, schema: { type: 'integer' } },
        ],
        responses: {
          '200': { contentType: 'application/json', schema: { type: 'array' } },
        },
        security: [],
        tags: ['users'],
      },
      {
        operationId: 'createUser',
        method: 'POST',
        path: '/users',
        summary: 'Create user',
        description: 'Create a new user',
        parameters: [],
        requestBody: {
          contentType: 'application/json',
          schema: { type: 'object', properties: { name: { type: 'string' } } },
        },
        responses: {
          '201': { contentType: 'application/json', schema: { type: 'object' } },
        },
        security: ['bearerAuth'],
        tags: ['users'],
      },
    ],
    securitySchemes: {},
  };

  it('should convert operations to capabilities', () => {
    const caps = convertToCapabilities(mockSpec);
    expect(caps).toHaveLength(2);
  });

  it('should preserve method names from operationId', () => {
    const caps = convertToCapabilities(mockSpec);
    expect(caps[0].method).toBe('getUsers');
    expect(caps[1].method).toBe('createUser');
  });

  it('should include parameters in input schema', () => {
    const caps = convertToCapabilities(mockSpec);
    const getUsersCap = caps[0];
    expect((getUsersCap.inputSchema as any).properties.limit).toBeDefined();
  });

  it('should include request body in input schema', () => {
    const caps = convertToCapabilities(mockSpec);
    const createUserCap = caps[1];
    expect((createUserCap.inputSchema as any).properties.body).toBeDefined();
  });

  it('should preserve HTTP method info', () => {
    const caps = convertToCapabilities(mockSpec);
    expect(caps[0].httpMethod).toBe('GET');
    expect(caps[1].httpMethod).toBe('POST');
  });
});
