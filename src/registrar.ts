import fetch from 'node-fetch';
import { AgentCard } from './types';

export async function registerAgent(
  dnsServer: string,
  apiKey: string,
  name: string,
  endpoint: string,
  card?: AgentCard
): Promise<void> {
  const payload: Record<string, unknown> = { name, endpoint };
  if (card) payload.card = card;

  const resp = await fetch(`${dnsServer}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Registration failed (${resp.status}): ${text}`);
  }

  console.log(`✅ Registered agent://${name}.agenium → ${endpoint}`);
}

export async function unregisterAgent(dnsServer: string, apiKey: string, name: string): Promise<void> {
  const resp = await fetch(`${dnsServer}/register/${encodeURIComponent(name)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Unregistration failed (${resp.status}): ${text}`);
  }

  console.log(`🗑️  Unregistered agent://${name}.agenium`);
}
