# Drug registry data

## `dz_products.csv`

National nomenclature of pharmaceutical products published by the Algerian
Ministry of Pharmaceutical Industry (MIPH).

- **Official publication:** <https://www.miph.gov.dz/fr/nomenclature-nationale-des-produits-pharmaceutiques>
- **CSV mirror:** <https://github.com/me-yasserzaouag/national-nomenclature-of-pharmaceutical-products>
- **File:** `data/products.csv`
- **Upstream commit:** `0e9eafe0eb39` (2026-09-27)
- **Edition:** VERSION JUIN 2026
- **Retrieved:** 2026-12-14
- **SHA-256:** `6eb3f6c86d9e8786a4438e9f252041ee20a0c24201aaaa2e9de8b4e69f03a73a`
- **Rows:** 5,381 source rows, 5,380 distinct presentations (one duplicated row)
- **License:** MIT (see `LICENSE-DATA.txt`)
- **Encoding:** UTF-8 with BOM, comma-separated, one header row

### Fields used by the importer

| CSV column | Meaning | Destination |
| --- | --- | --- |
| `registration_number` | Numéro d'AMM / enregistrement | `drug_products.registration_number` |
| `code` | Code de la nomenclature | `drug_products.code` |
| `brand_name` | Nom commercial | `drug_products.brand_name` |
| `international_common_name` | DCI | `drug_products.dci` |
| `form` | Forme galénique | `drug_products.form` |
| `dosage` | Dosage | `drug_products.dosage` |
| `packaging` | Conditionnement | `drug_products.packaging` |
| `list` | Liste / régime de délivrance | `drug_products.schedule` |
| `laboratories_holding_the_registration_decision` | Laboratoire titulaire | `drug_products.lab` |
| `country_of_the_laboratory_holding_the_registration_decision` | Pays du laboratoire | `drug_products.lab_country` |
| `initial_registration_date` | Première inscription | `drug_products.initial_registration_date` |
| `final_registration_date` | Dernière inscription | `drug_products.final_registration_date` |
| `type` | GE / RE / BIO | `drug_products.medicine_type` |
| `status` | F / I (origine fabricant / importé) | `drug_products.origin` |
| `shelf_life` | Durée de conservation | `drug_products.shelf_life` |

The `id`, `p1`, `p2` and `obs` columns are not needed at runtime.

An AMM can cover several commercial presentations (for example a brand name
declined by flavour). The importer therefore keys rows on
`country + presentation_key` (AMM, brand, dosage, packaging) while
`registration_number` remains indexed for search and alert matching.

### Refresh

The catalogue is reference data, not a source of authenticity. It proves only
that a presentation is published in the national nomenclature. A weekly refresh
is expected by the specification (MDC-03):

```bash
cd backend
.venv/bin/python -m app.drugs refresh --country dz
```

`DRUG_REGISTRY_SOURCE_URL` can point to an official registry export when a
national-authority agreement provides one. The command downloads the file,
checks it is a non-empty CSV, imports it in a transaction and records the
SHA-256, row count and import time in `drug_catalogues`.

### Legal note

The MIT license covers the dataset repository and its files. It does **not**
transfer any regulatory authority. Only the national medicines authority can
declare a product falsified or authentic. The application therefore never
derives a manufacturer-authenticity verdict from this file alone.
