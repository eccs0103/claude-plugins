param([Parameter(Mandatory)] [string] $Root, [Parameter(Mandatory)] [string] $Label)

function Get-Lines {
	$lines = [System.Collections.Generic.List[string]]::new()

	$user = 'HKCU:\Environment'
	$machine = 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment'
	foreach ($entry in ((Get-ItemProperty $user -ErrorAction SilentlyContinue).Path -split ';').Where({ $_ })) { $lines.Add("path.user|$entry") }
	foreach ($entry in ((Get-ItemProperty $machine).Path -split ';').Where({ $_ })) { $lines.Add("path.machine|$entry") }
	foreach ($name in (Get-Item $user).GetValueNames()) { $lines.Add("env.user|$name") }
	foreach ($name in (Get-Item $machine).GetValueNames()) { $lines.Add("env.machine|$name") }

	$uninstall = @(
		'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall',
		'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall',
		'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall'
	)
	foreach ($root in $uninstall) {
		if (-not (Test-Path $root)) { continue }
		foreach ($key in Get-ChildItem $root) {
			$properties = Get-ItemProperty $key.PSPath
			$lines.Add("uninstall|$($key.PSChildName)|$($properties.DisplayName)|$($properties.DisplayVersion)")
		}
	}

	foreach ($root in 'HKCU:\Software\Python', 'HKLM:\Software\Python', 'HKLM:\Software\WOW6432Node\Python') {
		if (-not (Test-Path $root)) { continue }
		foreach ($key in Get-ChildItem $root -Recurse) { $lines.Add("registry.python|$($key.Name)") }
	}

	$folders = @(
		$env:LOCALAPPDATA,
		$env:APPDATA,
		$env:USERPROFILE,
		(Join-Path $env:USERPROFILE '.cache'),
		(Join-Path $env:LOCALAPPDATA 'Programs'),
		(Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps'),
		(Join-Path $env:LOCALAPPDATA 'pip'),
		(Join-Path $env:LOCALAPPDATA 'uv'),
		(Join-Path $env:APPDATA 'uv'),
		(Join-Path $env:APPDATA 'Python'),
		[Environment]::GetEnvironmentVariable('TEMP', 'User')
	)
	foreach ($folder in $folders) {
		if (-not (Test-Path $folder)) { $lines.Add("folder.absent|$folder"); continue }
		foreach ($item in Get-ChildItem $folder -Force -ErrorAction SilentlyContinue) { $lines.Add("folder|$folder|$($item.Name)") }
	}

	foreach ($command in 'python', 'python3', 'py', 'uv', 'pip') {
		foreach ($found in (Get-Command $command -All -ErrorAction SilentlyContinue)) { $lines.Add("command|$command|$($found.Source)") }
	}

	return $lines | Sort-Object -Unique
}

function Main {
	$folder = Join-Path $Root 'snapshots'
	New-Item -ItemType Directory -Force -Path $folder | Out-Null
	$output = Join-Path $folder "$Label.txt"
	Get-Lines | Set-Content -Path $output -Encoding utf8
	"Snapshot '$Label': $((Get-Content $output).Count) lines → $output"
}

Main
