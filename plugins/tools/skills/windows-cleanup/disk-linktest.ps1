param([string]$before, [string]$output)

function Get-Installed {
	$keys = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
	$text = Get-ItemProperty $keys -ErrorAction SilentlyContinue | ForEach-Object { "$($_.DisplayName) $($_.Publisher) $($_.InstallLocation) $($_.UninstallString)" }
	$appx = Get-AppxPackage | ForEach-Object { "$($_.Name) $($_.Publisher)" }
	return (($text + $appx) -join "`n")
}

function Get-Candidates([string]$installed) {
	$roots = $env:APPDATA, $env:LOCALAPPDATA, "$env:USERPROFILE\AppData\LocalLow", $env:ProgramData, 'C:\Program Files', 'C:\Program Files (x86)', 'C:\Program Files\Common Files', 'C:\Program Files (x86)\Common Files'
	return Get-ChildItem $roots -Directory -Force -ErrorAction SilentlyContinue | Where-Object { -not $_.LinkTarget -and $installed -notmatch [regex]::Escape($_.Name) }
}

function Get-Hits([string[]]$files, [string[]]$paths) {
	$hits = @{}
	$paths | ForEach-Object { $hits[$_.ToLowerInvariant()] = 0 }
	$pattern = [regex]::new((($paths | Sort-Object Length -Descending | ForEach-Object { [regex]::Escape($_.ToLowerInvariant()) }) -join '|'), 'Compiled')
	foreach ($file in $files) {
		foreach ($line in [System.IO.File]::ReadLines($file)) {
			$lower = $line.ToLowerInvariant().Replace('\\', '\')
			foreach ($match in $pattern.Matches($lower)) { $hits[$match.Value]++ }
		}
	}
	return $hits
}

function Invoke-Main([string]$before, [string]$output) {
	$installed = Get-Installed
	$candidates = @(Get-Candidates $installed)
	$paths = $candidates.FullName
	$registry = Get-Hits @("$before\hklm-software.reg", "$before\hklm-services.reg", "$before\hkcu.reg") $paths
	$other = Get-Hits @("$before\services.csv", "$before\tasks.csv", "$before\autoruns.csv", "$before\junctions.csv") $paths
	$path = "$env:Path;$([Environment]::GetEnvironmentVariable('Path', 'Machine'))".ToLowerInvariant()
	$processes = (Get-Process | Where-Object Path | ForEach-Object { $_.Path.ToLowerInvariant() }) -join "`n"
	$candidates | ForEach-Object -Parallel {
		$key = $_.FullName.ToLowerInvariant()
		$line = robocopy $_.FullName NULL /L /S /NJH /BYTES /NC /NDL /NFL /XJ /R:0 /W:0 | Select-String '^\s+Bytes :'
		$newest = Get-ChildItem -LiteralPath $_.FullName -Recurse -File -Force -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
		[pscustomobject]@{
			Mb = if ($line) { [math]::Round([double](($line.Line -split '\s+')[3]) / 1MB, 1) } else { 0 }
			Newest = if ($newest) { $newest.LastWriteTime.ToString('yyyy-MM-dd') } else { $_.LastWriteTime.ToString('yyyy-MM-dd') }
			Registry = ($using:registry)[$key]
			Other = ($using:other)[$key]
			Path = ($using:path).Contains($key)
			Running = ($using:processes).Contains($key + '\')
			Folder = $_.FullName
		}
	} -ThrottleLimit 12 | Sort-Object Mb -Descending | Export-Csv $output -NoTypeInformation -Encoding utf8
}

Invoke-Main $before $output
