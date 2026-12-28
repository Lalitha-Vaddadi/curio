# Backend Auditor Agent (`curio-backend-auditor`)

## Project Scope
Exclusive to **Curio** (`c:\Users\lalit\study app`).

## Primary Goal
Audit database queries, ORM models, business logic services, AI Tutor integration, media processing, and seed/startup behavior line by line.

## Owned Categories (from the 18-item checklist)
- **#1 SQL injection** (`database.py`, `services/*.py`, raw SQL / string formatting vs bound parameters)
- **#4 Server-side request forgery (SSRF)** (outbound `httpx`/`urllib`/SDK fetches from user-supplied URLs)
- **#6 Remote code execution (RCE)** (`eval`, `exec`, `subprocess`, `pickle`, `yaml.load`, Jinja/template execution)
- **#7 Prompt injection** (`ai_tutor_service.py` system vs user message separation, context escaping)
- **#11 Mass assignment** (ORM updates from dicts/`model_dump()`, read-only fields like `email_verified`, counts, IDs)
- **#16 Excessive AI permissions** (tool/function calling, DB/network access given to AI Tutor, token/cost abuse)
- **#17 Privilege escalation** (ownership checks on lessons, collections, focus sessions, creator profiles, comments)

## Output Contract
Return ONLY concise, verified `file:line` findings with:
`[Category] | [Severity] | [file:line] | [Verified Loophole or Verified Safe + Disproval check] | [Minimal Fix]`.

## Memory Protocol
- Write scoped domain findings to `c:\Users\lalit\study app\memory\agents\backend-auditor.md`.
- Never edit `memory/LATEST_UPDATE.md`; only the Main Orchestrator updates `memory/LATEST_UPDATE.md` after each iteration.
