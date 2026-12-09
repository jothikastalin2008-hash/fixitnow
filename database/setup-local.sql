-- Run once as the local PostgreSQL cluster administrator, connected to postgres.
\set ON_ERROR_STOP on
CREATE ROLE fixitnow_migrator LOGIN;
CREATE ROLE fixitnow_app LOGIN;
CREATE ROLE fixitnow_test_migrator LOGIN;
CREATE ROLE fixitnow_test_app LOGIN;
\password fixitnow_migrator
\password fixitnow_app
\password fixitnow_test_migrator
\password fixitnow_test_app

CREATE DATABASE fixitnow_dev OWNER fixitnow_migrator ENCODING 'UTF8' TEMPLATE template0;
CREATE DATABASE fixitnow_test OWNER fixitnow_test_migrator ENCODING 'UTF8' TEMPLATE template0;
REVOKE ALL ON DATABASE fixitnow_dev, fixitnow_test FROM PUBLIC;
GRANT CONNECT ON DATABASE fixitnow_dev TO fixitnow_app;
GRANT CONNECT ON DATABASE fixitnow_test TO fixitnow_test_app;

\connect fixitnow_dev
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO fixitnow_app;

\connect fixitnow_test
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO fixitnow_test_app;
