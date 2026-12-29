# Codex Workflow — DJV Run Club

## 1. Start of task
Before coding:
1. Read `AGENTS.md`.
2. Read the relevant product/domain documents.
3. Inspect the current code and tests.
4. Inspect the current database schema and migration history if the task affects data.
5. Identify assumptions, risks and affected files.

## 2. Plan
For non-trivial changes, provide a concise plan containing:
- Intended behaviour.
- Files/modules affected.
- Database changes.
- Security implications.
- Tests to add or run.

Do not spend time producing an elaborate plan for a trivial one-file fix.

## 3. Implementation
- Make the smallest complete change.
- Preserve existing conventions.
- Keep business rules in services/domain utilities.
- Add tests for calculations, parsing and classification.
- Use migrations for schema changes.
- Never edit an already-applied migration to change production schema.
- Do not introduce TypeScript.
- Do not introduce a dedicated OCR server or paid AI dependency.

## 4. Verification
Run relevant tests, lint and production build if scripts exist. Inspect the diff for accidental changes, secrets, mock data and unrelated formatting.

## 5. Documentation
Update the relevant documents when behaviour, schema, configuration or deployment changes.

## 6. Completion report
Report:
- Summary.
- Files created/modified.
- Migrations added.
- Tests and commands actually executed.
- Results.
- Known limitations.
- Manual setup still required.

Never report a feature as complete if the core workflow is mocked, untested or dependent on missing credentials.
