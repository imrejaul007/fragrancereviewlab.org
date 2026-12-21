import { publicOrigin } from '../../../../../lib/public-reviews';
export const dynamic = 'force-dynamic';
const str = { type: 'string' },
  date = { type: 'string', format: 'date-time' },
  count = { type: 'integer', minimum: 0 };
const cursor = {
  type: 'string',
  pattern: '^[1-9][0-9]{0,18}$',
  description: 'Use the exact nextBefore string from the previous page.',
};
const slug = {
  type: 'string',
  maxLength: 100,
  pattern: '^[a-z0-9]+(-[a-z0-9]+)*$',
};
const object = (properties: Record<string, unknown>) => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});
const nullable = (schema: object) => ({ anyOf: [schema, { type: 'null' }] });
const feed = object({
  version: { const: 1 },
  source: { const: 'Fragrance Review Lab' },
  company: object({ title: str, slug, affiliation: str }),
  subject: object({
    kind: { enum: ['company', 'product'] },
    slug,
    title: str,
    url: { type: 'string', format: 'uri' },
    summary: str,
    affiliation: str,
    publishedAt: date,
  }),
  community: object({
    average: nullable({ type: 'number', minimum: 1, maximum: 5 }),
    scale: { const: 5 },
    count,
    verifiedCount: count,
    sharedTextCount: count,
  }),
  trustIndex: nullable(
    object({
      score: nullable({ ...count, maximum: 100 }),
      coverage: { ...count, maximum: 100 },
      status: str,
      publishedAt: date,
    }),
  ),
  reviews: {
    type: 'array',
    maxItems: 20,
    items: object({
      rating: { type: 'integer', minimum: 1, maximum: 5 },
      text: str,
      purchaseStatus: { enum: ['verified', 'unverified'] },
      submittedAt: date,
    }),
  },
  nextBefore: nullable(cursor),
});
const response = (
  description: string,
  schema: object = object({ error: str }),
) => ({ description, content: { 'application/json': { schema } } });
export function GET() {
  return Response.json({
    openapi: '3.1.0',
    info: { title: 'Fragrance Review Lab public review API', version: '1.0.0' },
    servers: [{ url: publicOrigin() }],
    paths: {
      '/api/v1/reviews': {
        get: {
          operationId: 'getReviews',
          summary:
            'Read a published company or a product linked to that company',
          security: [],
          parameters: Object.entries({
            company: slug,
            product: slug,
            limit: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
            before: cursor,
          }).map(([name, schema]) => ({
            name,
            in: 'query',
            required: name === 'company',
            schema,
          })),
          responses: {
            200: response(
              'All published ratings and a page of opted-in reviews',
              feed,
            ),
            400: response('Invalid parameters'),
            404: response('No published match'),
            429: response('Rate limited'),
            503: response('Unavailable'),
          },
        },
      },
    },
  });
}
