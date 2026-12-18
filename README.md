# Helpdesk Web

[![tests](https://github.com/aleksandar-ninkovic/helpdesk-web/actions/workflows/tests.yml/badge.svg)](https://github.com/aleksandar-ninkovic/helpdesk-web/actions/workflows/tests.yml)

The agent console for [helpdesk-api](https://github.com/aleksandar-ninkovic/helpdesk-api),
a multi-tenant shared inbox and help desk: the screens a support team works
in, from the conversation list and reply box to the admin pages. Vue 3 and
TypeScript.

![A conversation with an internal note, in the dark theme](.github/screenshot.png)

*The interface is deliberately plain: it exists to show what works, and a
proper design is planned separately.*

**Contents:** [Installation](#installation) · [How it fits together](#how-it-fits-together) ·
[Decisions](#decisions-and-why) · [Testing](#testing) ·
[How this was built](#how-this-was-built)

---

## Installation

**Set up [helpdesk-api](https://github.com/aleksandar-ninkovic/helpdesk-api#installation)
first.** Its script adds the hostnames, installs the local certificate
authority and starts the API, all of which this app needs. Then, in this
repository:

```bash
./setup.sh
```

It checks that the API's setup has run and stops with a pointer to it if not.
Then it issues this app's certificate, starts the container, which installs
its own dependencies, and waits until the app answers. The first run takes a
couple of minutes for `npm install`; later ones take seconds. It is safe to
run again.

You need Docker with Compose v2, mkcert and curl, and **port 443** free: each
tenant is served at its own address with no port, `https://acme.helpdesk.test`.
Node and npm run in the container.

Then open **https://acme.helpdesk.test** or **https://globex.helpdesk.test**
and sign in as `agent@acme.test`, `admin@acme.test` or `owner@acme.test`
(same pattern for `globex.test`), password `password`. The
[API's README](https://github.com/aleksandar-ninkovic/helpdesk-api#trying-it-out)
has a short tour and the script that delivers new customer emails while you
watch.

**Stopping:** `docker compose down`.

---

## How it fits together

- **Vue 3** with the Composition API and `<script setup>`, in **TypeScript**.
- **Pinia** stores, one per area of the API.
- **Vue Router** and **vue-i18n**.
- **axios** for requests.
- **Vite** for the dev server and builds; **Vitest** and **Vue Test Utils** for
  tests.

```
src/
  views/         one per screen; admin/ holds the admin pages
  components/    conversations/, tags/, admin/, and ui/ for shared pieces
  stores/        Pinia stores, each beside its spec
  composables/   reusable behaviour, e.g. the type-ahead menu
  lib/           the API client, session-expiry handling, validation
  i18n/          every user-facing string
```

**One build serves every tenant.** The tenant is whichever subdomain the app
was opened on, and the API is reached on the same host at port 8443
(`src/lib/api.ts`). A hardcoded API URL would send every tenant's requests to
whichever host was baked in at build time.

**Sign-in is a session cookie, not a token.** Requests carry Sanctum's
`httpOnly` session cookie and CSRF header. The app never holds a credential
that injected JavaScript could read and take elsewhere; the API's README
explains the trade.

**An expired session sends you to sign-in,** remembering where you were. A 401
from any request is handled once, centrally, not by every screen.

### Worth reading

- [`src/lib/api.ts`](https://github.com/aleksandar-ninkovic/helpdesk-web/blob/main/src/lib/api.ts) and [`src/lib/sessionExpiry.ts`](https://github.com/aleksandar-ninkovic/helpdesk-web/blob/main/src/lib/sessionExpiry.ts): one build per tenant, cookie sign-in, and session expiry handled once.
- [`src/composables/useTriggerMenu.ts`](https://github.com/aleksandar-ninkovic/helpdesk-web/blob/main/src/composables/useTriggerMenu.ts): one type-ahead behind both `/` and `{{`.
- [`src/i18n/messages.spec.ts`](https://github.com/aleksandar-ninkovic/helpdesk-web/blob/main/src/i18n/messages.spec.ts): the test that renders every message, and why it has to.

---

## Decisions, and why

- **Plain scoped CSS, no utility framework.** Tailwind was adopted and then
  reverted. It speeds up tweaking, not designing. Keeping templates readable
  meant inventing component classes with `@apply`, which is using a tool less
  like itself to make it bearable. And its reset silently stripped styling from
  screens not yet converted. Now shared rules live in one stylesheet, colour
  tokens and themes in another, and everything else in the component's
  `<style scoped>`: wherever a style comes from is one file away.
- **Three theme states: follow the system, light, or dark.** Choosing "system"
  removes the theme attribute rather than setting one, so the operating
  system's preference applies again. That is why the dark colours are
  declared twice, once for each way of arriving at dark.
- **Every user-facing string goes through vue-i18n,** with one language and no
  switcher. Extraction gets more expensive with every screen written;
  translation can wait. Two traps of the library are guarded by a test that
  renders every message:
  - an `@` in a message (any email address) fails to compile only when first
    displayed, blanking the whole screen while type-check, lint and build pass;
  - a missing key renders as its own path instead of failing.
- **Stores are reset on sign-out.** Pinia stores outlive a logout, and a cached
  list once showed one user's inbox names to the next person to sign in.
- **The UI mirrors the API's permissions, but only to hide what would be
  refused.** The API enforces every rule. The admin screens leave out controls
  that would be refused rather than offering them and then showing an error,
  and the stores treat a 403 as an answer, not a crash.
- **One type-ahead, many triggers.** `/` for saved replies and `{{` for
  placeholders are the same composable with a different trigger and list, so
  @mentions in internal notes, when they come, are a third use of it rather
  than a second implementation.

---

## Testing

**392 tests**, plus type-checking and linting:

```bash
docker compose exec frontend npm run test:unit
docker compose exec frontend npm run type-check
docker compose exec frontend npm run lint
```

- **Store specs** cover each store against a mocked API.
- **Every screen is mounted and rendered,** each list endpoint answering with
  a realistic row. An empty list only tests the empty state: when the mocks
  returned `[]`, a broken label in a select that never rendered left every
  assertion green.
- **Every message is rendered once,** which is what catches the vue-i18n traps
  above.
- **Component specs** cover the pieces with behaviour of their own: the
  composer, the snooze control, the tag picker, the type-ahead menu.

What the suite can't see, layout and how a screen actually looks, was checked
by driving the real app in a headless browser and reading the screenshots.

## How this was built

The frontend was generated, and checked by me as a user. It exists to exercise
the API. I reviewed it far less closely than the API, so I do not know it the
same way. Once the remaining two phase 1 features are done I plan to rewrite
parts of it by hand and give it a proper design. The API's README explains
[how the project as a whole was built](https://github.com/aleksandar-ninkovic/helpdesk-api#how-this-was-built).

## Roadmap

The plan and how far along it is are in the
[API's README](https://github.com/aleksandar-ninkovic/helpdesk-api#roadmap).

## Licence

All rights reserved. The code is published to be read; see [LICENSE](LICENSE).
