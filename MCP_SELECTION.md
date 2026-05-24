# MCP Selection Sheet

## Active MCP Servers
- `sqlite`
  - Purpose: Direct interaction with the local SQLite database used by the escalation engine.
  - Benefit: Allows AI agents to inspect and update the data model directly, validate schema creation, and verify query results.

- `filesystem`
  - Purpose: Read and write repository source code, documentation, and configuration files.
  - Benefit: Enables AI-assisted code generation, documentation updates, and artifact creation across the project.

- `github`
  - Purpose: Track repository metadata, branch state, and support pull request / code review artifacts.
  - Benefit: Allows AI agents to reference repository history, align changes with the git workflow, and generate review documentation.
