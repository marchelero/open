---
description: "Review Kubernetes manifests and Helm charts: resources, probes, security context, rollout strategy."
agent: k8s-reviewer
---

# /k8s-review

Manifests or charts to review: $ARGUMENTS

## What to check

- requests/limits set; QoS class intentional.
- liveness vs readiness vs startup probes correct.
- securityContext: non-root, no privileged, read-only FS, dropped caps.
- PDB, rollout strategy, HPA, network policy.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.
