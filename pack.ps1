# GTD Manager Pack Script
$src = (Get-Item -Path ".").FullName
$zipFile = Join-Path $src "GTD-Manager-Release.zip"
$tmp = Join-Path $src "_tmp_pack"

Write-Host "Packing GTD Manager for distribution..."
Write-Host ""

# Remove old artifacts
if (Test-Path $zipFile) { Remove-Item $zipFile }
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }

# Build exclusion list from .gitignore patterns
$exclude = @('node_modules', '.git', '.prisma', 'dist', 'logs', 'backend\public')

# Robocopy to temp dir, excluding unwanted dirs
$robocopyArgs = @($src, $tmp, '/E', '/NDL', '/NFL', '/NJH', '/NJS')
foreach ($e in $exclude) {
    $robocopyArgs += '/XD'
    $robocopyArgs += $e
}
$robocopyArgs += '/XF'
$robocopyArgs += '*.db'
$robocopyArgs += '*.sqlite'
$robocopyArgs += '*_tmp_pack'
$robocopyArgs += '*GTD-Manager-Release*'

& robocopy $robocopyArgs

# Zip the temp directory
Add-Type -Assembly 'System.IO.Compression.FileSystem'
[System.IO.Compression.ZipFile]::CreateFromDirectory($tmp, $zipFile, [System.IO.Compression.CompressionLevel]::Optimal, $false)

# Cleanup temp
Remove-Item $tmp -Recurse -Force

$size = [math]::Round((Get-Item $zipFile).Length / 1KB)
$fileCount = (Get-ChildItem $src -Recurse -File | Where-Object {
    $f = $_.FullName.Substring($src.Length + 1)
    -not ($f -like '*node_modules*' -or $f -like '*\dist\*' -or $f -like '*.db' -or $f -like '*_tmp_pack*')
}).Count

Write-Host "Done!"
Write-Host "  File: GTD-Manager-发布版.zip"
Write-Host "  Size: ${size}KB"
Write-Host "  Files: ~${fileCount} source files (node_modules excluded)"
Write-Host ""
Write-Host "Copy this zip to target PC, then:"
Write-Host "  1. Install Node.js from https://nodejs.org"
Write-Host "  2. Unzip the file"
Write-Host "  3. Double-click build.bat"
Write-Host "  4. Double-click start.bat"
