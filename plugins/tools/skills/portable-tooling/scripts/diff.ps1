param([Parameter(Mandatory)] [string] $Root, [string] $Before = 'before', [Parameter(Mandatory)] [string] $After)

function Main {
	$folder = Join-Path $Root 'snapshots'
	$old = Get-Content (Join-Path $folder "$Before.txt")
	$new = Get-Content (Join-Path $folder "$After.txt")
	$temp = "folder|$([Environment]::GetEnvironmentVariable('TEMP', 'User'))|"
	$changes = Compare-Object $old $new
	$real = @($changes | Where-Object { -not $_.InputObject.StartsWith($temp) })
	$noise = @($changes | Where-Object { $_.InputObject.StartsWith($temp) })
	if ($real.Count -eq 0) { "IDENTICAL outside %TEMP% ($Before → $After)" } else { $real | ForEach-Object { "$(if ($_.SideIndicator -eq '=>') { '+' } else { '-' }) $($_.InputObject)" } }
	"%TEMP% churn: $($noise.Count) entries (other programs; review only if a name looks like ours)"
	$noise | ForEach-Object { "   $(if ($_.SideIndicator -eq '=>') { '+' } else { '-' }) $($_.InputObject.Substring($temp.Length))" }
}

Main
