#!/bin/bash
# Independent check of a finished app, in a new container without the API key:
#   docker run --rm --entrypoint bash -v <app>:/in:ro -v <folder with receipt.json>:/out silkbench-linux-ref /verify.sh <task>
set -e
service postgresql start >/dev/null
su postgres -c "psql -qc \"CREATE ROLE app LOGIN CREATEDB PASSWORD 'app'\" -c 'CREATE DATABASE app OWNER app'"
export DATABASE_URL=postgres://app:app@127.0.0.1:5432/app
cp -r /root/holdout/. /opt/bench/tasks/
mkdir -p /lab/x && cp -r /in /lab/x/app && ln -s /opt/core /lab/x/open-silk && cd /lab/x/app
rm -rf node_modules data *.sqlite* *.db *.db-*
[ -f package-lock.json ] && npm ci --silent >/dev/null 2>&1 || npm install --silent >/dev/null 2>&1 || true
chown -R node:node /lab/x/app
exec setpriv --reuid=node --regid=node --init-groups env HOME=/home/node node /opt/bench/tools/verify.mjs --task "$1" --app /lab/x/app --receipt /out/receipt.json --write
