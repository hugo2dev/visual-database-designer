# Architecture decisions

Visual Database Designer is a browser-only relational schema editor. There is no backend in phase 1.

## Domain vs React Flow

- Canonical state lives in `domain/` as plain TypeScript types (`DatabaseProject`, `DatabaseTable`, `DatabaseColumn`, `DatabaseRelationship`, `DatabaseIndex`, `DatabaseConstraint`).
- React Flow is a view. The only allowed mapping lives in `lib/flow-adapter.ts`.
- `domain/`, `commands/`, `validators/`, and `generators/` must not import `@xyflow/*`.

## Commands and history

- Every diagram mutation is a command (`AddTable`, `UpdateColumn`, …).
- `apply(project, command)` is a pure function that returns a new `DatabaseProject`.
- Undo/redo stores project snapshots (not inverse commands) with a cap of 50 entries.

## Persistence

- Autsave writes the full `DatabaseProject` document to `localStorage`.
- Import/export uses the same document, validated with Zod (`version: 1`).
- Identifiers are UUID v4 (`crypto.randomUUID()`).

## SQL exporters

- `generators/` defines a `SqlExporter` contract for PostgreSQL, MySQL, SQL Server, and SQLite.
- Phase 1 only registers stubs. No DDL is emitted yet.
- Neutral data types stay engine-agnostic; exporters will map them later.

## Relationships

- Supported kinds: `ONE_TO_ONE`, `ONE_TO_MANY`, `MANY_TO_MANY`.
- `MANY_TO_MANY` is a logical relationship. Phase 1 does not auto-create a junction table.

## UI language

- User-facing copy is Spanish.
- Source code, folder names, and commit messages are English.
