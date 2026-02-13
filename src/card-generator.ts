import { AgentCard, AgentCapability, ParsedSpec } from './types';

export function generateCard(
  spec: ParsedSpec,
  capabilities: AgentCapability[],
  name: string,
  url: string
): AgentCard {
  const schemes = Object.values(spec.securitySchemes).map((s) => {
    if (s.type === 'http' && s.scheme === 'bearer') return 'bearer';
    if (s.type === 'apiKey') return 'apikey';
    if (s.type === 'oauth2') return 'oauth2';
    return s.type;
  });

  return {
    name,
    description: spec.description || `Agent bridge for ${spec.title}`,
    url,
    version: spec.version,
    capabilities: capabilities.map(({ httpMethod, httpPath, ...rest }) => rest),
    authentication: {
      schemes: schemes.length ? schemes : ['none'],
    },
  };
}
