#!/usr/bin/env bash
#
# Takes a fresh clone of helpdesk-web to a running web app.
#
#   ./setup.sh
#
# Run helpdesk-api's setup.sh first: it adds the hostnames, installs the local
# certificate authority and starts the API this app talks to. This script
# checks for all three and says so if any is missing.
#
# Safe to run again at any point. Needs Docker with Compose v2, mkcert and
# curl on this machine; Node and npm run in the container.

set -euo pipefail
cd "$(dirname "$0")"

case "${1:-}" in
    '') ;;
    -h|--help) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $1 (try --help)" >&2; exit 1 ;;
esac

step() { printf '\n\033[1;34m==>\033[0m \033[1m%s\033[0m\n' "$*"; }
note() { printf '    %s\n' "$*"; }
fail() { printf '\n\033[1;31mSetup stopped:\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------------------
step "Checking this machine"

command -v docker >/dev/null || fail "Docker is not installed: https://docs.docker.com/get-docker/"
docker info >/dev/null 2>&1 || fail "Docker is installed but not reachable. Is it running, and can this user use it?"
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 ('docker compose') is needed."
command -v curl >/dev/null || fail "curl is needed."
command -v mkcert >/dev/null || fail "mkcert is needed for local HTTPS: https://github.com/FiloSottile/mkcert#installation"
note "Docker, Compose, mkcert and curl found."

# ---------------------------------------------------------------------------
step "Checking the API is set up"

for host in helpdesk.test acme.helpdesk.test globex.helpdesk.test; do
    grep -Eq "^[^#]*[[:space:]]$host([[:space:]]|$)" /etc/hosts \
        || fail "$host is not in /etc/hosts. Run helpdesk-api's ./setup.sh first."
done

CA="$(mkcert -CAROOT)/rootCA.pem"
[ -f "$CA" ] || fail "mkcert's local certificate authority is not installed. Run helpdesk-api's ./setup.sh first."

curl -sf --cacert "$CA" https://helpdesk.test:8443/up >/dev/null \
    || fail "the API is not answering at https://helpdesk.test:8443. Run helpdesk-api's ./setup.sh first."
note "Hostnames, certificate authority and API all there."

# ---------------------------------------------------------------------------
step "Local HTTPS certificate"

# Issued by the same local authority as the API's, so the browser trusts both.
if [ ! -f certs/helpdesk.test.pem ]; then
    certs/generate.sh
    note "Issued a certificate for helpdesk.test and *.helpdesk.test."
else
    note "Certificate already present."
fi

# ---------------------------------------------------------------------------
step "Starting the web app"

if [ -n "$(docker compose ps -q 2>/dev/null)" ]; then
    # The container runs npm install on start, so a restart picks up any
    # dependency changes since it was first started.
    docker compose restart
else
    if (exec 3<>/dev/tcp/127.0.0.1/443) 2>/dev/null; then
        fail "port 443 is in use. The app is served on https://<tenant>.helpdesk.test with no port, so it needs 443: stop whatever holds it and run this again."
    fi
    docker compose up -d
fi

# The first start installs every dependency before the dev server comes up,
# which takes a few minutes. Later starts take seconds.
note "Installing dependencies and starting the dev server; the first run takes a few minutes."
printf '    waiting for https://acme.helpdesk.test '
for _ in $(seq 1 180); do
    if curl -sf --cacert "$CA" -o /dev/null https://acme.helpdesk.test/; then
        printf ' ready\n'
        break
    fi
    if [ -z "$(docker compose ps -q --status running 2>/dev/null)" ]; then
        printf '\n'
        docker compose logs --tail 30
        fail "the web app's container stopped. Its last output is above."
    fi
    printf '.'
    sleep 2
done

curl -sf --cacert "$CA" -o /dev/null https://acme.helpdesk.test/ \
    || fail "the web app did not come up within six minutes. 'docker compose logs' may say why."

# ---------------------------------------------------------------------------
cat <<EOF

$(printf '\033[1;32m')The web app is up.$(printf '\033[0m') Two companies share it, each on its own address:

  Acme (project-planning software)   https://acme.helpdesk.test
  Globex Outfitters (outdoor gear)   https://globex.helpdesk.test

Sign in with any of these, all with the password "password":

  owner@acme.test    the account owner      (same pattern for globex.test)
  admin@acme.test    an administrator
  agent@acme.test    an agent
  agent2@acme.test   a second agent

Each company only ever sees its own conversations and people.

To watch a customer's email arrive, run ./deliver-mail.sh in helpdesk-api.
Emails the app sends are in Mailpit, at http://localhost:8025.
EOF
