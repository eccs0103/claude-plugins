---
name: portable-tooling
description: Use on Windows when a task needs a toolchain the PC does not have — PyTorch, CUDA, CuPy, Hugging Face models, any SDK or CLI beyond the globally installed runtimes — or before installing anything, so the PC stays exactly as it was (zero footprint).
---

# Portable tooling

The PC must be exactly the same before and after the task.

## The rule

- The runtimes the user already installed globally (for example Node, .NET, Python with uv, Go) are used as they are. Packages a task adds to them (a venv, `node_modules`) still live in the work folder.
- Every other tool lives inside the work folder, under `<work folder>\tools\`.
- No winget, MSI or Store installs. No PATH, environment-variable or registry writes.
- Caches and TEMP are redirected **per process only** (`scripts/env.ps1` does it).
- Never touch the Windows Store `python` App Execution Alias. It is part of the "before" state.
- Ask before deleting data the user downloaded.

## Steps

1. **Snapshot before**, once per work folder:
   `& "${CLAUDE_SKILL_DIR}\scripts\snapshot.ps1" -Root <work folder> -Label before`
2. **Every tool call** starts by dot-sourcing the environment:
   `. "${CLAUDE_SKILL_DIR}\scripts\env.ps1" -Root <work folder>`
3. **Install** inside `tools\`:
   - Python packages: a venv in `tools\venv` made with the global uv.
   - PyTorch with CUDA: install from the CUDA index **only**: `--index-url https://download.pytorch.org/whl/cu128`. With `--extra-index-url`, uv prefers PyPI and installs the CPU build.
   - Check: `torch.cuda.is_available()` plus one GPU matmul.
4. **Snapshot after** each install step (`-Label after-<step>`), then diff:
   `& "${CLAUDE_SKILL_DIR}\scripts\diff.ps1" -Root <work folder> -After after-<step>`
   The result must be `IDENTICAL outside %TEMP%`. The `%TEMP%` churn is other programs; review it only if a name looks like ours.
5. **Removal:** delete the tool folders, snapshot again, diff again.

## What env.ps1 redirects

`UV_CACHE_DIR`, `UV_PYTHON_INSTALL_DIR`, `UV_PYTHON_BIN_DIR`, `UV_TOOL_DIR`, `UV_TOOL_BIN_DIR`, `PIP_CACHE_DIR`, `XDG_CACHE_HOME`, `HF_HOME`, `TORCH_HOME`, `TORCHINDUCTOR_CACHE_DIR`, `CUDA_CACHE_PATH`, `CUPY_CACHE_DIR`, `MPLCONFIGDIR`, `TEMP`/`TMP`. It also sets uv to never touch the registry, PATH or its own config, and puts `tools\` and `tools\venv\Scripts` first on this process's PATH.

## What snapshot.ps1 records

User and machine PATH and variable names; the HKLM/HKCU `…\Uninstall` keys; Python registry keys; the top level of `%LOCALAPPDATA%`, `%APPDATA%`, `%USERPROFILE%`, `.cache`, `Programs`, `WindowsApps`, the pip/uv/Python folders and the user `%TEMP%`; where `python`, `python3`, `py`, `uv` and `pip` resolve.

## Gotchas

- A long job started from Claude Code dies when the IDE closes. Start it as an independent process (a hidden `pwsh`; `workflow:long-job-watch`).
- A small laptop GPU spills into shared memory above its batch limit and gets many times slower. Find the limit with a short probe before a long run.
