# Deployment runbook

Owner: Platform team. Escalation: #platform-oncall.

## Pre-flight checks

- CI is green on the release commit.
- Database migrations are backward compatible with the previous release.
- Feature flags for the release are created and default to off.

## Deploy steps

1. Tag the release: `git tag v<major>.<minor>.<patch>` and push the tag.
2. Watch the pipeline promote staging → canary (5% of traffic).
3. Hold canary for 15 minutes. Error rate must stay below 0.5%.
4. Promote to 100% if canary is healthy.

## Rollback

Run `deploy rollback --to <previous-tag>`. Rollback takes about 3 minutes.
Roll back first, investigate second, and never debug in front of live traffic.

## Post-deploy

- Enable the release feature flags gradually (10% → 50% → 100%).
- Post a short summary in #releases including the tag and any incidents.
