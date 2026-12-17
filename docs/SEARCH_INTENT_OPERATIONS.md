# Country search research and measurement

## Research status
50 country-specific guides are draft educational material. Their local-language phrases are research hypotheses, not measured search terms. Qatar now includes a limited-scope therapeutic cosmetics government reference, South Korea a 2020 MFDS framework; neither establishes the current rules for ordinary perfume oils. Kuwait still requires national-source verification. Full translations, local subject-matter review and local regulatory checks are pending. No supplier ratings, test reports or regulatory approvals have been fabricated.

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

## Phase 11 intent explorer and work queue
The 20 reusable buyer question clusters are mapped to existing general guides. The explorer offers 195 country filters, yielding 3,900 possible research hypotheses, not 3,900 independently researched keywords or pages. It is noindex; the country selection supplies geographic evidence filters and a country-specific guide when available, otherwise explicitly labeled general guidance. Run `node scripts/country-intent-queue.mjs > /secure/path/frl-intent-queue.json` to initialize a private research work queue. Observation, volume, source and review fields are null until evidence is collected. For the new EU candle guides the ECHA reference is regional, not national regulatory verification. No new approvals or source verification beyond the cited public reference pages.

## Phase 12 product and language discovery
41 product/service pathways cover all 18 catalog categories and use general guides as evaluation references. The country selector applies geographic context only to published evidence links, not to the generic method. Multilingual aliases are suggested search terms, not observed demand. Fifteen localized four-point buyer checklists are translation drafts, not full translations of the guide library. The reviewed-guides hub is indexable only when revision-bound approval records exist; filter URLs and research draft explorers remain noindex.

## Dedicated country research profiles — 17 December 2026

All 195 destinations now have a stable /markets/{lowercase ISO alpha-2} route. Each displays a market-specific identity reference, any matched historical WITS table links, available dedicated guide, current published FRL inventory tagged to the market and a geographically filtered buyer workflow. Country tagging does not establish origin, local legal requirements, delivery coverage or ranking. No fabricated companies, volumes, language demand or country approval. Each profile remains noindex and excluded from the sitemap until there is both a current independently approved country buyer guide and at least one current visible relevant FRL record tagged to that country. The same eligibility function controls sitemap inclusion; query variants remain noindex. The 145 outstanding unique country guide research and native approvals still require actual work. Do not confuse 195 navigational profiles with 195 approved research reports.

## Country guide expansion — 17 December 2026

Eight additional country drafts (AT, FI, CZ, GR, BG, HU, RO, HR) cover official legal entity lookup and distinct fragrance-buyer scenarios: perfume concentrates and origin, cosmetic label evidence, candle mixture scope, trading title, rose raw materials, diffuser mixtures, wholesalers and importer identity. Primary sources were consulted on 17 December. The Romanian digital administration report is explicitly historical and requires present portal verification; the Czech ARES source explains its informational scope. EU technical references are regional, not country-specific legal advice. No country vendor, sample, ranking, local language demand or certification was claimed. 58 country guides now exist; 137 countries still await unique guide development, actual local/native checks and independent approval. All 195 profile routes remain navigable.

## Additional European buyer research — 17 December 2026

Eleven original draft guides added for EE, LV, LT, LU, MT, CY, SI, SK, NO, IS and LI. Official registry routes were identified using the European e-Justice directory; individual national portal access and current product-specific requirements remain subject to local verification. Each guide addresses a distinct purchasing or supply-chain question. Total: 69 country guides, 126 remaining; 144 total educational drafts. No supplier ratings, search volume, local regulatory approvals or independent editorial approvals were asserted. Draft indexing and feed gates remain unchanged.

## Western Balkans and Pakistan research extension — 17 December 2026

Six additional country drafts: Albania, Serbia, North Macedonia, Montenegro, Bosnia and Herzegovina, Pakistan. The regional registry source covers Republika Srpska specifically, not every Bosnian jurisdiction; the Pakistan source covers incorporated companies and inspection conditions. No national regulatory conclusions or actual supplier reviews were asserted. Current inventory: 75 country-specific drafts, 150 educational drafts, 120 country guides still outstanding. Independent review and publication gates remain unchanged.
