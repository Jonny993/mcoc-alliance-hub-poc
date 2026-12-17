# 0007. Design system on shadcn/ui with Storybook

- Status: Accepted
- Date: 2026-12-17

## Context

The maintainer wants a consistent, reusable, mobile-first design and a component library available before feature screens are built.

## Decision

- `packages/ui` contains design tokens and components built on **shadcn/ui** (Radix primitives + **Tailwind CSS 4**). Component source is owned by the project.
- **Storybook** documents every component, with a mobile viewport by default.
- Visual direction is chosen by the maintainer from two or three mockups at the start of M2.

## Consequences

- Feature code composes `packages/ui` components instead of styling ad hoc.
- Accessibility comes largely from Radix primitives.
