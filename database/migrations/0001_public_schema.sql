-- The migration role owns the database and its public schema through pg_database_owner.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
