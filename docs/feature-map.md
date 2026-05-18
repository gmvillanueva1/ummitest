Feature mapping (placeholder)

This document will be used to map the features in your reference document to the frontend implementation. Upload your reference and I will populate the sections and implement them.

- Vessel list: clickable, active vessel state, per-vessel details (crew, maintenance, compliance, voyages).
- Search: live debounced search across vessels/crew; server-side when query >= 3 characters.
- Tasks: create/export/import tasks; persisted to localStorage; integrated with vessels when task assigned.
- Live tracking: SSE streaming of positions; mini-map + full Leaflet map with markers.
- Exports: vessel JSON export, tasks export/import.
- Accessibility: keyboard focus, escape to close modals.

Planned implementation steps (will update after receiving document):
1. Align data models and schema to document.
2. Implement forms and validation for tasks, inspections, voyage updates.
3. Add audit log and compliance checklist UI.
4. Wire any backend endpoints required by the doc.
