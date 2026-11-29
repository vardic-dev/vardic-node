# Changelog

All notable changes to this package are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

<!-- Version badges for npm are left out of the README on purpose: add one once the first release is published, because it shows "not found" until then. -->

## [Unreleased]

## [1.0.0] - 2026-11-29

### Added

- First release of the unified Vardic SDK for JavaScript, covering every public endpoint: `vehicle` (get, bulk), `business` (check, officers, psc, charges, filings, ownership, search, eori, vat), `sanctions` (screen, screenBulk, screenCsv, listChecks, getCheck, deleteCheck, certificate, checkCsv, lists), `monitoring` (list, create, createMany, delete, testEvent), `location` (postcode, fuelNearest, fuelStation, fuelHistory), plus `account` and `status`.
- `VardicApiError` with `status`, `code`, `requestId`, `body` and `retryAfter`.
- Automatic retries on 429 and 503 (up to two, honouring `Retry-After`), and a `timeoutMs` option.
- `verifyWebhook` for the `vardic-signature` header.
- Full TypeScript types in `index.d.ts`.
- Unit tests with mocked HTTP for every method, plus optional live smoke tests (set `VARDIC_TEST_KEY`).
