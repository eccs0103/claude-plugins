param(
	[Parameter(Mandatory)][ValidateSet('list', 'image', 'tree', 'press', 'fill')][string]$Action,
	[string]$Title,
	[string]$Name,
	[string]$Text,
	[string]$Path
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing
Add-Type -Namespace Desktop -Name Native -MemberDefinition @'
[StructLayout(LayoutKind.Sequential)] public struct Bounds { public int Left, Top, Right, Bottom; }
[DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Bounds bounds);
[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
[DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr window, IntPtr target, uint flags);
[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr first, IntPtr second);
'@
[void][Desktop.Native]::SetThreadDpiAwarenessContext([IntPtr]::new(-4))

function Get-Windows {
	return [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', [Windows.Automation.Condition]::TrueCondition) | Where-Object { $_.Current.Name }
}

function Find-Window([string]$title) {
	if (-not $title) { throw 'Pass -Title: a part of the window title.' }
	$windows = @(Get-Windows)
	$found = @($windows | Where-Object { $_.Current.Name.Contains($title, 'OrdinalIgnoreCase') })
	if (-not $found) {
		$dialog = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::Window)
		$found = @($windows | ForEach-Object { $_.FindAll('Children', $dialog) } | Where-Object { $_.Current.Name.Contains($title, 'OrdinalIgnoreCase') })
	}
	if ($found.Count -ne 1) { throw "$($found.Count) windows match '$title': $($found.ForEach({ $_.Current.Name }) -join ' | ')" }
	return $found[0]
}

function Save-Image([IntPtr]$handle, [string]$path) {
	if (-not $path) { throw 'Pass -Path: the PNG file to write.' }
	$bounds = [Desktop.Native+Bounds]::new()
	[void][Desktop.Native]::GetWindowRect($handle, [ref]$bounds)
	$bitmap = [Drawing.Bitmap]::new($bounds.Right - $bounds.Left, $bounds.Bottom - $bounds.Top)
	$graphics = [Drawing.Graphics]::FromImage($bitmap)
	$target = $graphics.GetHdc()
	$drawn = [Desktop.Native]::PrintWindow($handle, $target, 2)
	$graphics.ReleaseHdc($target)
	if ($drawn) { $bitmap.Save($path, [Drawing.Imaging.ImageFormat]::Png) }
	$graphics.Dispose()
	$bitmap.Dispose()
	if (-not $drawn) { throw 'Windows refused to draw this window: it probably runs as administrator.' }
	return $path
}

function Get-Parts($window) {
	return $window.FindAll('Descendants', [Windows.Automation.Condition]::TrueCondition)
}

function Get-Tree($window) {
	Get-Parts $window | Where-Object { $_.Current.Name -or $_.Current.AutomationId } | ForEach-Object {
		[pscustomobject]@{
			Type = $_.Current.ControlType.ProgrammaticName -replace '^ControlType\.'
			Name = $_.Current.Name
			Id = $_.Current.AutomationId
			Enabled = $_.Current.IsEnabled
			Class = $_.Current.ClassName
			Can = ($_.GetSupportedPatterns().ProgrammaticName -replace 'PatternIdentifiers\.Pattern$') -join ' '
		}
	}
}

function Find-Control($window, [string]$name) {
	if (-not $name) { throw 'Pass -Name: the exact Name or Id from the tree.' }
	$parts = @(Get-Parts $window)
	$found = @($parts | Where-Object { $_.Current.AutomationId -eq $name })
	if (-not $found) { $found = @($parts | Where-Object { $_.Current.Name -eq $name }) }
	if ($found.Count -ne 1) { throw "$($found.Count) controls match '$name'." }
	if (-not $found[0].Current.IsEnabled) { throw "'$name' is disabled." }
	return $found[0]
}

function Set-Text($control, [string]$text) {
	$control.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($text)
}

function Invoke-Press($control, [string]$name) {
	$able = $control.GetSupportedPatterns()
	if ([Windows.Automation.InvokePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
	elseif ([Windows.Automation.TogglePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern).Toggle() }
	elseif ([Windows.Automation.SelectionItemPattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern).Select() }
	elseif ([Windows.Automation.ExpandCollapsePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.ExpandCollapsePattern]::Pattern).Expand() }
	elseif ($control.Current.ClassName -match 'Button' -and $control.Current.NativeWindowHandle) {
		if (-not [Desktop.Native]::PostMessage([IntPtr]$control.Current.NativeWindowHandle, 0x00F5, 0, 0)) { throw "Windows blocked the press on '$name': the program probably runs as administrator." }
	}
	else { throw "'$name' cannot be pressed without the real mouse." }
}

function Invoke-Main([string]$action, [string]$title, [string]$name, [string]$text, [string]$path) {
	if ($action -eq 'list') {
		Get-Windows | ForEach-Object { [pscustomobject]@{ Process = (Get-Process -Id $_.Current.ProcessId).ProcessName; Title = $_.Current.Name } }
		return
	}
	$window = Find-Window $title
	$handle = [IntPtr]$window.Current.NativeWindowHandle
	$hidden = [Desktop.Native]::IsIconic($handle)
	if ($hidden) {
		[void][Desktop.Native]::ShowWindow($handle, 4)
		Start-Sleep 1
	}
	try {
		switch ($action) {
			'image' { Save-Image $handle $path }
			'tree' { Get-Tree $window }
			'fill' { Set-Text (Find-Control $window $name) $text }
			'press' { Invoke-Press (Find-Control $window $name) $name }
		}
	}
	finally {
		if ($hidden) { [void][Desktop.Native]::ShowWindow($handle, 7) }
	}
}

Invoke-Main $Action $Title $Name $Text $Path
