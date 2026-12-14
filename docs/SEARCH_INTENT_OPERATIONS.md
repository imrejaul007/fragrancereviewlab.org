# Country search research and measurement

## Research status
31 country-specific guides are draft educational material. Their local-language phrases are research hypotheses, not measured search terms. Qatar and Kuwait use regional standards as discovery references; South Korea uses IFRA only pending verification of local primary sources. Full translations, local subject-matter review and local regulatory checks are pending. No supplier ratings, test reports or regulatory approvals have been fabricated.

## Collect actual search data
Google Search Console documentation: https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data
Generative AI reporting: https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms

Enable the Search Console API and grant the operator read-only access to the verified property. Obtain a short-lived OAuth token with https://www.googleapis.com/auth/webmasters.readonly scope through your organization's approved OAuth flow. Set GSC_ACCESS_TOKEN in a private shell (never Git or logs); optional GSC_PROPERTY is sc-domain:fragrancereviewlab.org or https://fragrancereviewlab.org/. Run:
```sh
umask 077
node scripts/search-performance.mjs 2026-11-01 2026-11-28 > /secure/path/frl-search-private.json
```
Use actual dates after launch. Optional GSC_INCLUDE_AI=true requests Google generative AI country/page reporting; API support and permission must be verified. This is not ChatGPT attribution. Do not upload raw query exports or credentials to the public repository. Use country/page totals as the baseline and query/page results for intent discovery; do not add the two datasets together. GSC is observed traffic to this property, not total market demand. Country codes from Google may be ISO alpha-3; normalize using an authoritative mapping before joining the site's alpha-2 codes.

## Editorial work queue
For each of the 195 country codes, record locale, actual source of query observation, observation date, intent, existing target guide or proposed article, official source URL, applicability, source retrieval date, translator, technical reviewer and independent approver. Do not create pages merely to reach a country count. Prioritize unique actionable information, and verify the applicable authority, terminology, product classification and commercial context locally. For untranslated countries, the existing global directory remains the navigation fallback.

Review every 28 days: impressions, clicks, CTR, page/query coverage, and high-impression low-click queries. Compare equivalent date windows; note data suppression. Separate supplier discovery, credibility, documentation, product authenticity, application testing, complaints, equipment and regulatory intents. Prioritize guides with unique verified sources and demonstrated demand. Keep query data private; publish only reviewed aggregate insights. Approval and indexing stay controlled by revision-bound editorial workflow. No rankings without real evidence.
