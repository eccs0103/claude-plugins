---
name: long-job-watch
description: Use when a job will run longer than about an hour (AI training, unpacking, a big build or scan) and the user wants it followed to the end, paused or resumed.
---

# Long job watch

After about an hour without a turn, the prompt cache expires and the next wake rereads the whole context at full price: on a usage-limited plan one cold wake can cost a visible share of the weekly limit, while a warm tick costs little. So the watch must wake **inside** the cache hour, as cheaply as possible, and never wake for nothing.

## What fails

| Tried                                               | Why it fails                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Background bash watchers (`run_in_background` loops) | A low-RAM reaper can kill them while a heavy job runs; every kill is a wake                 |
| Monitor                                             | Caps at 30 min, so it wakes every 30 min; expired Monitors can leave `tail.exe` processes behind |
| A 6-hourly recurring cron                           | Every tick is a cold wake: the most expensive kind                                          |
| A recurring `13,43 * * * *` cron                    | Works, but twice as many ticks as needed                                                    |

## The method

1. **CronCreate one-shot jobs**: session-only, no process, so the reaper can't kill them.
2. **Each tick:** ONE Bash call (`tail -n 1` of the job's log, and of the chain log when there is one, plus the job's progress script), a short reply in the shape below, then CronCreate the same prompt as a one-shot **~50 min later**, inside the cache hour.
3. **One recurring safety job every 6 h** that re-creates the one-shot if the chain broke.
4. **On DONE:** the full report the project asks for (its ledger, status file, memory), delete the safety job, no reschedule.
5. **Log unchanged for 90 min:** check the process; relaunch only if it is gone and the user didn't say Pause, then send a short status line in your own words. A project may have a standing order for this in its memory.
6. **On "Pause":** delete the one-shot and the safety job, so nothing wakes while paused. **On "Resume":** relaunch the job and re-create both.

## Every tick reports progress and the time left

1. **Measure, never guess.** Estimate from this job's own measured times (seconds per epoch, per scored item, per song), re-read at every tick. An estimate made at launch is replaced as soon as real times exist.
2. **A progress script, written at launch,** reads the logs and prints the table, so a tick stays one Bash call: steps, epochs done of planned, best epoch and earliest stop for patience runs, hours left per step, whole-chain % and end time.
3. **The reply, every tick:**
   - the current step and its progress ("epoch 8 of ~18");
   - the whole job ("8 of 13 steps, 43 % of the time");
   - hours left and the end time, re-estimated now;
   - a new result in one plain phrase, if one landed.
4. **An open-ended step** (early stop) shows "~" and its earliest possible stop, never a fixed number.

## The status file

A job's live status file is a table: one row per step, with its time and what it needs.

## Gotchas

- **Launch the job as a hidden independent `pwsh`** (`Start-Process pwsh -WindowStyle Hidden …`), never as a Claude background task: the low-RAM reaper and the 30-minute limit kill those. The launcher **appends** to its log; a log that is overwritten on resume loses the first part.
- **A supervisor script** reruns the job until its log says FINISHED (with a start limit), so a crash resumes by itself.
- **Matching the job's process without matching your own query:** a character class (`CommandLine -match 'supervis[e]\.ps1.{0,2} -Run t[5] '`), `.{0,2}` because `Start-Process` quotes paths with spaces, plus `Name -eq 'pwsh.exe'` / `'python.exe'`. Before a resume, check no copy of the job is still alive.
- **Pause** stops the launcher's `pwsh` and the job's own processes, then confirms nothing is left. **Resume** runs the launcher again; every step resumes or skips finished work.
- **Python piped through PowerShell** (`Select-String`) uses cp1251 and crashes on non-ASCII names: set `$env:PYTHONIOENCODING='utf-8'`.
- **GPU load:** only `nvidia-smi` sees CUDA compute (`nvidia-smi --query-gpu=utilization.gpu,power.draw,temperature.gpu --format=csv -l 1`); Task Manager's GPU engines and vendor tools can show ~0 % while training runs. Answer "it trains on the CPU" with those numbers.

- The watch's cron jobs die when Claude Code exits (the hidden `pwsh` job itself keeps running): tell the user to keep Claude Code open while it should watch.
- Avoid :00 and :30 minutes.
- During long phases where only the job's own log changes, a chain log looks stale: read both.
- Kill leftover `tail` processes before re-arming anything that tails a file.
