#Requires -Version 7
param([string]$folder = $PSScriptRoot)

function Restore-Backup($backup, [string]$folder) {
	foreach ($entry in $backup.registry) {
		if ($entry.exists) {
			if (-not (Test-Path -LiteralPath $entry.path)) { New-Item -Path $entry.path -Force | Out-Null }
			$value = $entry.type -eq 'Binary' ? [byte[]]$entry.value : $entry.value
			New-ItemProperty -LiteralPath $entry.path -Name $entry.name -PropertyType $entry.type -Value $value -Force | Out-Null
		}
		else { Remove-ItemProperty -LiteralPath $entry.path -Name $entry.name -ErrorAction SilentlyContinue }
		Write-Host "registry $($entry.path)\$($entry.name) restored"
	}
	foreach ($entry in $backup.services) {
		try { Set-Service -Name $entry.name -StartupType $entry.start -ErrorAction Stop; Write-Host "service $($entry.name) -> $($entry.start)" }
		catch { Write-Host "FAIL service $($entry.name): $($_.Exception.Message)" }
	}
	foreach ($entry in $backup.tasks) {
		if ($entry.enabled) { Enable-ScheduledTask -TaskPath $entry.path -TaskName $entry.name -ErrorAction SilentlyContinue | Out-Null }
		else { Disable-ScheduledTask -TaskPath $entry.path -TaskName $entry.name -ErrorAction SilentlyContinue | Out-Null }
		Write-Host "task $($entry.path)$($entry.name) -> $($entry.enabled ? 'enabled' : 'disabled')"
	}
	foreach ($entry in $backup.files) { Copy-Item -LiteralPath (Join-Path $folder (Split-Path $entry.copy -Leaf)) -Destination $entry.path -Force; Write-Host "file $($entry.path) restored" }
	if ($backup.defender) { Set-MpPreference -SubmitSamplesConsent $backup.defender.SubmitSamplesConsent; Write-Host 'defender restored' }
}

function Invoke-Main([string]$folder) {
	$backups = Get-ChildItem -LiteralPath $folder -Filter 'backup-*.json' | Sort-Object Name -Descending
	foreach ($file in $backups) {
		Write-Host "== $($file.Name)"
		Restore-Backup (Get-Content -LiteralPath $file.FullName -Raw | ConvertFrom-Json) $folder
	}
	Write-Host 'Uninstalled programs and removed drivers are not reinstalled by this script: use System Restore (restore points named "pc-cleanup <time>").'
}

Invoke-Main $folder
