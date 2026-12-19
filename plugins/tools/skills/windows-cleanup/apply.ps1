#Requires -Version 7
param([string]$folder = $PSScriptRoot)

function Get-StartType([string]$name) {
	$service = Get-CimInstance Win32_Service -Filter "Name='$name'"
	if (-not $service) { return $null }
	if ($service.StartMode -eq 'Auto') { return $service.DelayedAutoStart ? 'AutomaticDelayedStart' : 'Automatic' }
	return $service.StartMode
}

function Get-RegistryState($entry) {
	$key = Get-Item -LiteralPath $entry.path -ErrorAction SilentlyContinue
	if (-not $key -or $null -eq $key.GetValue($entry.name, $null, 'DoNotExpandEnvironmentNames')) {
		return [pscustomobject]@{ path = $entry.path; name = $entry.name; exists = $false }
	}
	return [pscustomobject]@{
		path = $entry.path
		name = $entry.name
		exists = $true
		type = $key.GetValueKind($entry.name).ToString()
		value = $key.GetValue($entry.name, $null, 'DoNotExpandEnvironmentNames')
	}
}

function Set-RegistryState($entry) {
	if ($null -eq $entry.value) {
		Remove-ItemProperty -LiteralPath $entry.path -Name $entry.name -ErrorAction SilentlyContinue
		return
	}
	if (-not (Test-Path -LiteralPath $entry.path)) { New-Item -Path $entry.path -Force | Out-Null }
	$value = $entry.type -eq 'Binary' ? [byte[]]$entry.value : $entry.value
	New-ItemProperty -LiteralPath $entry.path -Name $entry.name -PropertyType $entry.type -Value $value -Force | Out-Null
}

function Find-Tasks($entry) {
	return Get-ScheduledTask -TaskPath $entry.path -TaskName ($entry.name ?? '*') -ErrorAction SilentlyContinue
}

function New-RestorePoint([string]$label) {
	$key = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\SystemRestore'
	Invoke-CimMethod -Namespace root/default -ClassName SystemRestore -MethodName Enable -Arguments @{ Drive = "$env:SystemDrive\" } | Out-Null
	New-ItemProperty -Path $key -Name SystemRestorePointCreationFrequency -PropertyType DWord -Value 0 -Force | Out-Null
	$result = Invoke-CimMethod -Namespace root/default -ClassName SystemRestore -MethodName CreateRestorePoint -Arguments @{ Description = $label; RestorePointType = [uint32]12; EventType = [uint32]100 }
	Remove-ItemProperty -Path $key -Name SystemRestorePointCreationFrequency -ErrorAction SilentlyContinue
	$points = @(Get-CimInstance -Namespace root/default -ClassName SystemRestore)
	$points | ForEach-Object { Write-Host "  restore point #$($_.SequenceNumber) $($_.CreationTime) '$($_.Description)'" }
	$recent = (Get-Date).ToUniversalTime().AddHours(-1).ToString('yyyyMMddHHmmss')
	$match = $points | Where-Object { $_.Description -like 'pc-cleanup*' -and $_.CreationTime.Substring(0, 14) -ge $recent } | Select-Object -Last 1
	if ($result.ReturnValue -ne 0 -or -not $match) { throw "Restore point was not created (code $($result.ReturnValue), $($points.Count) points listed)." }
	Write-Host "Restore point #$($match.SequenceNumber) '$label' created."
}

function Save-Backup($changes, [string]$folder, [string]$stamp) {
	$files = foreach ($entry in $changes.files) {
		$copy = "$folder\backup-$stamp-$(Split-Path $entry.path -Leaf)"
		Copy-Item -LiteralPath $entry.path -Destination $copy
		[pscustomobject]@{ path = $entry.path; copy = $copy }
	}
	$backup = [pscustomobject]@{
		time = $stamp
		services = @($changes.services | ForEach-Object { [pscustomobject]@{ name = $_.name; start = Get-StartType $_.name } } | Where-Object start)
		tasks = @($changes.tasks | ForEach-Object { Find-Tasks $_ } | ForEach-Object { [pscustomobject]@{ path = $_.TaskPath; name = $_.TaskName; enabled = $_.State -ne 'Disabled' } })
		registry = @($changes.registry | ForEach-Object { Get-RegistryState $_ })
		defender = $changes.defender ? [pscustomobject]@{ SubmitSamplesConsent = (Get-MpPreference).SubmitSamplesConsent } : $null
		files = @($files)
	}
	$backup | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath "$folder\backup-$stamp.json" -Encoding utf8
	Write-Host "Backup saved: backup-$stamp.json"
}

function Set-Services($entries) {
	foreach ($entry in $entries) {
		$before = Get-StartType $entry.name
		if (-not $before) { Write-Host "SKIP service $($entry.name): not installed"; continue }
		try {
			Set-Service -Name $entry.name -StartupType $entry.start -ErrorAction Stop
			if ($entry.start -in 'Manual', 'Disabled') { Stop-Service -Name $entry.name -Force -NoWait -ErrorAction SilentlyContinue }
			Write-Host "service $($entry.name): $before -> $($entry.start)"
		}
		catch { Write-Host "FAIL service $($entry.name): $($_.Exception.Message)" }
	}
}

function Set-Tasks($entries) {
	foreach ($entry in $entries) {
		$tasks = Find-Tasks $entry
		if (-not $tasks) { Write-Host "SKIP task $($entry.path)$($entry.name): not found"; continue }
		foreach ($task in $tasks) {
			try {
				Disable-ScheduledTask -TaskPath $task.TaskPath -TaskName $task.TaskName -ErrorAction Stop | Out-Null
				Write-Host "task $($task.TaskPath)$($task.TaskName): disabled"
			}
			catch { Write-Host "FAIL task $($task.TaskPath)$($task.TaskName): $($_.Exception.Message)" }
		}
	}
}

function Set-Registry($entries) {
	foreach ($entry in $entries) {
		try {
			Set-RegistryState $entry
			Write-Host "registry $($entry.path)\$($entry.name) = $($entry.value ?? '<deleted>')"
		}
		catch { Write-Host "FAIL registry $($entry.path)\$($entry.name): $($_.Exception.Message)" }
	}
}

function Set-Files($entries) {
	foreach ($entry in $entries) {
		$text = Get-Content -LiteralPath $entry.path -Raw
		if ($text -match "(?m)^\s*$([regex]::Escape($entry.line))\s*$") { Write-Host "file $($entry.path): already has '$($entry.line)'"; continue }
		$newline = $text -match "`r`n" ? "`r`n" : "`n"
		Add-Content -LiteralPath $entry.path -Value "$newline$($entry.line)" -NoNewline
		Write-Host "file $($entry.path): added '$($entry.line)'"
		if ($entry.restart) { Restart-Service -Name $entry.restart -Force; Write-Host "service $($entry.restart): restarted" }
	}
}

function Invoke-Commands($entries) {
	foreach ($entry in $entries) {
		$rooted = [System.IO.Path]::IsPathRooted($entry.file)
		if ($rooted -and -not (Test-Path -LiteralPath $entry.file)) { Write-Host "SKIP $($entry.name): $($entry.file) not found"; continue }
		Write-Host "run $($entry.name): $($entry.file) $($entry.arguments)"
		$process = Start-Process -FilePath $entry.file -ArgumentList $entry.arguments -PassThru -WindowStyle Minimized
		$process | Wait-Process -Timeout ($entry.timeout ?? 600) -ErrorAction SilentlyContinue
		if ($process.HasExited) { Write-Host "  exit code $($process.ExitCode)" }
		else { Write-Host "  still running after $($entry.timeout ?? 600) s (waiting for a click?), moving on" }
	}
}

function Test-Network {
	$ping = Test-Connection 1.1.1.1 -Count 2 -Quiet
	$dns = [bool](Resolve-DnsName microsoft.com -ErrorAction SilentlyContinue)
	Write-Host "network check: ping $ping, dns $dns"
}

function Invoke-Main([string]$folder) {
	$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
	Start-Transcript -LiteralPath "$folder\apply-$stamp.log" | Out-Null
	try {
		$changes = Get-Content -LiteralPath "$folder\changes.json" -Raw | ConvertFrom-Json
		New-RestorePoint "pc-cleanup $stamp"
		Save-Backup $changes $folder $stamp
		Set-Registry $changes.registry
		Set-Services $changes.services
		Set-Tasks $changes.tasks
		Set-Files $changes.files
		if ($changes.defender) { Set-MpPreference -SubmitSamplesConsent $changes.defender.SubmitSamplesConsent; Write-Host "defender SubmitSamplesConsent = $($changes.defender.SubmitSamplesConsent)" }
		Invoke-Commands $changes.commands
		Test-Network
		Write-Host 'DONE'
	}
	catch { Write-Host "ABORTED: $($_.Exception.Message)" }
	finally { Stop-Transcript | Out-Null }
}

Invoke-Main $folder
