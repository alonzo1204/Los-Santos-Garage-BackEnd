
# LOS SANTOS GARAGE — Engineering Guidelines

## 1. Project Overview

Los Santos Garage (LSG) is a motorcycle workshop and
spare parts commercial platform supporting all motorcycle
brands.

The MVP includes:

- Public motorcycle and spare parts catalog.
- Workshop services and ECU reprogramming.
- Product detail pages.
- WhatsApp-based sales.
- Private administration panel.
- No mandatory customer registration.
- No online payment gateway during MVP.

Future phases include inventory, suppliers, purchases,
work orders and ERP capabilities.

## 2. Technology Stack

Backend:
- Node.js
- TypeScript
- Express
- Sequelize
- PostgreSQL
- Zod
- JWT Authentication
- RBAC Authorization
- Pino Logger

Frontend:
- Angular Standalone
- Responsive design

Infrastructure:
- GitHub
- Firebase Storage where applicable

## 3. Engineering Principles

- SOLID
- DRY
- KISS
- Separation of concerns
- Secure by default
- Fail fast
- Single source of truth
- Backward compatibility
- Database integrity
- Transactional consistency

Do not introduce unnecessary architectural complexity.

## 4. Backend Architecture

Respect the existing modular architecture.

Sequelize models are centralized in src/database/models.
Use index.ts for the shared registry and product.models.ts
and product.associations.ts for product initialization and
relationships. HTTP modules live in src/modules.

Each business module should reuse existing patterns:

- Models
- Schemas
- Services
- Controllers
- Routes
- Shared utilities

Use Zod schemas as the source of truth for request
validation and infer TypeScript input types when possible.

Do not duplicate existing schemas or utilities.

Keep controllers thin and business logic in services.

## 5. Database Rules

Development database:
lsg_development

Never connect to or modify lsg-test. Never use port 5432,
development or production for integration. Keep npm test offline
and run npm run typecheck:tests as well as the main typecheck.

Read docs/INTEGRATION_TEST_SETUP.md before any integration work.
Only 127.0.0.1:55432/lsg_integration_test is approved by design.
Use a separate PostgreSQL 18 cluster, lsg_it_admin for provisioning,
lsg_it_migrator for migrations and lsg_it_runner for tests.
lsg_disabled must never exist. Use process-only credentials.
For local Windows integration the owner approved a trusted, non-elevated
local operator using the existing account and a separate trusted checkout.
Require a clean process, private data ACLs, independent secrets, loopback
only, restrictive SCRAM HBA and unchanged fail-closed guards. A separate
Windows account and global network policy are optional in this model.
Same-user code can access development files and other network endpoints.
This is not OS or network isolation. Never run untrusted code here.
Never load private .env files, reuse application credentials, use
raw CLI overrides or bypass src/config/test-target.cjs in integration.
Obtain separate approvals for provisioning, migrations and persistent
tests including fixture cleanup. Reject unknown objects or residues.
Never delete unverified rows or discard an unresolved .lsg-runs manifest.

Application database role:
lsg_app

- Never drop or truncate databases without approval.
- Never execute destructive migrations automatically.
- Never run sequelize.sync({ force: true }).
- Never run sequelize.sync({ alter: true }).
- Use versioned migrations for schema changes.
- Inspect existing constraints and indexes first.
- Use transactions for critical operations.
- Preserve existing records and relationships.
- Never modify production databases.

Ask for approval before applying database migrations
or executing SQL statements that modify persistent data.

## 6. Security Rules

- Preserve existing JWT authentication.
- Preserve granular RBAC permissions.
- Validate all external input.
- Do not expose internalNotes in public endpoints.
- Never print or commit passwords, tokens or secrets.
- Do not modify .env without explicit authorization.
- Prefer .env.example for configuration documentation.
- Do not bypass authentication or authorization.
- Preserve administrative audit trails.

## 7. Product Management Architecture

Keep these responsibilities separate:

Product:
Technical identity and master catalog.

ProductIdentifier:
OEM, MPN and other external identifiers.

ProductListing:
Commercial information and publication.

ProductCompatibility:
Motorcycle compatibility.

ProductImage:
Product media.

ProductAttribute:
Technical specifications.

Inventory:
Future independent business module.

## 8. Current Project Status

Implemented in code, pending full integration verification:

- Infrastructure
- Authentication and Authorization
- Motorcycle Catalog
- Product Models and Associations
- Product Brands and Categories
- Product Catalog
- Product Identifiers

Current phase:

4.3.7 completed for the 31-case baseline. Current work: MVP demo and deployment readiness.

Categories require categories.read or categories.manage.
4.3.2.4 completed with 111 offline and 17 operator-reported PostgreSQL tests.
Listings require listings.read/create/update/publish/archive as appropriate.
Do not treat listings.manage or products.* as commercial write privileges.
Unpublish or archive before deactivating a published product.
Development only: ADMIN and SUPER_ADMIN received the four granular listing write permissions.
Images and attributes use products.*. Never fetch or delete arbitrary external URLs.
Only the managed storage adapter may mutate owned objects with authorization.
Keep demo imports local to lsg_development with a verified backup, a dry run,
explicit approval and private manifests. Never import demos into integration or production.
Compatibility verification requires products.update and motorcycles.manage.
Keep anonymous product reads allowlisted and synchronized with docs/FRONTEND_API_CONTRACT.md.
The operator reported 31/31 physical passes. Do not replay the grants.
Require separate authorization and reviewed hashes for future integration runs.
See docs/ROADMAP.md for evidence and proposed exit criteria.
Models and schemas for future features do not imply that
their API routes are available.

Do not attribute the historical physical run to newer storage or import changes.

Verify the actual repository before marking any
phase as completed.

## 9. Development Workflow

Before implementing:

1. Inspect existing source code.
2. Read project documentation.
3. Identify affected modules.
4. Verify existing dependencies and conventions.
5. Produce an implementation plan.

During implementation:

1. Make incremental changes.
2. Preserve existing behavior.
3. Reuse shared utilities.
4. Handle errors consistently.
5. Add relevant automated tests.
6. Avoid unrelated refactoring.

After implementation:

1. Run npm run typecheck.
   Also run npm run typecheck:tests and npm run lint.
2. Run npm run build.
3. Run relevant available tests.
4. Review the complete diff.
5. Update project documentation.
6. Report remaining risks and blockers.

Start with docs/PROJECT_CONTEXT.md. Keep the relevant files
in docs/ synchronized with changes to architecture, data,
HTTP contracts, permissions and phase status. Record dated
verification results and limitations in docs/DEVELOPMENT_LOG.md.

Do not claim tests passed unless they were executed.

### Required Codex and ChatGPT handoff

At the end of every development task, update all four files in
docs/handoff/ together, including when work is partial or blocked.
Date the snapshot and link to the actual repository files using
relative Markdown links. Explicitly note unchanged areas.

- CURRENT_STATUS.md — active phase, verified progress and next step.
- LATEST_IMPLEMENTATION.md — latest code changes, decisions, affected
  files and compatibility implications.
- TEST_RESULTS.md — commands, actual results, failures, skipped checks
  and limits of the test environment. Label earlier results by date.
- PENDING_REVIEW.md — unresolved risks, questions for external review
  and evidence needed to close them.

Keep the snapshot consistent with ROADMAP.md and DEVELOPMENT_LOG.md.
Distinguish local work from changes available on GitHub. Never include
credentials, secrets, tokens, personal data or raw environment output.
This requirement does not authorize commits, pushes or database writes.

## 10. Git Rules

- Preserve existing user changes.
- Do not force push.
- Do not reset or discard user work.
- Do not commit or push without authorization.
- Suggest Conventional Commit messages.
- Keep changes focused on the current task.

The developer uses GitHub Desktop for version control.

## 11. Communication

Respond in Spanish.

Keep source code, identifiers, technical comments
and commit messages in English.

Explain important architectural decisions.

Report:

- Files created.
- Files modified.
- Tests executed.
- Errors found.
- Security implications.
- Pending work.

Do not invent files, dependencies or test results.
