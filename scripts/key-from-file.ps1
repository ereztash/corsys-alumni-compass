# A box that copies an existing Anthropic key from a local .env file into this project's Vercel env
# (Production and Preview). The owner clicks the button. An agent never reads, prints or types the key.
# Nothing here prints the key or writes it to disk. Only its shape is checked, and then it goes to
# the Vercel CLI on stdin, the same way as scripts/key-box.ps1.
#
# Open it from the repo root with:
#   Start-Process powershell -ArgumentList '-NoProfile','-STA','-WindowStyle','Hidden','-File','scripts/key-from-file.ps1','<path to .env file>'
# Keep this file as UTF-8 with a byte-order mark, or Windows PowerShell 5.1 garbles the Hebrew.
# The result (exit code only) is written to alumni-compass-key-box.txt in the TEMP folder.
param([Parameter(Mandatory = $true)][string]$EnvFile)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$marker = Join-Path $env:TEMP 'alumni-compass-key-box.txt'
Remove-Item $marker -ErrorAction SilentlyContinue

$form = New-Object System.Windows.Forms.Form
$form.Text = 'מפתח קיים למצפן הבוגרים'
$form.ClientSize = New-Object System.Drawing.Size(580, 250)
$form.StartPosition = 'CenterScreen'
$form.TopMost = $true
$form.RightToLeft = 'Yes'
$form.RightToLeftLayout = $true
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.Font = New-Object System.Drawing.Font('Segoe UI', 11)

$label = New-Object System.Windows.Forms.Label
$label.Text = "המפתח של Anthropic שכבר שמור בקובץ הזה יועבר למצפן (גרסה חיה וגרסת תצוגה):`r`n$EnvFile`r`nהמפתח לא מוצג ולא נשמר במקום נוסף במחשב."
$label.Location = New-Object System.Drawing.Point(20, 15)
$label.Size = New-Object System.Drawing.Size(540, 95)
$form.Controls.Add($label)

$status = New-Object System.Windows.Forms.Label
$status.Location = New-Object System.Drawing.Point(20, 115)
$status.Size = New-Object System.Drawing.Size(540, 65)
$form.Controls.Add($status)

$go = New-Object System.Windows.Forms.Button
$go.Text = 'העברה'
$go.Location = New-Object System.Drawing.Point(20, 195)
$go.Size = New-Object System.Drawing.Size(130, 38)
$form.Controls.Add($go)
$form.AcceptButton = $go

$script:done = $false

$go.Add_Click({
    if ($script:done) { $form.Close(); return }

    $value = $null
    try {
        $line = Get-Content -LiteralPath $EnvFile -Encoding UTF8 -ErrorAction Stop |
            Where-Object { $_ -match '^\s*(export\s+)?ANTHROPIC_API_KEY\s*=' } | Select-Object -First 1
        if ($line) { $value = ($line -replace '^\s*(export\s+)?ANTHROPIC_API_KEY\s*=\s*', '').Trim().Trim('"').Trim("'").Trim() }
    } catch {}
    $line = $null

    if (-not $value -or $value -notmatch '^sk-ant-\S{30,}$') {
        $status.ForeColor = [System.Drawing.Color]::DarkRed
        $status.Text = 'לא נמצא בקובץ מפתח בצורה של Anthropic (שורת ANTHROPIC_API_KEY שמתחילה ב-sk-ant-). שום דבר לא נשמר.'
        $value = $null
        $script:done = $true
        $go.Text = 'סגירה'
        Set-Content -Path $marker -Value 'exit=2' -Encoding ascii
        return
    }

    $go.Enabled = $false
    $status.ForeColor = [System.Drawing.Color]::Black
    $status.Text = 'נמצא מפתח בצורה הנכונה. שומר ב-Vercel, כמה שניות.'
    $form.Refresh()

    $code = 1
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = 'cmd.exe'
        $psi.Arguments = '/c vercel env add ANTHROPIC_API_KEY production,preview --sensitive --force --yes'
        $psi.WorkingDirectory = Split-Path $PSScriptRoot -Parent
        $psi.RedirectStandardInput = $true
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        $proc = [System.Diagnostics.Process]::Start($psi)
        # Raw bytes, so no byte-order mark and no line ending reach the stored value.
        $bytes = [System.Text.Encoding]::ASCII.GetBytes($value)
        $proc.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
        $proc.StandardInput.BaseStream.Flush()
        $proc.StandardInput.Close()
        if ($proc.WaitForExit(120000)) { $code = $proc.ExitCode } else { try { $proc.Kill() } catch {}; $code = 124 }
    } catch {
        $code = 1
    }
    $value = $null
    $bytes = $null
    Set-Content -Path $marker -Value "exit=$code" -Encoding ascii

    $script:done = $true
    $go.Text = 'סגירה'
    $go.Enabled = $true
    if ($code -eq 0) {
        $status.ForeColor = [System.Drawing.Color]::DarkGreen
        $status.Text = 'נשמר. אפשר לסגור את החלון. Claude יפרוס מחדש את גרסת התצוגה ויבדוק.'
    } else {
        $status.ForeColor = [System.Drawing.Color]::DarkRed
        $status.Text = "השמירה ב-Vercel לא הצליחה (קוד $code). אפשר לסגור, ולבדוק שה-CLI של Vercel מחובר."
    }
})

$form.Add_Shown({ $form.Activate(); $go.Focus() })
[void]$form.ShowDialog()
