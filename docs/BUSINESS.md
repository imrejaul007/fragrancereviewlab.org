# Display Fragrance Review Lab reviews

Use the **Embed reviews** link on a published company or linked product profile, or open `/business`. Select the layout, check the profile and copy the resulting HTML, JSON URL or profile link. Use the published FRL slugs. These are the final URL segments, not a merchant's SKU. A domain must serve the portal over HTTPS before a third party can load it.

## Placement

| Placement | Subject | Format |
| --- | --- | --- |
| Homepage or About page | Company | summary |
| Footer or collection tile | Company or product | badge |
| Product detail page | Company and product | reviews |

This example uses placeholders. Replace the domain and both slugs with the actual published values.

```html
<iframe title="Product reviews from Fragrance Review Lab"
 src="https://fragrancereviewlab.org/embed/reviews?company=company-slug&amp;product=product-slug&amp;format=reviews&amp;theme=light"
 width="100%" height="480" loading="lazy" style="display:block;border:0"
 referrerpolicy="no-referrer" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>
```

For a Shopify product template, create single-line product metafields `custom.frl_company` and `custom.frl_product`. Store the matching slugs. Paste the following in a Custom Liquid block once. Products missing either field show no widget.

```liquid
{% assign company = product.metafields.custom.frl_company.value %}
{% assign item = product.metafields.custom.frl_product.value %}
{% if company != blank and item != blank %}
<iframe title="Fragrance Review Lab product reviews"
 src="https://fragrancereviewlab.org/embed/reviews?company={{ company | url_encode | escape }}&amp;product={{ item | url_encode | escape }}&amp;format=reviews"
 width="100%" height="480" style="display:block;border:0" loading="lazy"
 referrerpolicy="no-referrer" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>
{% endif %}
```

## Custom frontends

The read-only feed needs no API key or customer credentials. Use the [OpenAPI route](../app/api/v1/reviews/openapi.json/route.ts) at `/api/v1/reviews/openapi.json`. Omit product for direct company reviews. Keep the company slug for every product request. Use an iframe where possible to show the current attribution, review status and subject.

```js
async function loadReviews(company, product, before) {
  const url = new URL('https://fragrancereviewlab.org/api/v1/reviews')
  url.searchParams.set('company', company)
  if (product) url.searchParams.set('product', product)
  if (before) url.searchParams.set('before', before)
  const response = await fetch(url, { credentials: 'omit', cache: 'no-store' })
  if (!response.ok) throw new Error('Reviews unavailable (' + response.status + ')')
  return response.json()
}
```

Use textContent or equivalent escaping. Display the subject title, link to subject.url and preserve affiliation disclosures. For community scores use community.average out of 5 alongside community.count. Show "No reviews yet" for a null average. Do not calculate the average from the opt-in subset, combine the FRL Trust Index with community ratings or use an assessment as a certification. Include each review's purchaseStatus. Refresh on every page view. Do not archive or cherry-pick reviews. A withdrawn profile returns 404. Hide stale data when a request fails.

Only opted-in, published review text appears. Page through it in descending submission ID order using nextBefore as the next before parameter. Keep this value as a string. Limit defaults to 5 and accepts 1–20. Invalid parameters return 400. On 429 or 503 respect Retry-After. The widget supports light and dark themes and shows up to three shared reviews.

## Operating the service

Apply migration 006 with npm run migrate before deploying. It defaults existing reviews to no external text sharing. Account holders can revoke sharing. Product drafts must reference a published company to be eligible for embeds. The reviewer sees this association before approving a draft. Publication remains controlled by the existing governance gate.

Serve the exact /embed/reviews path without an upstream frame denial. Keep all other pages protected. Set PUBLIC_ORIGIN to the canonical HTTPS origin. At the ingress enforce per-client limits and preserve the no-store policy. The application has an additional in-process overload limit of 100 requests per second per handler instance. No third-party script, cookie, write permission or private account data is required.
