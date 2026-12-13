\getenv base_database POSTGRES_DB

SELECT format('CREATE DATABASE %I OWNER %I', :'base_database' || '_platform', current_user)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_database WHERE datname = :'base_database' || '_platform'
) \gexec
SELECT format('CREATE DATABASE %I OWNER %I', :'base_database' || '_health', current_user)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_database WHERE datname = :'base_database' || '_health'
) \gexec
SELECT format('CREATE DATABASE %I OWNER %I', :'base_database' || '_audit', current_user)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_database WHERE datname = :'base_database' || '_audit'
) \gexec
