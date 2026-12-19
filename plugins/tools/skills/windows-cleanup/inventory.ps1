param([string]$output, [string]$autorunsc)

function Get-Signer([string]$path) {
	if (-not $path -or -not (Test-Path -LiteralPath $path)) { return $null }
	$signature = Get-AuthenticodeSignature -LiteralPath $path -ErrorAction SilentlyContinue
	if (-not $signature -or -not $signature.SignerCertificate) { return 'unsigned' }
	if ($signature.SignerCertificate.Subject -match 'O="?([^",]+)') { return $Matches[1] }
	return $signature.SignerCertificate.Subject
}

function Get-Binary([string]$command) {
	if (-not $command) { return $null }
	$expanded = [Environment]::ExpandEnvironmentVariables($command.Trim())
	if ($expanded -match '^"([^"]+)"') { return $Matches[1] }
	if ($expanded -match '^(.+?\.(exe|dll|cmd|bat|ps1|lnk))\b') { return $Matches[1] }
	return ($expanded -split ' ')[0]
}

function Export-Processes([string]$folder) {
	$memory = @{}
	Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | ForEach-Object { $memory[[int]$_.IDProcess] = [long]$_.WorkingSetPrivate }
	$connections = Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue | Where-Object { $_.RemoteAddress -notmatch '^(127\.|::1)' } | Group-Object OwningProcess -AsHashTable -AsString
	$processes = Get-CimInstance Win32_Process | Where-Object ProcessId -ne 0
	$names = @{}
	$processes | ForEach-Object { $names[[int]$_.ProcessId] = $_.Name }
	$processes | ForEach-Object {
		$id = [int]$_.ProcessId
		$remote = if ($connections -and $connections.ContainsKey("$id")) { ($connections["$id"].RemoteAddress | Sort-Object -Unique) -join ' ' } else { '' }
		[pscustomobject]@{
			Id = $id
			Name = $_.Name
			Parent = $names[[int]$_.ParentProcessId]
			MemoryMb = [math]::Round($memory[$id] / 1MB, 1)
			Connections = $remote
			Path = $_.ExecutablePath
			Signer = Get-Signer $_.ExecutablePath
			Command = $_.CommandLine
		}
	} | Sort-Object MemoryMb -Descending | Export-Csv -Path "$folder\processes.csv" -NoTypeInformation -Encoding utf8
}

function Export-Services([string]$folder) {
	Get-CimInstance Win32_Service | ForEach-Object {
		$binary = Get-Binary $_.PathName
		[pscustomobject]@{
			Name = $_.Name
			Display = $_.DisplayName
			Start = $_.StartMode
			Delayed = $_.DelayedAutoStart
			State = $_.State
			Id = $_.ProcessId
			Signer = Get-Signer $binary
			Path = $_.PathName
			Description = $_.Description
		}
	} | Export-Csv -Path "$folder\services.csv" -NoTypeInformation -Encoding utf8
}

function Export-Tasks([string]$folder) {
	Get-ScheduledTask | ForEach-Object {
		$action = ($_.Actions | ForEach-Object { "$($_.Execute) $($_.Arguments) $($_.ClassId)".Trim() }) -join ' | '
		[pscustomobject]@{
			Path = $_.TaskPath
			Name = $_.TaskName
			State = $_.State
			Author = $_.Author
			Triggers = ($_.Triggers | ForEach-Object { $_.CimClass.CimClassName -replace 'MSFT_Task|Trigger', '' }) -join ' '
			Action = $action
			Signer = Get-Signer (Get-Binary ($_.Actions | Select-Object -First 1).Execute)
		}
	} | Export-Csv -Path "$folder\tasks.csv" -NoTypeInformation -Encoding utf8
}

function Export-Autoruns([string]$folder, [string]$autorunsc) {
	$eula = 'HKCU:\Software\Sysinternals\AutoRuns'
	$existed = @{ Tool = Test-Path $eula; Vendor = Test-Path 'HKCU:\Software\Sysinternals' }
	try {
		& $autorunsc -accepteula -nobanner -a * -c -s -o "$folder\autoruns.csv"
		if ($LASTEXITCODE -ne 0) { throw "autorunsc exited with $LASTEXITCODE" }
	}
	finally {
		# autorunsc writes its EULA flag to HKCU; the PC must end as it started (skill portable-tooling).
		if (-not $existed.Tool) { Remove-Item $eula -Recurse -ErrorAction SilentlyContinue }
		if (-not $existed.Vendor) { Remove-Item 'HKCU:\Software\Sysinternals' -Recurse -ErrorAction SilentlyContinue }
	}
}

function Export-StoreTasks([string]$folder) {
	$appx = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\SystemAppData'
	$rows = Get-ChildItem -Path $appx -ErrorAction SilentlyContinue | ForEach-Object {
		$package = $_.PSChildName
		Get-ChildItem -Path $_.PSPath -ErrorAction SilentlyContinue | ForEach-Object {
			$state = (Get-ItemProperty -Path $_.PSPath -Name State -ErrorAction SilentlyContinue).State
			if ($null -eq $state) { return }
			[pscustomobject]@{ Location = 'StoreStartupTask'; Name = "$package\$($_.PSChildName)"; State = @{ 0 = 'disabled'; 1 = 'disabled by user'; 2 = 'enabled'; 3 = 'disabled by policy'; 4 = 'enabled by policy' }[[int]$state]; Command = ''; Signer = '' }
		}
	}
	$rows | Export-Csv -Path "$folder\store-tasks.csv" -NoTypeInformation -Encoding utf8
}

function Export-Programs([string]$folder) {
	$keys = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
	Get-ItemProperty -Path $keys -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and -not $_.SystemComponent } | ForEach-Object {
		[pscustomobject]@{ Name = $_.DisplayName; Version = $_.DisplayVersion; Publisher = $_.Publisher; SizeMb = [math]::Round(($_.EstimatedSize ?? 0) / 1KB); Installed = $_.InstallDate; Key = $_.PSChildName; Uninstall = $_.UninstallString; Quiet = $_.QuietUninstallString }
	} | Sort-Object Name | Export-Csv -Path "$folder\programs.csv" -NoTypeInformation -Encoding utf8
	Get-AppxPackage | Where-Object { -not $_.IsFramework -and $_.SignatureKind -ne 'System' } | Select-Object Name, Version, Publisher, PackageFullName | Export-Csv -Path "$folder\appx.csv" -NoTypeInformation -Encoding utf8
}

function Export-Totals([string]$folder) {
	$system = Get-CimInstance Win32_OperatingSystem
	$total = $system.TotalVisibleMemorySize / 1MB
	$used = ($system.TotalVisibleMemorySize - $system.FreePhysicalMemory) / 1MB
	$talking = (Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue | Where-Object { $_.RemoteAddress -notmatch '^(127\.|::1)' } | Select-Object -ExpandProperty OwningProcess -Unique).Count
	[pscustomobject]@{
		Time = Get-Date -Format s
		Uptime = [math]::Round(((Get-Date) - $system.LastBootUpTime).TotalMinutes)
		RamTotalGb = [math]::Round($total, 2)
		RamUsedGb = [math]::Round($used, 2)
		RamUsedPercent = [math]::Round($used / $total * 100, 1)
		CommitGb = [math]::Round(($system.TotalVirtualMemorySize - $system.FreeVirtualMemory) / 1MB, 2)
		Processes = (Get-Process).Count
		AutoServices = (Get-CimInstance Win32_Service -Filter "StartMode='Auto'").Count
		RunningServices = (Get-CimInstance Win32_Service -Filter "State='Running'").Count
		ReadyTasks = (Get-ScheduledTask | Where-Object State -ne 'Disabled').Count
		NetworkProcesses = $talking
	} | Export-Csv -Path "$folder\totals.csv" -NoTypeInformation -Encoding utf8 -Append
}

function Invoke-Main([string]$folder, [string]$autorunsc) {
	New-Item -ItemType Directory -Force -Path $folder | Out-Null
	Export-Totals $folder
	Export-Processes $folder
	Export-Services $folder
	Export-Tasks $folder
	Export-Autoruns $folder $autorunsc
	Export-StoreTasks $folder
	Export-Programs $folder
}

Invoke-Main $output $autorunsc
