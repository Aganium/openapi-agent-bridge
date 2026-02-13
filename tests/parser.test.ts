import { parseSpec } from '../src/parser';
import * as path from 'path';

describe('parseSpec', () => {
  it('should parse petstore OpenAPI 3.x spec', async () => {
    const spec = await parseSpec(path.join(__dirname, '..', 'examples', 'petstore.yaml'));
    expect(spec.title).toBe('Petstore');
    expect(spec.operations.length).toBeGreaterThan(0);
    expect(spec.version).toBeDefined();
  });

  it('should extract operations with correct methods', async () => {
    const spec = await parseSpec(path.join(__dirname, '..', 'examples', 'petstore.yaml'));
    const getPets = spec.operations.find((op) => op.path === '/pets' && op.method === 'GET');
    expect(getPets).toBeDefined();
    expect(getPets!.operationId).toBe('listPets');
  });

  it('should extract parameters', async () => {
    const spec = await parseSpec(path.join(__dirname, '..', 'examples', 'petstore.yaml'));
    const getPets = spec.operations.find((op) => op.operationId === 'listPets');
    expect(getPets!.parameters.length).toBeGreaterThan(0);
  });
});
