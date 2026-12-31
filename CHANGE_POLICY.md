# Ledgera change policy

## Preserve the existing product
- Treat the current `index.html` and all existing departments/features as the baseline.
- New work must be additive by default: new files, new modules, or carefully scoped additions.
- Never replace the full application shell or rewrite `index.html` wholesale to add a feature.
- Do not remove, rename, hide, or disable an existing feature without the owner's explicit approval.
- Before editing an existing file, fetch the latest version and inspect the exact section being changed.
- After every edit, verify that existing navigation, departments, settings, and major feature entry points remain present.
- Keep a dated/commit-linked backup before substantial changes.

## AI execution safety
- Keep API keys and service-role secrets on the server only.
- Authenticate every user and isolate each customer's data.
- Start with read-only Eyes integrations, then narrow scoped Hands actions.
- Require approval for external publishing, sending, purchases/payments, deletion, permission changes, and actions affecting other people.
- Record task status, actor, tool, timestamp, inputs/outputs, and errors in an audit log.
- Do not label a capability as working until it has been deployed and tested end-to-end.

## Current baseline
- The current main interface was backed up to `backups/index-before-ai-expansion.html`.
- AI gateway foundation files are in `backend/`.
- The gateway is not yet deployed or configured; it currently supports planning only once configured.
