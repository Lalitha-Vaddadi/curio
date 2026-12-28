---
name: security-audit-18
description: >-
  Run a Cloudflare-style, evidence-backed 18-point security audit across the
  Curio codebase (c:\Users\lalit\study app) using coordinated low-token domain
  subagents and a supervisor coordinator.
---

# Curio 18-Point Security Audit Skill

Adapted from the multi-phase verification model (`github.com/cloudflare/security-audit-skill`):
every finding must cite exact `file:line` evidence and survive an attempt to disprove it
before being marked confirmed.

## The 18 Security Categories

1. SQL injection
2. Cross-site scripting (XSS)
3. Cross-site request forgery (CSRF)
4. Server-side request forgery (SSRF)
5. Misconfigured CORS
6. Remote code execution (RCE)
7. Prompt injection
8. Session hijacking
9. Exposed API keys / secrets
10. Unauthenticated endpoints
11. Mass assignment
12. Unverified webhooks
13. Public storage buckets / unsafe file serving
14. No input validation
15. No file upload validation
16. Excessive AI permissions
17. Privilege escalation
18. Authentication bypass

## 6-Phase Verification Workflow

1. **Scope Inventory**: Assign exact file boundaries to Security, Frontend, Backend, and API subagents.
2. **Candidate Hypothesis**: Scan code line-by-line for dangerous sinks, missing auth guards, unvalidated inputs, and config drift.
3. **Evidence Extraction**: Record exact file paths, symbol names, and line ranges.
4. **Disproval Attempt**: Check upstream middleware, Pydantic validators, ORM parameterization, and caller constraints to rule out false positives.
5. **Cross-Layer Correlation**: Supervisor Coordinator matches frontend calls against API routes, backend services, and deployment config.
6. **Scale Rating & Remediation Plan**:
   - **CRITICAL**: Directly exploitable unauthenticated compromise, secret leak, RCE, SQLi, or full auth bypass.
   - **HIGH**: Exploitable privilege escalation, IDOR, XSS, SSRF, or unsafe upload/CORS combination.
   - **MEDIUM**: Defense-in-depth gap, weak validation, session exposure, or AI prompt boundary weakness.
   - **LOW**: Hardening improvement or informational security hygiene item.
   - **SAFE / N/A**: Verified protected or not present in this architecture.
