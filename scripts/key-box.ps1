# A box where the site's owner pastes the model key himself. An agent never types the key or sees it.
# Nothing here prints the key or writes it to disk. Only its shape is checked, and then it goes to
# the Vercel CLI on stdin. After it reports exit=0, redeploy: the page reads the connection at build.
#
# Copied from the pain map's box (pain-intelligence/scripts/key-box.ps1). Stores the key for Production and Preview.
# Open it from the repo root with:
#   Start-Process powershell -ArgumentList '-NoProfile','-STA','-WindowStyle','Hidden','-File','scripts/key-box.ps1'
# Do not pass -WindowStyle Hidden to Start-Process itself: that also hides the box.
# Keep this file as UTF-8 with a byte-order mark, or Windows PowerShell 5.1 garbles the Hebrew.
# The result (exit code only) is written to alumni-compass-key-box.txt in the TEMP folder.
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$marker = Join-Path $env:TEMP 'alumni-compass-key-box.txt'
Remove-Item $marker -ErrorAction SilentlyContinue

$form = New-Object System.Windows.Forms.Form
$form.Text = 'מפתח Anthropic למצפן הבוגרים'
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
$label.Text = "1. בדפדפן: Create Key ואז Copy.`r`n2. כאן: Ctrl+V בתיבה, ואז «שמירה». המפתח מוסתר, ולא נשמר במחשב."
$label.Location = New-Object System.Drawing.Point(20, 15)
$label.Size = New-Object System.Drawing.Size(540, 55)
$form.Controls.Add($label)

$box = New-Object System.Windows.Forms.TextBox
$box.UseSystemPasswordChar = $true
$box.RightToLeft = 'No'
$box.Location = New-Object System.Drawing.Point(20, 80)
$box.Size = New-Object System.Drawing.Size(540, 30)
$form.Controls.Add($box)

$status = New-Object System.Windows.Forms.Label
$status.Location = New-Object System.Drawing.Point(20, 120)
$status.Size = New-Object System.Drawing.Size(540, 60)
$form.Controls.Add($status)

$save = New-Object System.Windows.Forms.Button
$save.Text = 'שמירה'
$save.Location = New-Object System.Drawing.Point(20, 195)
$save.Size = New-Object System.Drawing.Size(130, 38)
$form.Controls.Add($save)
$form.AcceptButton = $save

$script:done = $false

$save.Add_Click({
    if ($script:done) { $form.Close(); return }

    $value = $box.Text.Trim()
    if ($value -notmatch '^sk-ant-\S{30,}$') {
        $status.ForeColor = [System.Drawing.Color]::DarkRed
        $status.Text = "זה לא נראה כמו מפתח של Anthropic: $($value.Length) תווים, והוא אמור להתחיל ב-sk-ant-. מעתיקים שוב בדפדפן ומדביקים."
        $box.SelectAll()
        $box.Focus()
        return
    }

    $save.Enabled = $false
    $box.Enabled = $false
    $status.ForeColor = [System.Drawing.Color]::Black
    $status.Text = 'הצורה נכונה. שומר ב-Vercel, כמה שניות.'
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
    $box.Text = ''
    Set-Content -Path $marker -Value "exit=$code" -Encoding ascii

    $script:done = $true
    $save.Text = 'סגירה'
    $save.Enabled = $true
    if ($code -eq 0) {
        $status.ForeColor = [System.Drawing.Color]::DarkGreen
        $status.Text = 'נשמר. אפשר לסגור את החלון. Claude יפרוס מחדש את גרסת התצוגה ויבדוק.'
    } else {
        $status.ForeColor = [System.Drawing.Color]::DarkRed
        $status.Text = "השמירה ב-Vercel לא הצליחה (קוד $code). אפשר לסגור, ולבדוק שה-CLI של Vercel מחובר."
    }
})

$form.Add_Shown({ $form.Activate(); $box.Focus() })
[void]$form.ShowDialog()
