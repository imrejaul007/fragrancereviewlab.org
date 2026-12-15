# Reference review · 15 December 2026

The initial sample covered all 82 distinct links in the guide, authority and association registers. Retrieval returned a page for 63 links. Nineteen were inaccessible to this check. These results measure access only.

The Saudi authority directory used a beta host. The main [SFDA cosmetics list](https://www.sfda.gov.sa/en/cosmetics-list) returned the intended listing and now serves both the directory and the country checklist. The resulting inventory contains 81 distinct URLs. The remaining 18 unconfirmed references occur in 35 of 125 guides. The editorial workspace lists the affected titles under each link.

## Review process

1. Run `node scripts/check-sources.mjs --inventory` to count the local references. Run `node scripts/check-sources.mjs --strict` for a JSON line per URL and a nonzero result for access failures and redirects. Inspect the target of any redirect before changing the citation.
2. Check the publisher, edition, market, product and relevant passage. Treat an accessible title or a catalogue abstract as evidence of scope only. Keep forum discussions separate from technical support.
3. Record each source's role and limits on the submitted revision in the editorial workspace. Reject unsupported claims or narrow the text and submit its new revision. The decision history retains the earlier credit and notes after a later revocation.
4. Recheck the list in content/source-followup.json when the original is available. Remove an item only after documenting the result. A successful fetch cannot approve a guide.

## References requiring an access check

| Reference | Affected guides |
|---|---:|
| [ECHA SDS guidance](https://echa.europa.eu/safety-data-sheets) | 8 |
| [ISO 13299 · Sensory profiling methodology, scope only](https://www.iso.org/standard/58042.html) | 2 |
| [Oman Customs import permit](https://customs.gov.om/en/business-services/permit/permit-to-import-chemical-and-cosmetic-products) | 1 |
| [Bahrain Ministry of Health FAQs](https://www.moh.gov.bh/OtherPages/Faq/10?lang=en) | 1 |
| [NAFDAC cosmetics guidelines](https://nafdac.gov.ng/cosmetics-medical-devices/cosmetics-guidelines/) | 1 |
| [National Department of Health chemical safety](https://www.health.gov.za/eh-prog-chemical-safety/) | 1 |
| [COFEPRIS cosmetic products](https://www.gob.mx/cofepris/acciones-y-programas/productos-cosmeticos-404020) | 1 |
| [ISP Chile — registered and notified cosmetics](https://www.ispch.gob.cl/anamed/cosmeticos/base-de-datos-cosmeticos-registrados-y-notificados/) | 1 |
| [UNBS — product certification](https://www.unbs.go.ug/content.php?src=product-certification) | 1 |
| [Department of Health — FDA Verification Portal](https://caro.doh.gov.ph/the-fda-verification-portal/) | 1 |
| [ISO/IEC 17025](https://www.iso.org/standard/17025) | 10 |
| [ILAC accreditation body directory](https://ilac.org/signatory-search/) | 1 |
| [OSHA Hazard Communication FAQ](https://www.osha.gov/hazcom/faq) | 1 |
| [NIST · Cryptographic hash functions and integrity](https://csrc.nist.gov/projects/hash-functions) | 1 |
| [ISO 6658 · General sensory methodology, scope only](https://www.iso.org/standard/65519.html) | 5 |
| [ISO 6330 · Domestic washing and drying procedures for textile testing, scope only](https://www.iso.org/standard/75934.html) | 1 |
| [CITES decisions](https://cites.org/eng/dec/index.php) | 1 |
| [ISO 22716 · Cosmetic manufacturing practices, scope only](https://www.iso.org/standard/36437.html) | 1 |
