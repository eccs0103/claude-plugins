param([string]$folder, [string]$autorunsc)

function Export-Shadows([string]$folder) {
	vssadmin list shadowstorage | Out-File "$folder\shadowstorage.txt" -Encoding utf8
	Get-CimInstance -Namespace root/default -ClassName SystemRestore -ErrorAction SilentlyContinue | Select-Object SequenceNumber, Description, CreationTime | Export-Csv "$folder\restorepoints.csv" -NoTypeInformation -Encoding utf8
}

function Export-Drivers([string]$folder) {
	$text = pnputil /enum-drivers | Out-String
	$text | Out-File "$folder\drivers.txt" -Encoding utf8
	$rows = $text -split '(?:\r?\n){2,}' | Where-Object { $_ -match 'Published Name' } | ForEach-Object {
		$fields = @{}
		$_ -split '\r?\n' | ForEach-Object { if ($_ -match '^\s*([^:]+?):\s+(.*)$') { $fields[$Matches[1]] = $Matches[2].Trim() } }
		$date, $version = $fields['Driver Version'] -split ' '
		[pscustomobject]@{ Oem = $fields['Published Name']; Inf = $fields['Original Name']; Date = [datetime]::ParseExact($date, 'MM/dd/yyyy', $null); Version = [version]$version }
	}
	$rows | Group-Object Inf | Where-Object Count -gt 1 | ForEach-Object { $_.Group | Sort-Object Version, Date -Descending | Select-Object -Skip 1 } | ForEach-Object Oem | Set-Content "$folder\drivers-old.txt"
}

function Export-Installer([string]$folder) {
	$registered = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
	Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Installer\UserData' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
		$package = $_.GetValue('LocalPackage')
		if ($package) { [void]$registered.Add($package) }
	}
	Get-ChildItem C:\Windows\Installer -File -Force -Recurse -ErrorAction SilentlyContinue | Where-Object Extension -in '.msi', '.msp' | ForEach-Object {
		[pscustomobject]@{ Registered = $registered.Contains($_.FullName); Mb = [math]::Round($_.Length / 1MB, 1); Written = $_.LastWriteTime; Path = $_.FullName }
	} | Export-Csv "$folder\installer.csv" -NoTypeInformation -Encoding utf8
}

function Export-Pointers([string]$folder) {
	$keys = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
	$entries = Get-ItemProperty $keys -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.InstallLocation -and -not (Test-Path -LiteralPath $_.InstallLocation.Trim('"', ' ')) } | ForEach-Object { [pscustomobject]@{ Kind = 'uninstall entry'; Name = $_.DisplayName; Pointer = $_.PSPath; Target = $_.InstallLocation } }
	$shell = New-Object -ComObject WScript.Shell
	$links = Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu", "$env:ProgramData\Microsoft\Windows\Start Menu", "$env:USERPROFILE\Desktop", "$env:PUBLIC\Desktop" -Recurse -Filter *.lnk -ErrorAction SilentlyContinue | ForEach-Object {
		$target = $shell.CreateShortcut($_.FullName).TargetPath
		if ($target -and -not (Test-Path -LiteralPath $target)) { [pscustomobject]@{ Kind = 'shortcut'; Name = $_.Name; Pointer = $_.FullName; Target = $target } }
	}
	$services = Get-CimInstance Win32_Service | Where-Object { $_.PathName -match '^"?([A-Z]:\\[^"]+?\.exe)' -and -not (Test-Path -LiteralPath $Matches[1]) } | ForEach-Object { [pscustomobject]@{ Kind = 'service'; Name = $_.Name; Pointer = $_.Name; Target = $_.PathName } }
	@($entries) + @($links) + @($services) | Export-Csv "$folder\pointers.csv" -NoTypeInformation -Encoding utf8
}

function Export-Registry([string]$folder) {
	reg export HKLM\SOFTWARE "$folder\hklm-software.reg" /y | Out-Null
	reg export HKLM\SYSTEM\CurrentControlSet\Services "$folder\hklm-services.reg" /y | Out-Null
	reg export HKCU "$folder\hkcu.reg" /y | Out-Null
}

function Export-Junctions([string]$folder) {
	$roots = Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Free -and $_.Root -match '^[A-Z]:\\$' -and (New-Object IO.DriveInfo $_.Root).DriveFormat -eq 'NTFS' } | ForEach-Object Root
	Get-ChildItem $roots -Recurse -Force -Attributes ReparsePoint -ErrorAction SilentlyContinue | Where-Object { $_.LinkTarget } | Select-Object FullName, LinkType, LinkTarget | Export-Csv "$folder\junctions.csv" -NoTypeInformation -Encoding utf8
}

function Invoke-Main([string]$folder, [string]$autorunsc) {
	New-Item -ItemType Directory -Force -Path $folder | Out-Null
	Start-Transcript "$folder\scan.log" | Out-Null
	& "$PSScriptRoot\inventory.ps1" -output $folder -autorunsc $autorunsc
	Export-Shadows $folder
	Export-Drivers $folder
	Export-Installer $folder
	Export-Pointers $folder
	Export-Registry $folder
	Export-Junctions $folder
	Stop-Transcript | Out-Null
	New-Item "$folder\done.txt" -Force | Out-Null
}

Invoke-Main $folder $autorunsc
