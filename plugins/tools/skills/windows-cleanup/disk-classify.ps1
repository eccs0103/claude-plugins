param([string]$candidates, [string]$output)

function Get-Kind([string]$folder) {
	$name = Split-Path $folder -Leaf
	$windows = '^(USOShared|USOPrivate|Comms|ConnectedDevicesPlatform|D3DSCache|Publishers|PlaceholderTileLogoFolder|VirtualStore|ssh|SoftwareDistribution|Windows .*|WindowsPowerShell|Windows Defender|PackageManagement|PSResourceGet|IsolatedStorage|ElevatedDiagnostics|Microsoft SDKs|ServiceHub|IdentityNexusIntegration|Microsoft OneDrive|\.IdentityService|Microsoft_Corporation|INetHistory|Microsoft DevDiv|regid\..*|WindowsHolographicDevices|Uninstall Information|MSBuild|Internet Explorer|ModifiableWindowsApps|Windows Kits|Microsoft Web Tools|Microsoft Visual Studio .*|INTL|Logs|Packer|ToastNotificationManagerCompat|Whesvc|Common Files|DESIGNER|Designer|OEM|Windows Master Store)$'
	$live = '^(claude-cli-nodejs|ms-playwright|ms-playwright-mcp|Claude-3p|Claude Nest-3p|Claude-Data|antigravity|Antigravity|github-copilot|docker-secrets-engine|DockerDesktop|csdevkit|cloud-code|google-vscode-extension|vitest|ragas|numba|xdg\.config|fontconfig|\.certifi|jupyter|npm|nodejs|SafeExamBrowser|WSL|agy|uv|NuGet|SquirrelTemp|\.avalonia-build-tasks|buf|clangd|CMakeTools|PSResourceGet|Wise Uninstaller|AnyDesk|ArtCraft|DS4Windows|Magpie|Rufus|obs-studio|obs-studio-hook|VST2|DBG|dbg|LGHUB|G HUB|Logi|Logitech|Logishrd|LGHUB_BKP|Valhalla.*|Film Impact|nvidia-broadcast|com\.tinyapp\.TablePlus|Codescene|shiftsdk|Mozilla|Opera Software|CRToiPrototype|grapher|fanal|ContextMenuManager|Sentry|xpdf|NbfcService|NoteBookFanControl|Parsec.*|Backup|msg data|HPE)$'
	$cache = '^(npm-cache|go-build|CrashDumps|electron|Electron|ChocolateyHttpCache|BSXCache|CrashReportClient|CrashRpt|.*-updater|com\.adobe\.dunamis|REDEngine|SourceServer|Photoshop1-2\d-WIN|PremierePro-2\d-WIN|uTorrent\.WebView2|QtProject)$'
	$saves = '^(The Witcher 3|GSE Saves|Goldberg SteamEmu Saves|Cuphead|Skyrim.*|Oblivion|Two Worlds II|\.shatteredpixel|Friday''s games|PUNKCAKE Delicieux|SplitFiction|ChainedTogether|ColtCanyon|Goblinz|mazemaze|Bungie|FLT|EMPRESS|RenPy|Borderlands 3|Battlefield V|VALORANT|Riot Games|riot-client-ux|BattlEye|Merscom|Studio MDHR|Free Lives|Dodge Roll|MCC|1CGS|Angry Mob Games|Frozen District|Mana Potion Studios|KojimaProductions|Strelka Games|Megame|LandCrab|Sky9 Games|Glaive Games|SoulGame|AntKarlovGames|Clever-Plays|Nyou Inc_|DefaultCompany|RedHook|GameAnalytics|mod\.io|EOSUserHelper|EpicOnlineServicesUIHelper|Goblinz Enterprises Limited|Doom Builder|DOSBox.*|bms|SRWE|\.tlauncher|df_launcher|GMEGLOBAL|LOOT|òàí÷èêè|Lakhya''s Innovation Inc|Andrew Sampson|gamepad-tool|Halfway|TKHGKNXA)$'
	if ($folder -match '\\AppData\\LocalLow\\') { return 'saves' }
	if ($name -match $windows) { return 'windows' }
	if ($name -match $live) { return 'live' }
	if ($name -match $cache) { return 'cache' }
	if ($name -match $saves) { return 'saves' }
	return 'leftover'
}

function Get-Installed {
	$keys = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
	$text = (Get-ItemProperty $keys -ErrorAction SilentlyContinue | ForEach-Object { "$($_.DisplayName)|$($_.Publisher)|$($_.InstallLocation)|$($_.UninstallString)" }) + (Get-AppxPackage | ForEach-Object { $_.Name })
	return (($text -join '|') -replace '[^a-zA-Z0-9|]', '').ToLowerInvariant()
}

function Invoke-Main([string]$candidates, [string]$output) {
	$installed = Get-Installed
	$rows = Import-Csv $candidates | Where-Object { $_.Running -ne 'True' -and $_.Path -ne 'True' -and [int]$_.Other -eq 0 -and [int]$_.Registry -le 50 } | ForEach-Object {
		$key = ((Split-Path $_.Folder -Leaf) -replace '-updater$', '' -replace '[^a-zA-Z0-9]', '').ToLowerInvariant()
		$kind = if ($key.Length -ge 3 -and $installed.Contains($key)) { 'installed' } else { Get-Kind $_.Folder }
		[pscustomobject]@{ kind = $kind; mb = [double]$_.Mb; newest = $_.Newest; references = [int]$_.Registry; folder = $_.Folder; pick = ($kind -in 'leftover', 'cache') -and $_.Newest -lt (Get-Date).AddMonths(-3).ToString('yyyy-MM-dd') }
	}
	$rows | ConvertTo-Json -Compress | Set-Content $output -Encoding utf8
	$rows | Group-Object kind | Select-Object Name, Count, @{ Name = 'GB'; Expression = { [math]::Round(($_.Group | Measure-Object mb -Sum).Sum / 1KB, 2) } }, @{ Name = 'PickedGB'; Expression = { [math]::Round(($_.Group | Where-Object pick | Measure-Object mb -Sum).Sum / 1KB, 2) } }
}

Invoke-Main $candidates $output
