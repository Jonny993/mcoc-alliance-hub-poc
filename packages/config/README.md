# @mcoc/config

Shared configuration for every workspace.

| Export                                 | Use in                                                  |
| -------------------------------------- | ------------------------------------------------------- |
| `@mcoc/config/typescript/base.json`    | Any TypeScript workspace                                |
| `@mcoc/config/typescript/library.json` | Packages under `packages/*`                             |
| `@mcoc/config/typescript/nextjs.json`  | Next.js apps                                            |
| `@mcoc/config/eslint/base`             | ESLint flat config for TypeScript workspaces            |
| `@mcoc/config/eslint/next`             | ESLint flat config for Next.js apps                     |
| `@mcoc/config/vitest`                  | Shared Vitest config (`baseVitestConfig`)               |
| `@mcoc/config/prettier`                | Prettier config (used by the root `prettier.config.js`) |

Usage in a workspace `tsconfig.json`:

```json
{ "extends": "@mcoc/config/typescript/library.json", "include": ["src"] }
```

See [coding standards](../../docs/development/coding-standards.md) for ESLint and Prettier usage.
