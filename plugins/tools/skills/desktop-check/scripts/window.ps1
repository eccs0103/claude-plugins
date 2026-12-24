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

$every = [Windows.Automation.Condition]::TrueCondition
$windows = @([Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $every) | Where-Object { $_.Current.Name })

if ($Action -eq 'list') {
	$windows | ForEach-Object { [pscustomobject]@{ Process = (Get-Process -Id $_.Current.ProcessId).ProcessName; Title = $_.Current.Name } }
	return
}

if (-not $Title) { throw 'Pass -Title: a part of the window title.' }
$found = @($windows | Where-Object { $_.Current.Name.Contains($Title, 'OrdinalIgnoreCase') })
if (-not $found) {
	$dialog = [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::Window)
	$found = @($windows | ForEach-Object { $_.FindAll('Children', $dialog) } | Where-Object { $_.Current.Name.Contains($Title, 'OrdinalIgnoreCase') })
}
if ($found.Count -ne 1) { throw "$($found.Count) windows match '$Title': $($found.ForEach({ $_.Current.Name }) -join ' | ')" }
$window = $found[0]
$handle = [IntPtr]$window.Current.NativeWindowHandle
$hidden = [Desktop.Native]::IsIconic($handle)
if ($hidden) {
	[void][Desktop.Native]::ShowWindow($handle, 4)
	Start-Sleep 1
}

try {
	if ($Action -eq 'image') {
		if (-not $Path) { throw 'Pass -Path: the PNG file to write.' }
		$bounds = [Desktop.Native+Bounds]::new()
		[void][Desktop.Native]::GetWindowRect($handle, [ref]$bounds)
		$bitmap = [Drawing.Bitmap]::new($bounds.Right - $bounds.Left, $bounds.Bottom - $bounds.Top)
		$graphics = [Drawing.Graphics]::FromImage($bitmap)
		$target = $graphics.GetHdc()
		$drawn = [Desktop.Native]::PrintWindow($handle, $target, 2)
		$graphics.ReleaseHdc($target)
		if ($drawn) { $bitmap.Save($Path, [Drawing.Imaging.ImageFormat]::Png) }
		$graphics.Dispose()
		$bitmap.Dispose()
		if (-not $drawn) { throw 'Windows refused to draw this window: it probably runs as administrator.' }
		$Path
		return
	}

	$parts = @($window.FindAll('Descendants', $every))

	if ($Action -eq 'tree') {
		$parts | Where-Object { $_.Current.Name -or $_.Current.AutomationId } | ForEach-Object {
			[pscustomobject]@{
				Type = $_.Current.ControlType.ProgrammaticName -replace '^ControlType\.'
				Name = $_.Current.Name
				Id = $_.Current.AutomationId
				Enabled = $_.Current.IsEnabled
				Class = $_.Current.ClassName
				Can = ($_.GetSupportedPatterns().ProgrammaticName -replace 'PatternIdentifiers\.Pattern$') -join ' '
			}
		}
		return
	}

	if (-not $Name) { throw 'Pass -Name: the exact Name or Id from the tree.' }
	$match = @($parts | Where-Object { $_.Current.AutomationId -eq $Name })
	if (-not $match) { $match = @($parts | Where-Object { $_.Current.Name -eq $Name }) }
	if ($match.Count -ne 1) { throw "$($match.Count) controls match '$Name'." }
	$control = $match[0]
	if (-not $control.Current.IsEnabled) { throw "'$Name' is disabled." }

	if ($Action -eq 'fill') {
		$control.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($Text)
		return
	}

	$able = $control.GetSupportedPatterns()
	if ([Windows.Automation.InvokePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
	elseif ([Windows.Automation.TogglePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern).Toggle() }
	elseif ([Windows.Automation.SelectionItemPattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern).Select() }
	elseif ([Windows.Automation.ExpandCollapsePattern]::Pattern -in $able) { $control.GetCurrentPattern([Windows.Automation.ExpandCollapsePattern]::Pattern).Expand() }
	elseif ($control.Current.ClassName -match 'Button' -and $control.Current.NativeWindowHandle) {
		if (-not [Desktop.Native]::PostMessage([IntPtr]$control.Current.NativeWindowHandle, 0x00F5, 0, 0)) { throw "Windows blocked the press on '$Name': the program probably runs as administrator." }
	}
	else { throw "'$Name' cannot be pressed without the real mouse." }
}
finally {
	if ($hidden) { [void][Desktop.Native]::ShowWindow($handle, 7) }
}
