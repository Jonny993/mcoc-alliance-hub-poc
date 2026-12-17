# 0001. Record architecture decisions

- Status: Accepted
- Date: 2026-12-17

## Context

The project is developed by AI agents across many sessions. Decisions must survive between sessions and be reviewable by the maintainer.

## Decision

Record every significant technical or process decision as an ADR in `docs/adr/`, using the template in the ADR README.

## Consequences

- Agents read the ADRs before proposing changes that touch an existing decision.
- Changing a decision requires a new ADR that supersedes the old one.
