# Contributing

## Branching model (Gitflow)

- `main`: stable releases only.
- `develop`: integration branch (beta).
- `feature/<slug>`: new work branched from `develop`.
- `release/<version>`: stabilization branch created from `develop`.
- `hotfix/<slug>`: urgent fix branched from `main`.

## Commit messages

We use **Conventional Commits**.

Format:

```
<type>(optional-scope): <short description>

(optional body)

(optional footer)
```

Types used in this repo:
- `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `build`, `ci`

Examples:
- `feat(tts): auto-install offline voice models from release pack`
- `fix(db): ensure migrations run in test`

## Release process

Releases are automated by **semantic-release** on merges to `main`.

- Every merge to `main` that contains releasable commits triggers a new tag + GitHub Release.
- `develop` is allowed to move fast; only merge to `main` when ready to release.
