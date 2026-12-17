# @mcoc/config

Shared configuration for every workspace.

| Export | Use in |
|---|---|
| `@mcoc/config/typescript/base.json` | Any TypeScript workspace |
| `@mcoc/config/typescript/library.json` | Packages under `packages/*` |
| `@mcoc/config/typescript/nextjs.json` | Next.js apps |

Usage in a workspace `tsconfig.json`:

```json
{ "extends": "@mcoc/config/typescript/library.json", "include": ["src"] }
```

ESLint and Prettier configurations are added in #4.
