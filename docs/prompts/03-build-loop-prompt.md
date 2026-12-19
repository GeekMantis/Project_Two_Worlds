# Build Loop Prompt

> Use at the start of each working session in VS Code with GitHub Copilot in **Agent mode**, after Prompt 2 has created the repository and backlog.

---

Read `docs/GDD.md` and the **Two Worlds Roadmap** project board. Pick the next Task in the **Ready** column that has no open dependencies.

1. Summarize the Task and your plan.
2. Create the branch `feature/T<number>-short-name`.
3. Implement the Task, following the architecture rules in `CONTRIBUTING.md` and the design document.
4. Write or update unit tests for any game logic.
5. Run the tests and the build, and fix any failures.
6. Open a pull request that closes the issue, using Conventional Commits.
7. Move the issue to **In Review** and tell me how to test it in the browser.

If the Task is too large for one session, split it into smaller Tasks first and ask me to confirm before continuing.
