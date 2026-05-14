# ibaAnalyzer MCP Server

[![Node.js](https://img.shields.io/badge/node-%E2%89%A5%2020-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-1.x-blue)](https://modelcontextprotocol.io/)
[![Platform](https://img.shields.io/badge/platform-Windows-0078D6?logo=windows&logoColor=white)](#requirements)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](#license)

A [Model Context Protocol](https://modelcontextprotocol.io/) server that wraps the [ibaAnalyzer](https://www.iba-ag.com/) command-line interface so an LLM client (Claude Code, Claude Desktop, etc.) can drive measurement-data analysis end-to-end:

- 📂 Open `.dat`, `.hdq`, and `.pdo` files (with optional passwords)
- 🗄️ Run SQL / trend-SQL / overview-SQL queries
- 📤 Extract data to `.csv`, `.parquet`, `.tdms`, `.mat`, `.txt`, ...
- 📄 Generate `.pdf`, `.htm`, `.rtf`, `.xls`, `.tiff`, `.jpg` reports
- 🔁 Auto-reload files in a running ibaAnalyzer instance
- 🔍 Inspect and stop running ibaAnalyzer processes

Built on `@modelcontextprotocol/sdk`, Node.js ≥ 20, ESM, with `zod` schemas. **No TypeScript, no build step.**

---

## Requirements

- **Windows** — ibaAnalyzer is a Windows-only product
- **Node.js ≥ 20**
- **ibaAnalyzer** installed (default location: `C:\Program Files\iba\ibaAnalyzer\ibaAnalyzer.exe`)
- Optional ibaAnalyzer licenses, depending on which tools you use:
  - `ibaAnalyzer-DB-Read` — `run_sql_query`, `run_trend_sql_query`, `run_overview_sql_query`
  - `ibaDatCoordinator-DB` — `extract_to_database`
  - `ibaDatCoordinator-File-Extract` — `extract_to_file`

---

## Install

```PowerShell
git clone https://github.com/mrwan84/MCP-Server-ibaAnalyzer.git
cd MCP-Server-ibaAnalyzer
npm install
```

---

## Configure the exe path (optional)

The server auto-discovers `ibaAnalyzer.exe` in this order:

1. `%IBAANALYZER_EXE%` (explicit override)
2. `%ProgramFiles%\iba\ibaAnalyzer\ibaAnalyzer.exe`
3. `%ProgramFiles(x86)%\iba\ibaAnalyzer\ibaAnalyzer.exe`

Set `IBAANALYZER_EXE` if your install lives elsewhere:

```PowerShell
$env:IBAANALYZER_EXE = "D:\Tools\iba\ibaAnalyzer\ibaAnalyzer.exe"
```

---

## Register with Claude Code

Add an entry to your project's `.mcp.json` (or merge into your existing one):

```JSON
{
  "mcpServers": {
    "ibaanalyzer": {
      "command": "node",
      "args": ["C:\\path\\to\\MCP-Server-ibaAnalyzer\\src\\index.js"]
    }
  }
}
```

Then in a Claude Code session:

```text
/mcp
```

You should see the `ibaanalyzer` server listed with **22 tools**.

> \[!TIP]
> For Claude Desktop, add the same `mcpServers` block to `%APPDATA%\Claude\claude_desktop_config.json`.

---

## Tool catalog (22 tools)

### File / dataset

| Tool                      | What it does                                                                 |
| ------------------------- | ---------------------------------------------------------------------------- |
| `open_analysis`           | Open `.dat`/`.hdq` files plus optional `.pdo` analysis. Detached by default. |
| `open_with_reuse`         | Adds `/reuse` so an existing instance is refreshed in place.                 |
| `append_files`            | Adds `/append` to concatenate data files along the X axis.                   |
| `open_password_protected` | Accepts `{file, password, user?}` tuples; never logs passwords.              |
| `open_hd_query`           | Open a `.hdq` HD-Server query, optionally with user/password.                |

### Print / report / extract

| Tool                  | What it does                                                                         |
| --------------------- | ------------------------------------------------------------------------------------ |
| `print_analysis`      | `/print` to the Windows default printer. Synchronous.                                |
| `generate_report`     | `/report` or `/report:<file>`. Supports `.pdf .htm .html .rtf .tiff .tif .jpg .xls`. |
| `extract_to_file`     | `/extract:<file>` to `.dat .txt .csv .cfg .tdms .parquet .mat`.                      |
| `extract_to_database` | `/extract` using the DB connection stored in the `.pdo`.                             |

### SQL / database

| Tool                     | What it does                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `run_sql_query`          | `/sql:<file.sql>[;sync:<field>]`; optionally chain `overviewSqlFile` and `reportOutput`. |
| `run_trend_sql_query`    | `/trendsql:<file.sql>[;sync:<field>;msec]`.                                              |
| `run_overview_sql_query` | `/overviewsql:<file.sql>[;sync:<field>;msec]`.                                           |
| `load_analysis_from_db`  | `/dbPDO:<name>` to load a stored analysis.                                               |

### File tree, live, language

| Tool                  | What it does                                                              |
| --------------------- | ------------------------------------------------------------------------- |
| `load_file_tree`      | `/filetree:<exported.txt>`.                                               |
| `auto_reload_files`   | `/autoreload` (detached).                                                 |
| `load_new_files`      | `/loadnewfiles` (detached).                                               |
| `start_with_language` | `/english /german /french /spanish /russian /chinese /italian /japanese`. |
| `start_no_minmax`     | `/nominmax`.                                                              |

### System utilities

| Tool                     | What it does                                                             |
| ------------------------ | ------------------------------------------------------------------------ |
| `check_installation`     | Resolve exe path + file version via PowerShell `(Get-Item).VersionInfo`. |
| `list_running_instances` | `tasklist` snapshot of `ibaAnalyzer.exe` processes.                      |
| `stop_instances`         | `taskkill` by PID list or with `all:true`. Never defaults to killing.    |
| `validate_files`         | Pre-flight check (path, existence, extension, readability). No spawn.    |

---

## Example: generate a PDF report

Just ask Claude:

> Generate a PDF report from `C:\data\KW42.dat` using the analysis `C:\analysis\Konfig.pdo`, save it to `C:\out\KW42_report.pdf`.

Claude will call `generate_report` with:

```jsonc
{
  "dataFiles": ["C:\\data\\test.dat"],
  "analysisFile": "C:\\analysis\\Konfig.pdo",
  "outputPath": "C:\\out\\test_report.pdf",
}
```

> \[!NOTE]
> `/report` only produces a file when the `.pdo` has a **report layout** configured.
> Open the `.pdo` once in ibaAnalyzer (File → Report), define a layout, and save.

---

## Safety notes

- All file paths must be **absolute** and pass an extension whitelist before any process spawns.
- The spawn layer always uses array-form arguments — no shell, no interpolation.
- Switch values are quoted (`/sql:"..."`) so paths with spaces work; values containing `"` or `|` are rejected at validation time.
- Passwords are never echoed back in tool responses, stdout, or stderr capture.
- `stop_instances` requires explicit PIDs or `all:true`; it never kills by default.

---

## Develop

```PowerShell
npm test              # 18 argument-builder unit tests
node src/index.js     # run the server on stdio (Ctrl+C to exit)
node test/smoke.js    # boot the server in-process and call a few tools
```

### Project layout

```
src/
├── index.js              # stdio entry point (#!/usr/bin/env node)
├── server.js             # builds the McpServer, registers tools
├── ibaAnalyzer.js        # spawn wrapper (runCli, runDetached)
├── paths.js              # exe discovery + path validation
├── args.js               # /sql, /extract, /report builders (pure)
├── processes.js          # tasklist / taskkill / PowerShell helpers
└── tools/
    ├── file.js           # open_analysis, append_files, password-protected, hd_query
    ├── print.js          # print_analysis
    ├── report.js         # generate_report
    ├── extract.js        # extract_to_file, extract_to_database
    ├── sql.js            # run_sql_query, run_trend_sql_query, run_overview_sql_query
    ├── database.js       # load_analysis_from_db
    ├── tree.js           # load_file_tree
    ├── live.js           # auto_reload_files, load_new_files
    ├── language.js       # start_with_language, start_no_minmax
    └── system.js         # check_installation, list_running_instances, stop_instances, validate_files
test/
├── args.test.js          # 18 unit tests for argument builders
├── smoke.js              # in-memory MCP client smoke test
└── report-run.js         # manual /report invocation against a real .dat
```

---

## Contributing

Issues and pull requests are welcome — please open an issue first for anything larger than a typo fix.

Useful checks before opening a PR:

```PowerShell
npm test           # unit tests must stay green
node test/smoke.js # smoke test must list 22 tools
```

---

## Reference

The tool catalog is derived from **ibaAnalyzer Manual Part 1 (v8.2)**, sections 3.3.2.\* "Starting with command line". Switch semantics (combinations, license requirements) are documented there.

This project is not affiliated with or endorsed by [iba AG](https://www.iba-ag.com/). "ibaAnalyzer", "ibaDatCoordinator", and related names are trademarks of iba AG.

---

## License

[MIT](LICENSE)
