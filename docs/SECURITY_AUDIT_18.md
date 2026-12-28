# Curio 18-Point Security Audit Report

**Scope:** `c:\Users\lalit\study app` (Curio backend, API, frontend, and deployment manifests)  
**Methodology:** Adapted from `github.com/cloudflare/security-audit-skill` (multi-phase line-by-line review + false-positive disproval + cross-layer supervisor verification)  
**Orchestration Team (defined in `.agents/`):**
- [security-auditor.md](../.agents/agents/security-auditor.md) — Auth, session, CORS/CSRF, storage, secrets
- [backend-auditor.md](../.agents/agents/backend-auditor.md) — SQLi, SSRF, RCE, prompt injection, AI perms, service-layer authz
- [api-auditor.md](../.agents/agents/api-auditor.md) — Routers, Pydantic validation, upload handling, rate limits
- [frontend-auditor.md](../.agents/agents/frontend-auditor.md) — XSS, token storage, service worker, client validation/gates
- [supervisor-coordinator.md](../.agents/agents/supervisor-coordinator.md) — Cross-layer synthesis & false-positive filtering
- [security-audit-18 SKILL.md](../.agents/skills/security-audit-18/SKILL.md) — Project-local audit rubric

---

## Summary Scorecard (18 / 18 Categories)

| # | Category | Severity | Status | Evidence (`file:line`) | Recommended Remediation |
|---|---|---|---|---|---|
| 1 | SQL injection | **SAFE** | Verified Safe | `backend/app/services/feed_service.py:426-472` | All queries use bound SQLAlchemy ORM filters; optionally escape `%`/`_` in `ilike` search terms. |
| 2 | Cross-site scripting (XSS) | **SAFE** | Narrowed / Safe | `frontend/src/components/discover/ReelVideoCanvas.tsx:31`, `frontend/src/components/discover/LessonDetailModal.tsx:260-262` | React escapes all rendered text; URLs only enter `<video>`/`<img>`. Enforce `https://`/`/media/` URI scheme checks (#14). |
| 3 | Cross-site request forgery (CSRF) | **SAFE** | Verified Safe | `frontend/src/lib/api.ts:30-32`, `backend/app/security.py:19`, `backend/app/main.py:55` | Bearer-header auth (`Authorization: Bearer`) without cookies prevents CSRF; set `allow_credentials=False` in `main.py:55`. |
| 4 | Server-side request forgery (SSRF) | **SAFE** | Verified Safe | `backend/app/services/ai_tutor_service.py:243,257`, `backend/app/services/storage_service.py:69,93-112` | Outbound HTTP calls only use server-configured AI/Cloudinary/S3 endpoints; user `video_url` is not fetched server-side. |
| 5 | Misconfigured CORS | **LOW** | Verified Gap | `backend/app/config.py:19,56-57`, `backend/app/main.py:52-58`, `render.yaml:23-24` | Require explicit non-localhost `CORS_ORIGINS` in `production` startup checks; set `allow_credentials=False`. |
| 6 | Remote code execution (RCE) | **SAFE** | Verified Safe | `backend/app/services/storage_service.py:12,17-55` | No `eval`/`exec`/`subprocess`/`pickle`; uploads enforce extension allowlist, magic bytes, and UUID filenames. |
| 7 | Prompt injection | **MEDIUM** | Verified Gap | `backend/app/services/ai_tutor_service.py:115-150,244-264` | System prompt, lesson body/sources, notes, and user history/question are concatenated into a single `user` string. Separate `systemInstruction` / `role: "system"` and delimit untrusted inputs. |
| 8 | Session hijacking | **MEDIUM** | Verified Gap | `backend/app/config.py:17`, `backend/app/security.py:60-77`, `frontend/src/lib/api.ts:13-18`, `frontend/src/context/AuthContext.tsx:102-106`, `frontend/nginx.conf:1-2` | 7-day non-revocable JWTs in `localStorage`; `logout()` is client-only; `AiTutorDrawer`/`LibraryPage` keep stale in-memory state after logout; self-hosted Compose Nginx listens on HTTP `:80`. Add shorter TTL / revocation list and clear state on logout. |
| 9 | Exposed API keys / dev defaults | **MEDIUM** | Verified Gap | `backend/app/config.py:9,15`, `backend/app/main.py:21-22`, `backend/app/seed.py:168`, `.gitignore:2-4` | No live third-party secrets committed, but `app_env` defaults to `"development"`, `main.py` only rejects one exact `jwt_secret` string in `production`, `seed.py` hardcodes `"CurioCreator#2026"`, and `.gitignore` misses `.env.*`. |
| 10 | Unauthenticated endpoints | **MEDIUM** | Verified Gap | `backend/app/routers/lessons.py:225-249`, `backend/app/routers/tutor.py:14-20`, `backend/app/routers/quizzes.py:15-36` | `/lessons/{id}/view` and `/share` allow unauthenticated metric tampering; `/tutor/ask` allows unauthenticated LLM calls; `/quizzes/*` permits guest access. Require auth or strong signed quotas/rate limits. |
| 11 | Mass assignment | **SAFE** | Verified Safe | `backend/app/routers/users.py:35-48`, `backend/app/routers/lessons.py:73-86`, `backend/app/services/library_service.py:204-209` | Explicit allowlisted ORM attribute assignments everywhere; no blind `**model_dump()` or `setattr()`. |
| 12 | Unverified webhooks | **N/A** | Verified N/A | `backend/app/routers/` | No inbound webhook endpoints exist. |
| 13 | Public storage buckets / media | **MEDIUM** | Verified Gap | `backend/app/main.py:60-62`, `backend/app/services/storage_service.py:80,101-118`, `render.yaml:25-26` | `/media` is mounted unauthenticated; `render.yaml` defaults `STORAGE_BACKEND: local`; S3/CDN URLs assume public bucket read access and trust `file.content_type`. Use private buckets with signed/CDN URLs in prod. |
| 14 | No input validation | **HIGH** | Verified Gap | `backend/app/schemas.py:141,281,477,143,149,338-339` | `avatar_url` and `video_url` lack URL scheme validation (allowing `javascript:` or private URLs); `TutorMessageTurn.content` has no `max_length`; several lists/dicts/cursors lack upper bounds and IDs/texts accept whitespace-only inputs. |
| 15 | No file upload validation | **LOW** | Disproved / Narrowed | `backend/app/routers/lessons.py:50-56` -> `backend/app/services/storage_service.py:17-118` | Service layer already enforces extension allowlist, 50 MB size limit, magic-byte validation, and UUID filenames. Remaining gap: `storage_service.py:80,105` passes untrusted `file.content_type` to Cloudinary/S3 and buffers whole upload in memory. |
| 16 | Excessive AI permissions | **LOW** | Verified Gap | `backend/app/services/ai_tutor_service.py:12-112,242-270` | Safe on tools/writes (no LLM tool-calling or DB writes; bounded context queries). Missing `maxOutputTokens`/`max_tokens` caps and char budgets for DB-loaded lesson/note text. |
| 17 | Privilege escalation / AuthZ | **MEDIUM** | Verified Cross-Layer Gap | `backend/app/routers/users.py:131` + `lessons.py:70-71`; `users.py:80-111`; `lessons.py:190-370`; `ai_tutor_service.py:28`; `library_service.py:72,238,366,473`; `feed_service.py:423,469,502,594` | (1) Posting a lesson auto-sets `is_creator=True`, which bypasses `profile_public=False` in `users.py:131`; (2) `/creators` and `/creators/public-collections` ignore privacy flags; (3) 8 lesson endpoints + AI tutor + library/search queries omit `status == "published"` / `moderation_status == "approved"`; (4) public collection lookups omit `User.deleted_at.is_(None)`. |
| 18 | Authentication bypass & rate-limit abuse | **CRITICAL** | Verified Gap | `render.yaml:11-14,45-46`, `backend/app/main.py:23-26`, `backend/app/seed.py:168`, `backend/app/routers/auth.py:103-192`, `backend/app/security.py:92-116,178` | (1) **CRITICAL:** `render.yaml` sets `AUTO_SEED_IF_EMPTY="true"` + `APP_ENV=production` and `main.py` calls `force_in_prod=True`, seeding 4 `email_verified=True` creator accounts with public password `"CurioCreator#2026"`. (2) **HIGH:** `/register` returns a valid JWT before email verification and `get_current_user` does not require `email_verified=True`. (3) **HIGH:** `security.py:178` trusts spoofable `X-Forwarded-For` header index `0` for rate limits, OTP verify has no failed-attempt lockout, and `/verify-email` + `/resend-verification` return `404` enabling email enumeration. |

---

## Priority Remediation Order

### P0 — Fix Before Public Traffic
1. **Disable production auto-seed (`#18` CRITICAL):** Set `AUTO_SEED_IF_EMPTY: "false"` in `render.yaml`, remove `force_in_prod=True` in `backend/app/main.py:26`, and remove/randomize `"CurioCreator#2026"` in `backend/app/seed.py:168` (plus rotate/disable seeded creator credentials in your live Neon DB).
2. **Close pre-verification JWT & rate-limit bypass (`#18` HIGH):** Require `email_verified` before granting an active session when `REQUIRE_EMAIL_VERIFICATION=true` (and set `REQUIRE_EMAIL_VERIFICATION: "true"` in `render.yaml`), fix `_client_key` in `backend/app/security.py:178` so callers cannot spoof `X-Forwarded-For`, add per-account OTP attempt lockouts (e.g. max 5 tries), and normalize 404 responses on auth endpoints.
3. **Validate URLs & AI message sizes (`#14` HIGH):** Add `@field_validator` rules for `avatar_url` and `video_url` (`https://` or `/media/` only) and bound `TutorMessageTurn.content` (`max_length=2000`) in `backend/app/schemas.py`.

### P1 — Next Security Sprint
4. **Fix AuthZ & unpublished/privacy leaks (`#17` MEDIUM):** Remove the `is_creator` bypass from `profile_public` in `users.py:131`, enforce `public_collections` and `User.deleted_at.is_(None)` on `/creators*` and collection queries, and enforce `status == "published"` + `moderation_status == "approved"` across `lessons.py`, `ai_tutor_service.py`, `library_service.py`, and `feed_service.py`.
5. **Lock down unauthenticated mutating/LLM routes & prod storage (`#10`, `#13` MEDIUM):** Require `get_current_user` on `/api/tutor/ask`, `/view`, and `/share`, configure S3 in prod (`STORAGE_BACKEND=s3`) with private buckets/presigned URLs, and derive upload `ContentType` from magic bytes/extension rather than `file.content_type`.
6. **Harden AI prompt boundary, sessions & secrets (`#7`, `#8`, `#9` MEDIUM):** Use `systemInstruction` / `role: "system"` in `ai_tutor_service.py`, shorten JWT lifetime or add token revocation + full React state clearing on logout, and strengthen `JWT_SECRET` startup checks + `.gitignore`.

### P2 — Defense-in-Depth Hardening
7. **CORS, AI token caps & frontend hygiene (`#1`, `#5`, `#15`, `#16` LOW):** Set `allow_credentials=False` in `main.py:55`, add `maxOutputTokens`/`max_tokens` to Gemini/OpenAI requests, add security headers (`CSP`, `X-Frame-Options`, `nosniff`) in `frontend/vercel.json` / `nginx.conf`, and `encodeURIComponent()` path/query params in `DiscoverPage.tsx` / `CreatorProfilePage.tsx`.
