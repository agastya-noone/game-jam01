# AGENT_WORKFLOW.md

Mandatory development workflow for all AI coding agents working on `RE:ASSEMBLE`.

## Before Every Task
1. Read `AGENT_INSTRUCTIONS.md`.
2. Read `PROJECT_STATUS.md`.
3. Read `NEXT_TASKS.md`.
4. Read the relevant sections of `README.md`.
5. Inspect the actual code related to the requested task.
6. Check `git status` to identify existing uncommitted changes.
7. Explain the proposed changes briefly before making large or structural edits.

## During Development
1. Work only on the requested task.
2. Make small, focused changes.
3. Preserve existing working systems (collision, movement, camera, abilities, timeline, UI).
4. Avoid unnecessary dependencies.
5. Do not overwrite unrelated user changes.
6. Test each important change in the live browser.

## After Development
1. Update `PROJECT_STATUS.md`.
2. Add an entry to `AGENT_LOG.md`.
3. Update `CHANGELOG.md`.
4. Update `NEXT_TASKS.md` if priorities change.
5. Report all modified files.
6. Report tests performed and their actual results honestly.
7. List any remaining issues or unverified items.
