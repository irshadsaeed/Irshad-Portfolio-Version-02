# Uploads local project folders to GitHub as PRIVATE repos (you can make any public later).
# Needs: Git and GitHub CLI (winget install GitHub.cli), then run once:  gh auth login
# Review the list below first. Do NOT upload code you don't own (client work, Addify modules)
# as public without permission.

$root = "D:\Irshad Saeed Projects"
$projects = @(
  "bilal project",
  "distinctive-fleet",
  "nusuk-guide",
  "Recipe Project (react.js and node.js)",
  "aa_not uploaded to github\dashboard-project",
  "aa_not uploaded to github\nexora-social-media-AI-agent",
  "aa_not uploaded to github\suliman-alzaid-trading-company",
  "aa_not uploaded to github\Zynex Technology"
)

foreach ($p in $projects) {
  $dir = Join-Path $root $p
  if (-not (Test-Path $dir)) { Write-Host "Skip (not found): $p" -ForegroundColor Yellow; continue }
  $name = (Split-Path $p -Leaf) -replace '[^A-Za-z0-9._-]+','-' -replace '-+$',''
  Push-Location $dir
  if (-not (Test-Path ".gitignore")) { "node_modules/`n.next/`ndist/`nbuild/`nvendor/`n.env`n.env.*`n" | Out-File .gitignore -Encoding utf8 }
  if (-not (Test-Path ".git")) { git init -b main | Out-Null }
  git add -A
  git commit -m "Initial upload" 2>$null | Out-Null
  if (-not (git remote 2>$null)) { gh repo create $name --private --source . --push }
  else { git push }
  Write-Host "Done: $name" -ForegroundColor Green
  Pop-Location
}
