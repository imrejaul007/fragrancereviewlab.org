# Reference review · 15 December 2026

The initial sample covered all 82 distinct links in the guide, authority and association registers. Retrieval returned a page for 63 links. Nineteen were inaccessible to this check. These results measure access only.

The Saudi authority directory used a beta host. The main [SFDA cosmetics list](https://www.sfda.gov.sa/en/cosmetics-list) returned the intended listing and now serves both the directory and the country checklist. The resulting inventory contains 81 distinct URLs. The next pass covered the 18 flagged references in 35 of 125 guides. It located publisher material for all 18 and replaced 12 links across 25 drafts. Each revised draft received a new version and requires fresh approval. The editorial workspace lists affected titles and the scope question for each source.

## Review process

1. Run `node scripts/check-sources.mjs --inventory` to count the local references. Run `node scripts/check-sources.mjs --strict` for a JSON line per URL and a nonzero result for access failures and redirects. Inspect the target of any redirect before changing the citation.
2. Check the publisher, edition, market, product and relevant passage. Treat an accessible title or a catalogue abstract as evidence of scope only. Keep forum discussions separate from technical support.
3. Record each source's role and limits on the submitted revision in the editorial workspace. Reject unsupported claims or narrow the text and submit its new revision. The decision history retains the earlier credit and notes after a later revocation.
4. Recheck the list in content/source-followup.json when the original is available. Remove an item only after documenting the result. A successful fetch cannot approve a guide.

## Publisher documents and outstanding checks

The second pass inspected publisher pages, PDFs or indexed copies. A retrieved copy does not establish live availability from every location. Repeat the network probe from the deployment host. Treat older guidance as background until its current applicability is confirmed. No editorial decision has been recorded by this review.

| Reference | Guides | Independent check |
|---|---:|---|
| [ECHA · Safety data sheet compilation, version 4.0 (2020)](https://echa.europa.eu/documents/10162/2324906/sds_en.pdf/01c29e23-2cbe-49c0-aca7-72f22e101e20#page=21) | 8 | Check the edition and applicable jurisdiction. This document explains how to prepare a sheet. It cannot verify a batch. |
| [ISO 13299 · Sensory profiling methodology, scope only](https://www.iso.org/standard/58042.html) | 2 | Check that the cited passage concerns a sensory profile. The public abstract gives scope only. |
| [Oman Customs · Chemical and cosmetic import permit](https://www.customs.gov.om/en/business-services/permit/permit-to-import-chemical-and-cosmetic-products) | 1 | Confirm product classification and current shipment documentation with the responsible importer. |
| [Bahrain Ministry of Health · Customs clearance guidance (2021, PDF)](https://www.moh.gov.bh/Content/Upload/File/637912388590927493-%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D8%B7%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D9%95%D9%81%D8%B3%D8%A7%D8%AD-%D8%A7%D9%84%D8%AC%D9%85%D8%B1%D9%83%D9%8A-%D8%B9%D9%86-%D9%85%D8%B3%D8%AA%D8%AD%D8%B6%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D9%8A%D9%84-%D9%88%D8%A7%D9%84%D9%85%D9%86%D8%B8%D9%81%D8%A7%D8%AA-%D9%88%D8%A7%D9%84%D9%85%D8%B7%D9%87%D8%B1%D8%A7%D8%AA.pdf#page=3) | 1 | Use the historical cosmetic section on page 3. Ask for current requirements and distinguish detergents. |
| [NAFDAC · Product registration portal](https://registration.nafdac.gov.ng/Home/) | 1 | The portal describes the workflow. Ask NAFDAC to confirm the product and registration before reliance. |
| [National Department of Health chemical safety](https://www.health.gov.za/eh-prog-chemical-safety/) | 1 | Use the chemical safety programme to locate relevant publications. Confirm the correct product class. |
| [COFEPRIS · Cosmetics facility self-assessment guide (Spanish, PDF)](https://www.gob.mx/cms/uploads/attachment/file/965369/GU_A_AUTOVERIFICACI_N_COSMETICOS.pdf#page=12) | 1 | Check the sections on labels and business identity. The checklist itself cannot establish compliance. |
| [ISP Chile · Cosmetics registration and notification lookup links (page 21)](https://www.ispch.gob.cl/wp-content/uploads/2025/04/PPT-Cosmeticos.pdf#page=21) | 1 | Follow the registry link on page 21 and match the current product identifier and presentation. |
| [UNBS · Certification marks policy, CERT/POL/04](https://www.unbs.go.ug/attachments/menus/45/CERT-POL-%2004%20Policy%20on%20Use%20of%20Marks%20and%20Reference%20to%20Certification%20and-or%20Accreditation.pdf#page=3) | 1 | Check the scope of the specific mark and verify the permit holder separately. |
| [Philippines FDA · Verification portal advisory 2023-2238](https://www.fda.gov.ph/fda-advisory-no-2023-2238-utilization-of-the-food-and-drug-administration-fda-verification-portal/) | 1 | Check the current FDA record. An advisory explains where to look. |
| [ISO/IEC 17025:2017 · Laboratory competence, scope only](https://committee.iso.org/standard/17025) | 10 | A catalogue description cannot confirm a particular laboratory or method. Request the current accreditation scope. |
| [ILAC · How to locate an accreditation body](https://ilac.org/contact-us/) | 1 | Follow the signatory directory instructions and confirm the applicable body and current scope. |
| [OSHA · Safety data sheet briefing (PDF)](https://www.osha.gov/sites/default/files/publications/OSHA3514.pdf) | 1 | Check the applicable US edition and intended use. This is a background briefing. |
| [NIST · Cryptographic hash functions and integrity](https://csrc.nist.gov/projects/hash-functions) | 1 | A matching digest establishes file consistency against a trusted copy. Verify the origin separately. |
| [ISO 6658 · General sensory methodology, scope only](https://www.iso.org/standard/65519.html) | 5 | Check the sensory method and study design. The catalogue contains scope information only. |
| [ISO 6330 · Domestic washing and drying procedures for textile testing, scope only](https://www.iso.org/standard/75934.html) | 1 | Check the wash and dry procedures used. This reference cannot substantiate a fragrance retention claim. |
| [CITES · Agarwood species working group, PC27 document 25 (2024)](https://cites.org/sites/default/files/documents/E-PC27-25.pdf#page=1) | 1 | Historical species background only. Check current trade rules and shipment documents separately. |
| [ISO 22716 · Cosmetic manufacturing practices, scope only](https://www.iso.org/standard/36437.html) | 1 | Check the scope and edition against the facility and service. Verify certification separately. |
