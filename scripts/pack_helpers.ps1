# Shared helpers for Pesce Palla Party open-data pack builders
$script:Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$script:WdHeaders = @{ "User-Agent" = "PescePallaPartyBuilder/2.0 (https://github.com/EdiLipo/pesce-palla-party)" }

function Get-NormKey([string]$s) {
  if ([string]::IsNullOrWhiteSpace($s)) { return "" }
  $d = $s.Trim().ToLowerInvariant().Normalize([System.Text.NormalizationForm]::FormD)
  $sb = New-Object System.Text.StringBuilder
  foreach ($ch in $d.ToCharArray()) {
    $cat = [System.Globalization.CharUnicodeInfo]::GetUnicodeCategory($ch)
    if ($cat -ne [System.Globalization.UnicodeCategory]::NonSpacingMark) {
      [void]$sb.Append($ch)
    }
  }
  $clean = $sb.ToString() -replace '[''’‘"`“”\-–—_./(),:;!?+&]+', ' '
  $clean = ($clean -replace '\s+', ' ').Trim()
  foreach ($art in @('il ', 'lo ', 'la ', 'i ', 'gli ', 'le ', 'un ', 'uno ', 'una ', 'l ', 'the ', 'a ', 'an ')) {
    if ($clean.StartsWith($art) -and ($clean.Length - $art.Length) -ge 2) {
      $clean = $clean.Substring($art.Length).Trim()
      break
    }
  }
  return $clean
}

function Invoke-Wikidata([string]$sparql, [string]$label, [int]$timeoutSec = 40) {
  Write-Host "[WD] $label ..."
  for ($try = 1; $try -le 2; $try++) {
    try {
      $enc = [System.Uri]::EscapeDataString($sparql)
      $url = "https://query.wikidata.org/sparql?format=json&query=$enc"
      $resp = Invoke-RestMethod -Uri $url -Headers $script:WdHeaders -TimeoutSec $timeoutSec
      $rows = @($resp.results.bindings)
      Write-Host "  -> $($rows.Count) rows"
      return $rows
    } catch {
      Write-Warning "  [WD try $try] $label failed: $($_.Exception.Message)"
      Start-Sleep -Seconds 2
    }
  }
  return @()
}

function New-CategoryBucket([string]$id, [string]$group, [string]$prompt, [string]$icon, [string[]]$exclude = @(), [string]$compactPackKey = "") {
  return [ordered]@{
    id             = $id
    group          = $group
    prompt         = $prompt
    icon           = $icon
    exclude        = @($exclude)
    compactPackKey = $compactPackKey
    comune         = (New-Object System.Collections.Generic.List[string])
    nonComune      = (New-Object System.Collections.Generic.List[string])
    raro           = (New-Object System.Collections.Generic.List[string])
    leggendario    = (New-Object System.Collections.Generic.List[string])
    seen           = (New-Object 'System.Collections.Generic.HashSet[string]')
    seenAlias      = (New-Object 'System.Collections.Generic.HashSet[string]')
    excludedSet    = (New-Object 'System.Collections.Generic.HashSet[string]')
  }
}

function Add-Entry($bucket, [string]$tier, [string]$rawLine) {
  if ([string]::IsNullOrWhiteSpace($rawLine)) { return $false }
  if ($bucket.excludedSet.Count -eq 0 -and $bucket.exclude.Count -gt 0) {
    foreach ($ex in $bucket.exclude) {
      $ek = Get-NormKey $ex
      if ($ek) { [void]$bucket.excludedSet.Add($ek) }
    }
  }
  $parts = @($rawLine -split '\|' | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
  if ($parts.Count -eq 0) { return $false }
  $canon = $parts[0]
  if ($canon -match '^Q\d+$' -or $canon.Length -lt 2 -or $canon.Length -gt 75) { return $false }
  $ck = Get-NormKey $canon
  if (-not $ck -or $bucket.excludedSet.Contains($ck) -or $bucket.seen.Contains($ck) -or $bucket.seenAlias.Contains($ck)) { return $false }

  $validParts = New-Object System.Collections.Generic.List[string]
  $validParts.Add($canon)
  [void]$bucket.seen.Add($ck)
  [void]$bucket.seenAlias.Add($ck)

  for ($i = 1; $i -lt $parts.Count; $i++) {
    $al = $parts[$i]
    if ($al -match '^Q\d+$' -or $al.Length -lt 2 -or $al.Length -gt 75) { continue }
    $ak = Get-NormKey $al
    if (-not $ak -or $bucket.excludedSet.Contains($ak) -or $bucket.seenAlias.Contains($ak)) { continue }
    [void]$bucket.seenAlias.Add($ak)
    $validParts.Add($al)
  }

  $bucket[$tier].Add(($validParts -join '|'))
  return $true
}

function ConvertTo-PackCategoryObj($b) {
  $obj = [ordered]@{
    id     = $b.id
    group  = $b.group
    prompt = $b.prompt
    icon   = $b.icon
  }
  if ($b.compactPackKey) { $obj.compactPackKey = $b.compactPackKey }
  if ($b.exclude.Count -gt 0) { $obj.exclude = @($b.exclude) }
  $obj.tiers = [ordered]@{
    comune      = @($b.comune)
    nonComune   = @($b.nonComune)
    raro        = @($b.raro)
    leggendario = @($b.leggendario)
  }
  return $obj
}

function Write-PackFile([string]$outPath, [string]$packId, [array]$categoryObjs, [string]$comment) {
  $json = ($categoryObjs | ConvertTo-Json -Depth 6 -Compress)
  $js = "// $comment`n(function (root) {`n  'use strict';`n  root.PUFFER_PACKS = root.PUFFER_PACKS || {};`n  root.PUFFER_PACKS['$packId'] = $json;`n})(typeof window !== 'undefined' ? window : globalThis);`n"
  [System.IO.File]::WriteAllText($outPath, $js, $script:Utf8NoBom)
  $kb = [Math]::Round((Get-Item $outPath).Length / 1KB, 1)
  Write-Host "WROTE $outPath ($($categoryObjs.Count) categories, $kb KB)"
}
