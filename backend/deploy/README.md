# Medicine registry operations

The public verification module reads a national registry that must be refreshed
weekly (MDC-03). The API never derives manufacturer authenticity from this file.

## First import

```bash
cd backend
.venv/bin/python -m app.drugs ensure
```

`DRUG_CATALOG_AUTOLOAD=true` also performs this idempotent import at startup when
the catalogue is empty. Set it to `false` if deployments must never write during
startup.

## Weekly refresh

```bash
cd backend
.venv/bin/python -m app.drugs refresh --country dz
```

Install `medin-drug-sync.service` and `medin-drug-sync.timer` with systemd, or
use the same command in the platform's cron/worker scheduler. The refresh:

1. downloads `DRUG_REGISTRY_SOURCE_URL`;
2. rejects an empty or malformed CSV;
3. upserts products and removes presentations absent from the new export;
4. records the SHA-256, edition, row count and import time in `drug_catalogues`.

## Alerts (MDC-04)

Import a JSON array (or `{"alerts": [...]}`) from the WHO or the national
authority:

```bash
.venv/bin/python -m app.drugs alerts --file alerts.json --source ANPP --country dz
```

Each alert may contain `reference`, `title`, `detail`, `registration_number`,
`brand_name`, `dci`, `lot_pattern`, `expires_before`, `published_at`, `url` and
`active`. `country` is optional; omit it for WHO-global alerts. A lot-specific
alert only matches when the user supplied a lot.

## Report outbox (MDC-07)

Without `DRUG_REPORT_WEBHOOK_URL`, reports are stored with status `queued` and
can be exported for secure transmission:

```bash
.venv/bin/python -m app.drugs outbox --output drug-outbox.json
```

With a webhook configured, each report is POSTed as JSON (or multipart when a
photo is attached) and marked `transmitted` only after a 2xx acknowledgement.
A network failure is stored as `failed`; the API tells the user that
transmission must be retried, never that it succeeded.

## Activation rules

- `DRUG_ACTIVATED_COUNTRIES` controls which registries are public.
- `DRUG_AUTH_COUNTRIES` controls where a manufacturer partner may be queried.
- `DRUG_AUTH_PROVIDER` must be one of `mpedigree`, `sproxil`, `pharmasecure`
  and requires `DRUG_AUTH_BASE_URL` + `DRUG_AUTH_API_KEY`.
- The partner adapter expects `POST {base_url}/verify` and a JSON response with
  `status` in `authentic`, `suspect`, `unknown` (optionally `reference` and
  `message`). Implement a vendor-specific adapter before production if the
  signed contract differs.

Only enable the module in a country after the national-authority agreement is
signed. The general public registry can be published under its own license, but
that is not an authenticity mandate.
