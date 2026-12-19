param([Parameter(Mandatory)] [string] $Root)

function Set-WorkEnvironment([string] $Root) {
	$tools = Join-Path $Root 'tools'
	$env:UV_CACHE_DIR = Join-Path $tools 'uv-cache'
	$env:UV_PYTHON_INSTALL_DIR = Join-Path $tools 'python'
	$env:UV_PYTHON_BIN_DIR = Join-Path $tools 'python-bin'
	$env:UV_TOOL_DIR = Join-Path $tools 'uv-tools'
	$env:UV_TOOL_BIN_DIR = Join-Path $tools 'uv-bin'
	$env:UV_PYTHON_INSTALL_REGISTRY = '0'
	$env:UV_NO_MODIFY_PATH = '1'
	$env:UV_NO_CONFIG = '1'
	$env:UV_PYTHON_PREFERENCE = 'only-managed'
	$env:UV_LINK_MODE = 'copy'
	$env:PIP_CACHE_DIR = Join-Path $tools 'pip-cache'
	$env:XDG_CACHE_HOME = Join-Path $tools 'xdg-cache'
	$env:HF_HOME = Join-Path $tools 'hf'
	$env:TORCH_HOME = Join-Path $tools 'torch'
	$env:TORCHINDUCTOR_CACHE_DIR = Join-Path $tools 'inductor'
	$env:CUDA_CACHE_PATH = Join-Path $tools 'cuda-cache'
	$env:CUPY_CACHE_DIR = Join-Path $tools 'cupy-cache'
	$env:MPLCONFIGDIR = Join-Path $tools 'matplotlib'
	$env:TEMP = Join-Path $tools 'tmp'
	$env:TMP = $env:TEMP
	foreach ($folder in $env:UV_CACHE_DIR, $env:UV_PYTHON_INSTALL_DIR, $env:UV_PYTHON_BIN_DIR, $env:TEMP) { New-Item -ItemType Directory -Force -Path $folder | Out-Null }
	$env:PATH = "$tools;$(Join-Path $tools 'venv\Scripts');$env:PATH"
}

Set-WorkEnvironment $Root
