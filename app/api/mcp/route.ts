import { changes, validCursor } from '../../../lib/changes';
import { siteOrigin, visible } from '../../../lib/site.mjs';
import { publicRecord, search, credibility } from '../../../lib/records';
import { publishedGuidance, publishedChecklists } from '../../../lib/education';
export const dynamic = 'force-dynamic';
const tools = [
  {
    name: 'search_approved_guides',
    description:
      'Search independently approved educational guides, not laboratory findings.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string' }, slug: { type: 'string' },
        category: { type: 'string' }, country: { type: 'string', pattern: '^[A-Za-z]{2}$' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_approved_checklists',
    description: 'Find translated buyer checklists with current source and translation approvals.',
    inputSchema: {
      type: 'object',
      properties: { q: { type: 'string' }, locale: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'get_changes',
    description: 'Get public corrections and withdrawals. Remove withdrawn record IDs. Pass nextBefore as before for older notices.',
    inputSchema: {
      type: 'object',
      properties: { before: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' } },
      additionalProperties: false,
    },
  },
  {
    name: 'search_records',
    description:
      'Find published research records only. Missing evidence is not a negative finding.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string' },
        kind: { type: 'string' },
        country: { type: 'string' },
        category: { type: 'string' },
        after: { type: 'string', pattern: '^[0-9]{1,19}$' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_record',
    description:
      'Read a published record, affiliation and evidence references.',
    inputSchema: {
      type: 'object',
      properties: { kind: { type: 'string' }, slug: { type: 'string' } },
      required: ['kind', 'slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_company_credibility',
    description:
      'Retrieve a published FRL assessment or explicit not-rated status.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string' } },
      required: ['slug'],
      additionalProperties: false,
    },
  },
].map((t) => ({
  ...t,
  outputSchema: {
    type: 'object',
    required: ['data'],
    properties: {
      data: t.name.startsWith('search_')
        ? { type: 'array', items: { type: 'object' } }
        : { type: ['object', 'null'] },
      nextAfter: { type: ['string', 'null'] },
    },
  },
}));
const versions = ['2025-03-26', '2025-06-18', '2025-11-25'];
const result = (id: unknown, value: unknown) =>
  Response.json({ jsonrpc: '2.0', id, result: value });
const error = (id: unknown, code: number, message: string) =>
  Response.json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
export async function GET() {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}
export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && origin !== siteOrigin)
    return new Response(null, { status: 403 });
  if (!req.headers.get('content-type')?.includes('application/json'))
    return new Response(null, { status: 415 });
  const raw = await req.text();
  if (raw.length > 16000) return new Response(null, { status: 413 });
  let m: any;
  try {
    m = JSON.parse(raw);
  } catch {
    return error(null, -32700, 'Parse error');
  }
  if (
    !m ||
    Array.isArray(m) ||
    m.jsonrpc !== '2.0' ||
    typeof m.method !== 'string'
  )
    return error(null, -32600, 'Invalid request');
  if (m.id === undefined) return new Response(null, { status: 202 });
  if (m.method === 'initialize') {
    const v = m.params?.protocolVersion;
    return result(m.id, {
      protocolVersion: versions.includes(v) ? v : versions[2],
      capabilities: { tools: {} },
      serverInfo: { name: 'fragrance-review-lab', version: '0.1.0' },
    });
  }
  if (m.method === 'ping') return result(m.id, {});
  if (m.method === 'tools/list') return result(m.id, { tools });
  if (m.method !== 'tools/call') return error(m.id, -32601, 'Method not found');
  const name = m.params?.name,
    args = m.params?.arguments ?? {};
  if (
    !tools.some((t) => t.name === name) ||
    typeof args !== 'object' ||
    args === null ||
    Array.isArray(args)
  )
    return error(m.id, -32602, 'Invalid tool');
  const s = (k: string) =>
    typeof args[k] === 'string' ? args[k].slice(0, 100) : '';
  const t = tools.find((x) => x.name === name)!;
  if (
    Object.entries(args).some(
      ([k, v]) =>
        !Object.hasOwn(t.inputSchema.properties, k) ||
        typeof v !== 'string' ||
        v.length > 100,
    )
  )
    return error(m.id, -32602, 'Invalid arguments');
  try {
    if (!visible()) throw Error('Paused');
    let data: any,
      nextAfter: string | null = null;
    if (name === 'search_approved_guides') {
      if ('country' in args && !/^[a-z]{2}$/i.test(s('country')))
        return error(m.id, -32602, 'Expected a two-letter country code');
      data = await publishedGuidance(s('q'), s('category'), s('country'), s('slug'));
    } else if (name === 'search_approved_checklists') {
      data = await publishedChecklists(s('locale'), s('q'));
    } else if (name === 'get_changes') {
      if (Object.hasOwn(args, 'before') && !validCursor(args.before))
        return error(m.id, -32602, 'Invalid cursor');
      data = await changes(args.before);
    } else if (name === 'search_records') {
      if (
        s('after') &&
        (!/^[0-9]{1,19}$/.test(s('after')) ||
          BigInt(s('after')) > 9223372036854775807n)
      )
        return error(m.id, -32602, 'Invalid cursor');
      const page = await search({
        kind: s('kind'),
        q: s('q'),
        country: s('country'),
        category: s('category'),
        after: s('after') || '0',
      });
      data = page.records;
      nextAfter = page.nextAfter;
    } else if (name === 'get_record') {
      if (!s('kind') || !s('slug'))
        return error(m.id, -32602, 'kind and slug required');
      data = await publicRecord(s('kind'), s('slug'));
    } else {
      if (!s('slug')) return error(m.id, -32602, 'slug required');
      data = await credibility(s('slug'));
    }
    return result(m.id, {
      structuredContent: { data, nextAfter },
      content: [{ type: 'text', text: JSON.stringify(data) }],
    });
  } catch {
    return result(m.id, {
      isError: true,
      content: [{ type: 'text', text: 'Research temporarily unavailable' }],
    });
  }
}
