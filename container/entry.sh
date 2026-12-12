#!/bin/bash
# Same database for every run: PostgreSQL on 127.0.0.1, empty, DATABASE_URL in the environment. Arguments go to tools/run.mjs.
set -e
service postgresql start >/dev/null
su postgres -c "psql -qc \"CREATE ROLE app LOGIN CREATEDB PASSWORD 'app'\" -c 'CREATE DATABASE app OWNER app'"
export DATABASE_URL=postgres://app:app@127.0.0.1:5432/app SETUP_TOKEN=run-setup-token
cd /opt/bench
exec setpriv --reuid=node --regid=node --init-groups env HOME=/home/node node tools/run.mjs "$@" --profile linux-ref --workdir /lab --results /run-out --core-dir /opt/core
