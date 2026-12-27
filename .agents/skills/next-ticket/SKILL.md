---
name: next-ticket
description: >-
  Pick up and execute the lowest-numbered ticket in dev/tickets/todo, moving it to
  dev/tickets/doing while working on it and moving it to dev/tickets/done once all
  acceptance criteria are verified. Use when the user invokes /next-ticket or asks to
  work on the next ticket.
---

# Next Ticket Workflow

Pick up the next queued ticket from `dev/tickets/todo/`, track its lifecycle through
`dev/tickets/doing/` and `dev/tickets/done/`, and complete all of its deliverables and
acceptance criteria.

## Steps

1. **Check for an already in-progress ticket (`dev/tickets/doing/`)**
   - Inspect `dev/tickets/doing/`.
   - If a ticket is already in `dev/tickets/doing/`, do **not** silently pull another
     ticket. Report which ticket is currently in `doing/` and ask the user whether to
     resume it or leave it and pull the next ticket from `todo/`.

2. **Find the lowest-numbered ticket in `dev/tickets/todo/`**
   - Ensure `dev/tickets/todo/`, `dev/tickets/doing/`, and `dev/tickets/done/` exist.
   - List ticket files in `dev/tickets/todo/` (e.g., `001-*.ticket.txt`).
   - Parse the leading numeric prefix of each filename as an integer and select the file
     with the **lowest number** (numeric sort, not lexicographic, so `9` < `10`).
   - If `dev/tickets/todo/` has no tickets, tell the user the queue is empty and stop.

3. **Move the ticket into `dev/tickets/doing/`**
   - Move `dev/tickets/todo/<ticket-file>` to `dev/tickets/doing/<ticket-file>` before
     starting any implementation work.
   - Read `dev/tickets/doing/<ticket-file>` in full.

4. **Check dependencies**
   - Check the ticket's `DEPENDS ON` field (if present and not `None`).
   - Verify that every listed prerequisite ticket number is present in `dev/tickets/done/`.
   - If a prerequisite is missing from `done/`, inform the user and confirm before
     continuing.

5. **Execute the ticket**
   - Implement all deliverables strictly within the ticket's defined scope and constraints.
   - Follow all repository rules in `AGENTS.md`.
   - Run every verification check and confirm every item under **Acceptance Criteria &
     Verification** passes.
   - If blocked or if verification fails, leave the ticket in `dev/tickets/doing/` and
     report the blocker clearly to the user.

6. **Move the completed ticket to `dev/tickets/done/`**
   - Only after all acceptance criteria are verified, move
     `dev/tickets/doing/<ticket-file>` to `dev/tickets/done/<ticket-file>`.
   - Summarize:
     - Which ticket was completed and moved to `dev/tickets/done/`
     - Key files created/modified
     - Verification checks run and their results
     - What the next lowest-numbered ticket in `dev/tickets/todo/` is (do **not**
       automatically start the next ticket unless the user asked to run multiple tickets).
