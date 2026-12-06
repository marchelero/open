---
description: "Review Terraform/CloudFormation/Pulumi: state safety, blast radius, drift, secrets, least privilege."
agent: iac-reviewer
---

# /iac-review

IaC to review: $ARGUMENTS

## What to check

- Plan/apply blast radius and what is destructive.
- Remote state, locking, no secrets in state or vars.
- Least-privilege IAM; no wildcard actions/resources.
- Tagging, drift detection, rollback path.

## Output

Findings ordered by severity, each with file:line and a concrete fix. If the code is clean, say so and name the residual risks.
