param([string]$folder)

function Write-Free([string]$label) {
	$drives = Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Free -and $_.Root -match '^[A-Z]:\\$' } | ForEach-Object { "$($_.Name): $([math]::Round($_.Free / 1GB, 2)) GB" }
	"[$(Get-Date -Format HH:mm:ss)] free $label — $($drives -join ', ')"
}

function New-RestorePoint {
	$recent = Get-CimInstance -Namespace root/default -ClassName SystemRestore -ErrorAction SilentlyContinue | Where-Object { [Management.ManagementDateTimeConverter]::ToDateTime($_.CreationTime) -gt (Get-Date).AddHours(-1) }
	if ($recent) { return "restore point: recent one kept ($($recent[-1].Description))" }
	$result = Invoke-CimMethod -Namespace root/default -ClassName SystemRestore -MethodName CreateRestorePoint -Arguments @{ Description = 'Disk cleanup'; RestorePointType = [uint32]12; EventType = [uint32]100 }
	if ($result.ReturnValue -ne 0) { throw "restore point failed: $($result.ReturnValue)" }
	return 'restore point: created'
}

function Invoke-Quarantine([string]$folder) {
	$failed = Get-ChildItem "$folder\quarantine-*.csv" | Import-Csv | Where-Object Result -eq 'failed' | ForEach-Object Path
	$extra = if (Test-Path "$folder\admin-extra.txt") { Get-Content "$folder\admin-extra.txt" } else { @() }
	@($failed) + @($extra) | Set-Content "$folder\quarantine-admin-list.txt" -Encoding utf8
	& "$PSScriptRoot\disk-quarantine.ps1" -list "$folder\quarantine-admin-list.txt" -log "$folder\quarantine-admin-$(Get-Date -Format yyyyMMdd-HHmmss).csv"
}

function Remove-Drivers([string]$folder) {
	if (-not (Test-Path "$folder\drivers-old.txt")) { return 'drivers: not picked' }
	Get-Content "$folder\drivers-old.txt" | ForEach-Object {
		$output = pnputil /delete-driver $_ | Out-String
		"$_ : $(($output -split '\r?\n' | Where-Object { $_ -match 'deleted|fail|use' }) -join ' ')"
	}
}

function Invoke-DiskCleanup {
	$root = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\VolumeCaches'
	Get-ChildItem $root | Where-Object PSChildName -ne 'DownloadsFolder' | ForEach-Object { Set-ItemProperty -Path $_.PSPath -Name StateFlags0001 -Value 2 -Type DWord }
	Start-Process cleanmgr.exe -ArgumentList '/sagerun:1' -Wait
	Get-ChildItem $root | ForEach-Object { Remove-ItemProperty -Path $_.PSPath -Name StateFlags0001 -ErrorAction SilentlyContinue }
	'disk cleanup: done'
}

function Invoke-Main([string]$folder) {
	Start-Transcript "$folder\admin-$(Get-Date -Format yyyyMMdd-HHmmss).log" | Out-Null
	Write-Free 'before'
	New-RestorePoint
	Invoke-Quarantine $folder
	Write-Free 'after quarantine'
	Remove-Drivers $folder
	Write-Free 'after drivers'
	Invoke-DiskCleanup
	Write-Free 'after disk cleanup'
	Dism /Online /Cleanup-Image /StartComponentCleanup
	Write-Free 'after DISM'
	Stop-Transcript | Out-Null
	New-Item "$folder\admin-done.txt" -Force | Out-Null
}

Invoke-Main $folder
