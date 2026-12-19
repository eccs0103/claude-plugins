param([string]$list, [string]$log, [string]$restore)

function Move-Quarantine([string]$path) {
	$target = "$path.cleanup-quarantine"
	try {
		Rename-Item -LiteralPath $path -NewName (Split-Path $target -Leaf) -ErrorAction Stop
		return [pscustomobject]@{ Result = 'quarantined'; Path = $path; Target = $target; Error = '' }
	}
	catch {
		return [pscustomobject]@{ Result = 'failed'; Path = $path; Target = ''; Error = $_.Exception.Message }
	}
}

function Restore-Quarantine([string]$log) {
	Import-Csv $log | Where-Object Result -eq 'quarantined' | ForEach-Object {
		Rename-Item -LiteralPath $_.Target -NewName (Split-Path $_.Path -Leaf)
		"restored $($_.Path)"
	}
}

function Invoke-Main([string]$list, [string]$log, [string]$restore) {
	if ($restore) { Restore-Quarantine $restore; return }
	Get-Content $list | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | ForEach-Object { Move-Quarantine $_ } | Export-Csv $log -NoTypeInformation -Encoding utf8 -Append
	Import-Csv $log | Group-Object Result | Select-Object Name, Count
}

Invoke-Main $list $log $restore
