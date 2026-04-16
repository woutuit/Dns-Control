# Workspace

## Overview

pnpm workspace monorepo using TypeScript. DNS & Website Control Panel — a full-stack infrastructure dashboard for managing domains, DNS records, and websites.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/dns-control), wouter routing
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

Tables:
- `domains` — domain name, status, registrar, SSL, auto-renew, nameservers, expiry
- `dns_records` — DNS record type (A/AAAA/CNAME/MX/TXT/NS/SRV/CAA/PTR), name, value, TTL, priority
- `websites` — website title, status, framework, origin URL, redirect URL, SSL status, last deployed
- `activity` — activity feed events (domain_added, dns_record_added, website_deployed, etc.)

## API Endpoints

- `GET /api/healthz` — health check
- `GET/POST /api/domains` — list/create domains
- `GET/PUT/DELETE /api/domains/:id` — get/update/delete domain
- `GET/POST /api/domains/:id/dns-records` — list/create DNS records for domain
- `PUT/DELETE /api/dns-records/:id` — update/delete DNS record
- `GET/POST /api/websites` — list/create websites
- `GET/PUT/DELETE /api/websites/:id` — get/update/delete website
- `GET /api/summary` — dashboard stats
- `GET /api/activity` — recent activity feed

## Notes

- After OpenAPI spec changes, re-run codegen before using updated types
- `lib/api-zod/src/index.ts` only exports from `./generated/api` (not types folder, to avoid conflicts)
- Orval config has `schemas` option removed to avoid duplicate export conflicts
