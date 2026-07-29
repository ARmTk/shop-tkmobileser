# Project Delivery Rules

- For every change that affects application code, runtime configuration, dependencies, or deployment behavior, run the relevant automated checks on the VPS.
- After the VPS checks pass, deploy the verified artifact to the production VPS before considering the task complete.
- Before each production deployment, create and verify a fresh database and runtime-files backup.
- Keep a rollback image and the previous application source until post-deployment verification succeeds.
- After deployment, verify the production container, startup logs, local HTTP response, public HTTPS response, TLS validation, and any behavior changed by the task.
- If deployment or verification fails, roll back production and report the failure.
- Do not push commits, branches, tags, or other refs to any remote repository unless the user explicitly authorizes that push.
