---
name: lf-convert
description: Use when a project should use LF line endings and is not fully LF, or when git warns that CRLF will be replaced.
---

# LF convert

Converts every tracked file of a project to LF and writes the settings that keep it LF.

## Steps

1. **Dry run:** `node "${CLAUDE_SKILL_DIR}/scripts/lf.mjs" <project folder>`. It lists what it would do.
2. **Apply:** the same command with `--write`. It:
   - writes `.gitattributes` (`* text=auto eol=lf`) and `.editorconfig` (`[*]` → `end_of_line = lf`) when missing;
   - converts every tracked file that `git ls-files --eol` shows as `w/crlf`;
   - only reports a `.gitattributes`, `.editorconfig` or Prettier config that exists without LF (merge those by hand, keep their other settings).
3. **Index CRLF** (`i/crlf`) needs `git add --renormalize .`, a git write: propose it, run it only on the user's explicit ask.
4. **Verify:** run the dry run again. Done when it reports 0 CRLF files.

## Notes

- The usual source of CRLF is `core.autocrlf=true`. Tell the user once that `git config --global core.autocrlf false` is theirs to run (a git write).
- Git Bash `grep -c $'\r'` strips the CR, so it cannot check line endings. Use the script or `git ls-files --eol`.
- Add explicit `binary` lines to `.gitattributes` only for a type git's auto-detection gets wrong. Don't add a formatter that isn't there.
