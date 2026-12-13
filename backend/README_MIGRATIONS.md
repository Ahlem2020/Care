# Med'in Africa database migrations

These tracks are independent from the existing CareLink migration files.

On a new local Compose volume, `docker compose up -d db` runs the initialization
script and creates three sibling databases. PostgreSQL does not rerun
initialization scripts for an existing volume. To provision an existing local
volume, run the script manually against its base CareLink database (the script
skips databases that already exist):

```bash
docker compose exec -T db psql -U carelink -d carelink -v ON_ERROR_STOP=1 \
  < backend/db/init/01-create-medin-africa-databases.sql
```

Run that command from the repository root. Adjust the role and base database
if the local Compose settings differ. The script only creates the three
databases; it does not migrate or seed data in the existing CareLink database.

The backend derives the three URLs from `DATABASE_URL` when the optional
`PLATFORM_DATABASE_URL`, `HEALTH_DATABASE_URL`, and `AUDIT_DATABASE_URL` are
blank. Compose passes those optional values through when separately hosted
databases are configured. The local example uses one PostgreSQL role for
convenience; production must use dedicated least-privilege roles, particularly
an audit runtime role that cannot update or delete audit rows.

Run migration commands explicitly from `backend/` and only against the three
Med'in Africa databases:

```bash
.venv/bin/alembic -c alembic_platform.ini upgrade head
.venv/bin/alembic -c alembic_health.ini upgrade head
.venv/bin/alembic -c alembic_audit.ini upgrade head
```

`DATABASE_URL` is required. The three `resolved_*_database_url` settings are
derived from it when their corresponding optional `*_DATABASE_URL` values are
blank. The audit track adds a PostgreSQL trigger that rejects updates and
deletes on `audit_events`.

Offline SQL generation:

```bash
.venv/bin/alembic -c alembic_platform.ini upgrade head --sql
.venv/bin/alembic -c alembic_health.ini upgrade head --sql
.venv/bin/alembic -c alembic_audit.ini upgrade head --sql
```

Do not point these commands at the existing CareLink database or run the legacy
`alembic.ini` migration against any Med'in Africa database.
