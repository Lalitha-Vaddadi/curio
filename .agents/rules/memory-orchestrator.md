---
trigger: always_on
description: Project memory and orchestrator iteration log rules for Curio (c:\Users\lalit\study app)
---

# Curio Memory & Iteration Protocol

1. All persistent working notes, subagent findings, and iteration outputs MUST be written inside `c:\Users\lalit\study app\memory\`.
2. **Subagent rule:** Domain subagents (`curio-security-auditor`, `curio-backend-auditor`, `curio-api-auditor`, `curio-frontend-auditor`, `curio-supervisor-coordinator`, `curio-ui-designer`) may add or update their own scoped notes under `memory/agents/<agent-name>.md`, or return structured summaries to the coordinator, and MUST NOT overwrite `memory/LATEST_UPDATE.md`.
3. **Main Orchestrator rule:** After every completed iteration or improvement, the **main orchestrator** MUST update **`c:\Users\lalit\study app\memory\LATEST_UPDATE.md`** as the single authoritative latest state snapshot (including what changed, verification results, deployed/git status, and open next steps).
4. **Git policy:** `memory/` and `graphify.html` / `graphify-out/graph.html` are git-ignored by default so local agent memory iterations and visualizer refreshes do not pollute Git history or trigger redundant Vercel/Render cloud builds unless explicitly requested.
