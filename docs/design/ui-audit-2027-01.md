# UI consistency audit, January 2027

Scope: `apps/web` and `packages/ui` on `develop` (e803736). Method: searches of the source for values that bypass the design system. No screenshots were compared yet.

## Already consistent

- No hex or Tailwind palette colours in screens (only the sign-in provider logos and the PWA theme colour).
- Radius goes through `rounded-card` (94 uses) and `rounded-md`; no shadows.
- Dialogs, panels, actions and the loader come from `packages/ui` or `features/shared`.

## Found

| Finding                                                                                                                                                                                                   | Where                                                                                             | Proposed fix                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hand-written sizes instead of the type tokens: `text-[13px]` ×23 (= `text-small`), `text-[15px]` ×8 (= `text-body`), `text-[14px]` ×6 (= `text-control`), `text-[12px]`, `text-[11px]` ×12, `text-[10px]` | app shell, activity, invite, Button `sm`                                                          | Replace with the named tokens                                                                                                                           |
| Screen and card headings have no token: `text-[24px]` ×7 (sign-in, welcome, invite, in-app gate) and `text-[17px]` ×6 (members, season, dashboard, sign-in methods, deleted alliances)                    | auth pages, members, season, dashboard                                                            | Add two tokens to the type scale (auth title, card heading) and one shared heading component; needs the maintainer's approval as a design-system change |
| `text-[20px]`, `text-[22px]`, `text-[26px]`, `text-[18px]` one-offs                                                                                                                                       | various                                                                                           | Map to the nearest token or `text-stat`                                                                                                                 |
| 13 raw `<button>` elements in features                                                                                                                                                                    | war board, quick fill, roster board, players panel, account menu, player switcher, activity table | Check each: keep when it is a cell or node, move to `Button`/`ActionButton` when it is an action                                                        |
| Two stacked pull requests touch the UI (#321 menu spinner, #323 fight videos)                                                                                                                             | -                                                                                                 | Not changed here; re-audit after they merge                                                                                                             |
