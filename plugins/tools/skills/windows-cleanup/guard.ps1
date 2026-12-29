#Requires -Version 7
param([string]$folder = $PSScriptRoot)

class Autostart {
	[string]$Kind
	[string]$Location
	[string]$Name
	[string]$Command

	Autostart([string]$kind, [string]$location, [string]$name, [string]$command) {
		$this.Kind = $kind
		$this.Location = $location
		$this.Name = $name
		$this.Command = $command
	}

	[string] Key() {
		return "$($this.Kind)|$($this.Location)|$($this.Name)"
	}

	static [string] Approval([string]$location) {
		$root = $location.StartsWith('HKLM') -or $location -eq [Environment]::GetFolderPath('CommonStartup') ? 'HKLM:' : 'HKCU:'
		return "$root\SOFTWARE\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\$([Autostart]::Branch($location))"
	}

	hidden static [string] Branch([string]$location) {
		if ($location -like '*WOW6432Node*') { return 'Run32' }
		if ($location -like '*\Run') { return 'Run' }
		return 'StartupFolder'
	}

	static [bool] IsApproved([string]$location, [string]$name) {
		$value = (Get-Item -LiteralPath ([Autostart]::Approval($location)) -ErrorAction SilentlyContinue)?.GetValue($name)
		return $null -eq $value -or $value[0] % 2 -eq 0
	}

	[void] Block() {
		switch ($this.Kind) {
			'Run' {
				if ($this.Location -like '*RunOnce') { Remove-ItemProperty -LiteralPath $this.Location -Name $this.Name; return }
				$this.Disapprove()
			}
			'Startup' { $this.Disapprove() }
			'Task' {
				$path = $this.Location
				Disable-ScheduledTask -TaskPath $path -TaskName $this.Name | Out-Null
			}
			'Service' {
				Set-Service -Name $this.Name -StartupType Manual
				Stop-Service -Name $this.Name -Force -NoWait -ErrorAction SilentlyContinue
			}
			'Store' { Set-ItemProperty -LiteralPath $this.Location -Name State -Value 1 }
		}
	}

	hidden [void] Disapprove() {
		$approval = [Autostart]::Approval($this.Location)
		if (-not (Test-Path -LiteralPath $approval)) { New-Item -Path $approval -Force | Out-Null }
		[byte[]]$data = @(3, 0, 0, 0) + [BitConverter]::GetBytes((Get-Date).ToFileTime())
		New-ItemProperty -LiteralPath $approval -Name $this.Name -PropertyType Binary -Value $data -Force | Out-Null
	}
}

class Scanner {
	static [Autostart[]] Scan() {
		return @([Scanner]::Runs()) + @([Scanner]::Folders()) + @([Scanner]::Tasks()) + @([Scanner]::Services()) + @([Scanner]::Store())
	}

	static [Autostart[]] Runs() {
		$keys = @(
			'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run',
			'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce',
			'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run',
			'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\RunOnce',
			'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run',
			'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce'
		)
		return @(foreach ($key in $keys) {
			$item = Get-Item -LiteralPath $key -ErrorAction SilentlyContinue
			if (-not $item) { continue }
			foreach ($name in $item.GetValueNames()) {
				if (-not $name -or ($key -notlike '*RunOnce' -and -not [Autostart]::IsApproved($key, $name))) { continue }
				[Autostart]::new('Run', $key, $name, [string]$item.GetValue($name))
			}
		})
	}

	static [Autostart[]] Folders() {
		return @(foreach ($folder in [Environment]::GetFolderPath('Startup'), [Environment]::GetFolderPath('CommonStartup')) {
			foreach ($file in Get-ChildItem -LiteralPath $folder -File -ErrorAction SilentlyContinue) {
				if ($file.Name -eq 'desktop.ini' -or -not [Autostart]::IsApproved($folder, $file.Name)) { continue }
				[Autostart]::new('Startup', $folder, $file.Name, $file.FullName)
			}
		})
	}

	static [Autostart[]] Tasks() {
		return @(Get-ScheduledTask | Where-Object { $_.State -ne 'Disabled' -and $_.TaskPath -notlike '\Microsoft\Windows\*' -and $_.Triggers } | ForEach-Object {
			[Autostart]::new('Task', $_.TaskPath, $_.TaskName, (($_.Actions | ForEach-Object { "$($_.Execute) $($_.Arguments)".Trim() }) -join ' | '))
		})
	}

	static [Autostart[]] Services() {
		return @(Get-CimInstance Win32_Service -Filter "StartMode='Auto'" | Where-Object { $_.PathName -and $_.PathName -notmatch '(?i)^"?C:\\WINDOWS\\(system32|SysWOW64)\\[^\\]+\.exe' } | ForEach-Object {
			[Autostart]::new('Service', 'Services', $_.Name, $_.PathName)
		})
	}

	static [Autostart[]] Store() {
		$root = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\SystemAppData'
		return @(foreach ($package in Get-ChildItem -LiteralPath $root -ErrorAction SilentlyContinue) {
			foreach ($task in Get-ChildItem -LiteralPath $package.PSPath -ErrorAction SilentlyContinue) {
				$state = $task.GetValue('State')
				if ($state -notin 2, 4) { continue }
				[Autostart]::new('Store', $task.PSPath -replace '^Microsoft\.PowerShell\.Core\\Registry::HKEY_CURRENT_USER', 'HKCU:', $task.PSChildName, $package.PSChildName)
			}
		})
	}
}

class Ledger {
	[string]$Path
	[System.Collections.Generic.HashSet[string]]$Keys

	Ledger([string]$path) {
		$this.Path = $path
		$this.Keys = [System.Collections.Generic.HashSet[string]]::new()
		if (Test-Path -LiteralPath $path) { (Get-Content -LiteralPath $path -Raw | ConvertFrom-Json) | ForEach-Object { $this.Keys.Add($_) | Out-Null } }
	}

	[bool] Exists() { return Test-Path -LiteralPath $this.Path }

	[bool] Has([Autostart]$entry) { return $this.Keys.Contains($entry.Key()) }

	[void] Add([Autostart]$entry) {
		$this.Keys.Add($entry.Key()) | Out-Null
		ConvertTo-Json @($this.Keys | Sort-Object) | Set-Content -LiteralPath $this.Path -Encoding utf8
	}
}

function Confirm-Autostart([Autostart]$entry) {
	Add-Type -AssemblyName System.Windows.Forms
	$text = "'$($entry.Name)' added itself to Windows startup.`n`nType: $($entry.Kind)`nRuns: $($entry.Command)`n`nAllow it to start automatically?"
	$answer = [System.Windows.Forms.MessageBox]::Show($text, 'Autostart Guard', 'YesNo', 'Question', 'Button2', 'DefaultDesktopOnly')
	return $answer -eq 'Yes'
}

function Invoke-Main([string]$folder) {
	$allowed = [Ledger]::new("$folder\allowed.json")
	$rejected = [Ledger]::new("$folder\rejected.json")
	$entries = [Scanner]::Scan()
	if (-not $allowed.Exists()) {
		$entries | ForEach-Object { $allowed.Add($_) }
		Write-Host "Baseline: $($entries.Count) approved autostarts saved."
		return
	}
	foreach ($entry in $entries) {
		if ($allowed.Has($entry)) { continue }
		if (-not $rejected.Has($entry) -and (Confirm-Autostart $entry)) { $allowed.Add($entry); continue }
		$entry.Block()
		$rejected.Add($entry)
		Add-Content -LiteralPath "$folder\guard.log" -Value "$(Get-Date -Format s) blocked $($entry.Key()) :: $($entry.Command)"
	}
}

Invoke-Main $folder
