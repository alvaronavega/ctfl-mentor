# Security issues (actionable remediation plan)

Generated from the latest aXet.security report and current workspace state.
Date: 2026-12-11

## Context / status
- Repo: `ctfl-mentor` (Node/Express + Vite SPA).
- Current security report: `C:\projects\ctfl-mentor\.axet-code\security\reports\2026-12-11T18-58-52-445Z.json`.
- The scan was incremental (no file changes at scan time); findings were *carried forward*. After that, the workspace was modified to apply many proposed diffs and `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` succeeded.
- Goal of this doc: give you a complete, per-item implementation checklist you can hand to another (faster) AI/editor.

---

## P0 — CRITICAL

### AXET-f144dfae — Unsigned/untrusted plugin pack installation → potential server-side RCE (when server plugins are enabled)
**Where**: `C:/projects/ctfl-mentor/server.ts` (`POST /api/plugins/install`), plus installer contract `C:/projects/ctfl-mentor/src/plugins/pluginInstaller.ts`.

**What’s wrong / impact**:
- Plugin installation is a supply-chain boundary. If an attacker reaches the install endpoint (e.g., by obtaining admin access), they can upload a malicious plugin pack that later gets executed via server plugin loading.
- Impact: RCE in the server process when server plugins are enabled.

**Required fix (complete)**:
1. **Refuse plugin installation unless trusted publisher keys are configured**:
   - Require `RW_TRUSTED_PLUGIN_PUBLISHER_KEYS` to be set (non-empty), otherwise respond `501` with a clear message.
2. **Require a signature**:
   - Require `packSignatureB64` (non-empty) in the request body; cap length (e.g., `<= 8192`).
3. **Require caller to declare the expected plugin id**:
   - Add `pluginId` field to request body.
   - Validate: non-empty, length cap (<= 64), matches the same regex as installer (`^[a-z0-9][a-z0-9_-]{0,63}$` case-insensitive).
4. **Bind signature verification to plugin id** (see AXET-d32aa2e0 below):
   - Signed message must include BOTH sha256 and plugin id with a context string.
   - Message format to standardize tooling:
     ```
     rw-plugin-pack-v1
     sha256:<64-hex>
     pluginId:<expectedPluginId>
     ```
5. **Ensure temp file cleanup always happens**:
   - Use a `finally` block so the uploaded tar.gz is removed even on error.

**Implementation checklist**:
- Update `POST /api/plugins/install` to pass `expectedPluginId` into `installPluginPack({ ... })`.
- Update `InstallPluginPackArgs` type to include `expectedPluginId`.
- Update `verifyPackSignatureOrThrow()` signature to accept `expectedPluginId` and include it in message.
- Post-extraction: verify `manifest.json` id equals `expectedPluginId`.

**Operational notes**:
- You must configure trusted keys:
  - `RW_TRUSTED_PLUGIN_PUBLISHER_KEYS` as comma-separated PEM strings and/or `file:<pem>` entries.
  - Policy: either `RW_ALLOWED_PLUGIN_IDS` allowlist or `RW_ALLOW_ALL_SIGNED_PLUGINS=true`.

---

### AXET-f710c812 — Tar extraction path traversal (tar-slip) → arbitrary file write
**Where**: `C:/projects/ctfl-mentor/src/plugins/pluginInstaller.ts` (`safeExtractTarGzToDir()` used by `installPluginPack`).

**What’s wrong / impact**:
- Malicious tar entries (`../`, absolute paths, backslashes, NUL) or link/special file types can write outside the stage dir.
- Impact: arbitrary file write; can become RCE if written into a subsequently executed/imported location.

**Required fix (complete)**:
1. **Pre-extraction listing validation** using `tar -tzf <pack>`:
   - Reject:
     - backslashes (`\\`)
     - absolute paths (`/…` or `C:/…`)
     - NUL bytes
     - traversal segments (`..` as a path segment)
     - anything resolving outside `destDir` via `path.resolve` + `path.relative` containment check
2. **Reject links and special file types**:
   - Use a listing that yields a stable “mode” token (e.g., `tar -tzvf`) and parse the *first token*’s first char.
   - Allow only `-` (file) and `d` (directory). Reject `l`, `b`, `c`, `p`, `s`, etc.
   - Do NOT rely on brittle heuristics like checking for `' -> '`.
3. **Extract with safer flags**:
   - `--no-same-owner --no-same-permissions`
   - add `--keep-old-files` as defense-in-depth so archives can’t overwrite existing files unexpectedly.
4. **Post-extraction walk validation (defense-in-depth)**:
   - Walk the extracted tree with `lstatSync`.
   - Reject any symlink.
   - Reject anything not `isFile()` or `isDirectory()`.
   - For each extracted entry, compute `realpathSync(entry)` and enforce it stays within `realpathSync(destDir)`.

---

### AXET-fc90be9b / AXET-0a5e21b3 — PATH hijack on `tar` execution
**Where**: `C:/projects/ctfl-mentor/src/plugins/pluginInstaller.ts` (tar calls); also check `C:/projects/ctfl-mentor/src/services/ttsPackInstaller.ts` if it shells out to `tar`.

**What’s wrong / impact**:
- If `execFileSync('tar', ...)` resolves via PATH, an attacker who can influence PATH (or drop a malicious `tar`) can get code execution.

**Required fix (complete)**:
1. **Never invoke `tar` by bare name**.
2. Resolve an **absolute tar path** once, then call that path for all tar operations.
3. Use a **deterministic environment** for the child process:
   - Provide a minimal PATH (e.g., `/usr/sbin:/usr/bin:/sbin:/bin`) rather than inheriting an attacker-controlled PATH.

**Windows note**:
- This repository is on Windows; if plugin install is expected to work on Windows, you need a Windows-compatible tar strategy.
  - Option A: Use Node tar libraries (no external tar binary).
  - Option B: Detect Windows and use `bsdtar.exe` bundled, or require a known tar path.
  - The aXet report assumes a POSIX tar; adjust intentionally.

---

## P1 — HIGH

### AXET-9769edf9 — Missing authz: DELETE /api/db/knowledge/:id allows unauthenticated deletion
**Where**: `C:/projects/ctfl-mentor/server.ts` (`DELETE /api/db/knowledge/:id`).

**Impact**:
- Any remote caller can delete non-official knowledge-base entries.

**Fix**:
- Gate with admin auth (same admin mechanism as other write operations).
- Do not return raw error messages.

---

### AXET-f0c35f46 — Admin authentication is a single long-lived shared secret (header)
**Where**: `C:/projects/ctfl-mentor/server.ts` (`assertAdminSecret`).

**Impact**:
- If leaked/guessed/logged, attacker gets broad admin powers.

**Fix**:
- Add per-IP throttling / temporary blocking on repeated failures.
- Enforce minimum secret length (>= 32).
- (Longer term) replace with real auth (sessions/JWT) rather than shared header.

---

### AXET-94e161a8 — Trusted key loading allows file reads within trusted keys directory
**Where**: `C:/projects/ctfl-mentor/src/plugins/pluginInstaller.ts` (`readTrustedPluginPublisherKeys`).

**Impact**:
- If env var is attacker-influenced, could read arbitrary files inside `.rw/trusted-plugin-keys`.

**Fix**:
- Restrict `file:` references to **basenames only**.
- Require `.pem` extension and safe charset.

---

### AXET-e39df2bc — Admin-secret check decoupled from intended AUTH_MODE gate
**Where**: `C:/projects/ctfl-mentor/server.ts`.

**Impact**:
- Risk of deploying admin APIs in non-personal mode relying only on the secret.

**Fix**:
- Ensure admin routes check BOTH:
  - auth mode policy (`assertAdminRouteAllowed(..., AUTH_MODE)`), and
  - admin secret.

---

### AXET-6b4f3a49 / AXET-ce5c8c53 — /api/auth/local/session discloses global session without requester binding
**Where**: `C:/projects/ctfl-mentor/src/services/localAuthApi.ts`.

**Impact**:
- Any caller can learn who is logged in (email) and loggedInAt.

**Fix options** (pick one):
- **Best**: redesign local auth to issue a cookie/token bound to requester; only return session if token is valid.
- **Fast mitigation**:
  - Do not return session details publicly. Return `{loggedIn: boolean}` only.
  - If you need details, gate behind admin auth (but ensure admin auth is actually importable from `src/auth/admin.ts` or implement the gate in localAuthApi).

---

### AXET-0aa137f2 — Login throttle is global → app-wide login DoS
**Where**: `C:/projects/ctfl-mentor/src/services/localAuthService.ts`.

**Impact**:
- Any unauthenticated attacker can lock out everyone.

**Fix**:
- Make throttle state per-identity (at least per-email): key by sha256(email), not a single global key.
- Clear only that identity’s throttle state on success.

---

### AXET-81118b36 — TTS assets manifest key pin is placeholder (bootstrap DoS)
**Where**: `C:/projects/ctfl-mentor/src/services/ttsPackInstaller.ts` (`getPinnedAssetsManifestPublicKeyBase64`).

**Impact**:
- Manifest verification will fail (DoS) leading to pressure to disable verification.

**Fix**:
- Remove placeholder.
- Require a real pinned Ed25519 public key via env var:
  - `ASSETS_MANIFEST_PINNED_PUBLIC_KEY_BASE64` (single key) OR
  - `ASSETS_MANIFEST_PINNED_PUBLIC_KEYS_JSON` + `ASSETS_MANIFEST_PUBLIC_KEY_ID` (rotation).
- Validate base64 decodes to exactly 32 bytes.

---

### AXET-864f9f26 — Unauthenticated local inference DoS
**Where**: `C:/projects/ctfl-mentor/server.ts` (`POST /api/local-ai/generate`).

**Impact**:
- Remote callers can burn CPU/GPU.

**Fix**:
- Add opt-in flag e.g. `LOCAL_AI_PUBLIC_ENABLED=true`.
- Add per-IP rate limit (windowed counter + Retry-After).
- Keep global concurrency cap.

---

### AXET-a3f9b842 — syllabus-admin PDF import unbounded upload + parse DoS
**Where**: `C:/projects/ctfl-mentor/src/server-plugins/syllabus-admin.ts`.

**Impact**:
- Large/malicious PDFs can exhaust memory/CPU and bloat DB.

**Fix**:
- Multer file size limits.
- Validate PDF (mime/name + `%PDF` header).
- Cap extracted text persisted.
- Avoid returning raw errors.

---

## P2 — MEDIUM

### AXET-ae03177d — /api/plugins admin-only guarded only by shared secret
**Fix**:
- Add auth-mode guard too (`assertAdminRouteAllowed(null, AUTH_MODE)`), and ideally migrate to real admin auth.

### AXET-dbf73c53 — manifest.json read/parse unbounded
**Fix**:
- Add stat size cap (e.g. 256KiB) before read+parse.

### AXET-d32aa2e0 — Signature verification should bind pluginId + context
**Fix**:
- Use `rw-plugin-pack-v1` context and include pluginId (see AXET-f144dfae section).

### AXET-cf52a8df — hashing pack reads full file into memory
**Fix**:
- Stream hash in chunks.

### AXET-d23d5e27 — brittle tar output parsing
**Fix**:
- Parse first token of mode (not whole line), and add post-extraction filesystem walk validation.

### AXET-265b4a6b — logout CSRF / no requester binding
**Fix**:
- Require existing session.
- Same-origin check using Origin/Referer for browser requests.

### AXET-510723dd — throttle reset behavior weak (if global)
**Fix**:
- This is largely addressed by per-email throttle keys; if you keep any global state, don’t fully reset on success.

### AXET-b0ea2a9e — local model file loading: untrusted native parsing surface
**Fix**:
- Restrict to `./models` dir.
- Reject symlinks.
- Add size cap.
- Check GGUF magic `GGUF` before passing to native binding.

---

## P3 — LOW

### AXET-6fe9d118 — user enumeration via distinct login errors
**Fix**:
- Make login failure messages uniform.
- Do a dummy password verification when no user exists.

---

## Verification / acceptance criteria
After implementing the above, run:
- `npm run lint`
- `npx tsc --noEmit`
- `npm test`
- `npm run build`
- Re-run `aXet.security_scan` twice:
  1) incremental (default)
  2) full: `mode: "full"` once changes are in place and tests pass

Expected: `critical: 0` and no re-opened plugin install/extraction findings.
