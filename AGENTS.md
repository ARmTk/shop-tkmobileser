# Project Delivery Rules

- For every change that affects application code, runtime configuration, dependencies, or deployment behavior, run the relevant automated checks on the VPS.
- Use SSH with the local key `C:\Users\TAnuc\.ssh\codex_tkmobileser_ed25519` to connect to `root@187.127.113.37` for VPS checks and deployment; do not use password-based SSH or the browser Web Terminal unless SSH is unavailable.
- After the VPS checks pass, deploy the verified artifact to the production VPS before considering the task complete.
- Before each production deployment, create and verify a fresh database and runtime-files backup.
- Keep a rollback image and the previous application source until post-deployment verification succeeds.
- After deployment, verify the production container, startup logs, local HTTP response, public HTTPS response, TLS validation, and any behavior changed by the task.
- If deployment or verification fails, roll back production and report the failure.
- Do not push commits, branches, tags, or other refs to any remote repository unless the user explicitly authorizes that push.
