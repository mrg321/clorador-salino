param([string]$Blender="C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    foreach ($folder in 'documentacion/mediciones','docs/modelos','docs/datos','docs/lib/draco') {
        New-Item -ItemType Directory -Force $folder | Out-Null
    }
    $sources=@('AS_IS2','TO_BE7','TO_BE10_SaltTek')
    if (Test-Path 'blender/TO_BE7_muse.blend') { $sources[1]='TO_BE7_muse' }
    foreach ($v in $sources) {
        if (!(Test-Path "blender/$v.blend")) {throw "Falta blender/$v.blend"}
        foreach ($script in 'exportar_modelos','validar_modelos') {
            $log="documentacion/$v-$script.log"
            Write-Host "$script $v"
            $preference=$ErrorActionPreference
            try {
                $ErrorActionPreference='Continue'
                & $Blender -b --factory-startup --disable-autoexec "blender/$v.blend" --python-exit-code 1 -P "scripts/$script.py" *> $log
                $exitCode=$LASTEXITCODE
            } finally {
                $ErrorActionPreference=$preference
            }
            if ($exitCode) {Get-Content $log -Tail 18; throw "Consulta $log"}
        }
    }
    & $Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/comparar_modelos.py *> documentacion/comparar.log
    if ($LASTEXITCODE) {throw 'Consulta documentacion/comparar.log'}
    node scripts/validar.mjs
    if ($LASTEXITCODE) {throw 'Error de validación'}
    Copy-Item node_modules/three/examples/jsm/libs/draco/gltf/* docs/lib/draco/
    Copy-Item node_modules/three/LICENSE docs/lib/LICENSE-three.txt
} finally {
    Pop-Location
}
