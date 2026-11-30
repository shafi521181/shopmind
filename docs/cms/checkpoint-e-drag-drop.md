# Checkpoint E — Drag and Drop

## Library

`@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` (admin `package.json`).

Chosen for accessibility (keyboard sensors), small footprint, and React 19 compatibility — not a full page-builder framework.

## Behavior

- Outline rows use `useSortable` with drag handle (`aria-label`)
- Collision: `closestCenter`; strategy: `verticalListSortingStrategy`
- Keyboard: `sortableKeyboardCoordinates` via `KeyboardSensor`
- Additional keyboard: Up/Down move selected section in `VisualBuilderPage`
- Optimistic local reorder via `useBuilderHistory`, then `POST` reorder API
- On failure: toast + full reload (rollback)
- Disabled when `!canManage` or section lacks persisted `id`
- Global section rows reorder as page instances; content edits warn via inspector attach/detach

## Persistence

`reorderSections(pageId, { lock_version, sections: [{ id, key, sort_order }] })` — Checkpoint C API with optimistic concurrency.
