# Pesce Palla Party — Open-Data Corpora + Wikidata Integration Builder (v15)
# Fetches real dariusk/corpora CC0 JSON + Wikidata SPARQL sitelinks,
# ranks every entry objectively into comune / nonComune / raro / leggendario,
# and merges 36 new categories cleanly into the 8 existing Theme Packs.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. "$PSScriptRoot\pack_helpers.ps1"
. "$PSScriptRoot\corpora_data_a.ps1"
. "$PSScriptRoot\corpora_data_b.ps1"

$script:CorporaBase = 'https://raw.githubusercontent.com/dariusk/corpora/master/data/'

function Get-CorporaStrings([string]$relPath) {
  if ([string]::IsNullOrWhiteSpace($relPath)) { return @() }
  $url = $script:CorporaBase + $relPath
  try {
    $json = Invoke-RestMethod -Uri $url -TimeoutSec 20
  } catch {
    Write-Warning "  [Corpora] FAIL $relPath : $($_.Exception.Message)"
    return @()
  }
  $items = New-Object System.Collections.Generic.List[string]

  # Check for explicit famousDuos array (ignore first/second split fragments)
  if ($json.PSObject.Properties['famousDuos'] -and $json.famousDuos -is [System.Collections.IEnumerable]) {
    return @($json.famousDuos | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_.Length -ge 2 -and $_.Length -le 65 })
  }

  function Extract-Values($node, [int]$depth = 0) {
    if ($null -eq $node -or $depth -gt 4) { return }
    if ($node -is [string]) {
      $s = $node.Trim()
      if ($s.Length -ge 2 -and $s.Length -le 65 -and $s -notmatch '^https?://' -and $s -notmatch 'wikipedia\.org') {
        $items.Add($s)
      }
      return
    }
    if ($node -is [System.Collections.IEnumerable] -and -not ($node -is [System.Collections.IDictionary])) {
      foreach ($el in $node) { Extract-Values $el ($depth + 1) }
      return
    }
    if ($node -is [pscustomobject]) {
      $props = @($node.PSObject.Properties)
      # Skip metadata fields
      $nameProp = $props | Where-Object { $_.Name -in @('name', 'common', 'title', 'label', 'sign', 'team') } | Select-Object -First 1
      if ($nameProp -and $nameProp.Value -is [string] -and $props.Count -le 8) {
        Extract-Values $nameProp.Value ($depth + 1)
        return
      }
      foreach ($p in $props) {
        if ($p.Name -in @('description', 'source', 'sources', 'meta', 'url', 'link', 'notes', 'comment', 'reference', 'references', 'wikipedia', 'date', 'dates')) { continue }
        Extract-Values $p.Value ($depth + 1)
      }
    }
  }

  Extract-Values $json 0
  return @($items)
}

function Clean-CandidateName([string]$s) {
  if ([string]::IsNullOrWhiteSpace($s)) { return '' }
  $t = $s.Trim()
  # Strip Wikipedia wiki-italic/bold quote artifacts (e.g. ''El Clásico'')
  $t = $t -replace "^'+|'+$", ''
  # Strip parenthetical disambiguations like "(film)", "(band)", "(drink)"
  $t = $t -replace '\s*\([^)]{1,30}\)\s*$', ''
  $t = ($t -replace '\s+', ' ').Trim()
  # Drop strings with pipe, HTML, or weird junk
  if ($t -match '[|<>\[\]{}]' -or $t -match '^Q\d+$' -or $t -match 'Ã|â€|ï¿½|\uFFFD') { return '' }
  if ($t.Length -lt 2 -or $t.Length -gt 65) { return '' }
  return $t
}

function Build-HybridCategory {
  param(
    [string]$Id,
    [string]$Group,
    [string]$Prompt,
    [string]$Icon,
    [string]$CorporaPath,
    [string[]]$ExtraCorporaPaths = @(),
    [string]$Sparql = '',
    [string[]]$CoreSeeds = @(),
    [string[]]$ExcludeTerms = @(),
    [int]$MaxItems = 120
  )

  Write-Host "`n=== Building [$Group] $Id ==="

  $excludeSet = New-Object 'System.Collections.Generic.HashSet[string]'
  foreach ($ex in $ExcludeTerms) {
    $ek = Get-NormKey $ex
    if ($ek) { [void]$excludeSet.Add($ek) }
  }

  # 1. Fetch Wikidata items with real sitelinks
  $wdMap = @{}       # normKey -> @{ canon; aliases; sl }
  $wdList = New-Object System.Collections.Generic.List[object]
  if (-not [string]::IsNullOrWhiteSpace($Sparql)) {
    $rows = Invoke-Wikidata $Sparql "$Id" 45
    foreach ($r in $rows) {
      $itLbl = if ($r.itLabel) { Clean-CandidateName $r.itLabel.value } else { '' }
      $enLbl = if ($r.enLabel) { Clean-CandidateName $r.enLabel.value } else { '' }
      $sl = if ($r.sl) { [int]$r.sl.value } else { 0 }
      $canon = if ($itLbl) { $itLbl } else { $enLbl }
      if (-not $canon) { continue }
      $aliases = New-Object System.Collections.Generic.List[string]
      if ($enLbl -and (Get-NormKey $enLbl) -ne (Get-NormKey $canon)) {
        $aliases.Add($enLbl)
      }
      $rec = [pscustomobject]@{
        canon   = $canon
        aliases = @($aliases)
        sl      = $sl
        source  = 'wd'
      }
      $wdList.Add($rec)
      $ck = Get-NormKey $canon
      if ($ck -and -not $wdMap.ContainsKey($ck)) { $wdMap[$ck] = $rec }
      if ($enLbl) {
        $ek = Get-NormKey $enLbl
        if ($ek -and -not $wdMap.ContainsKey($ek)) { $wdMap[$ek] = $rec }
      }
    }
  }

  # 2. Fetch dariusk/corpora list(s)
  $corpAll = New-Object System.Collections.Generic.List[string]
  if ($CorporaPath) {
    $c1 = Get-CorporaStrings $CorporaPath
    Write-Host "  [Corpora] $CorporaPath -> $($c1.Count) raw terms"
    foreach ($x in $c1) { $corpAll.Add($x) }
  }
  foreach ($ep in $ExtraCorporaPaths) {
    $c2 = Get-CorporaStrings $ep
    Write-Host "  [Corpora] $ep -> $($c2.Count) raw terms"
    foreach ($x in $c2) { $corpAll.Add($x) }
  }

  # 3. Merge into unified scored list (prefer Italian CoreSeed labels + real WD sitelinks)
  $merged = New-Object System.Collections.Generic.List[object]
  $seenCanon = New-Object 'System.Collections.Generic.HashSet[string]'
  $seenAlias = New-Object 'System.Collections.Generic.HashSet[string]'

  function Try-Register($rawCanon, [string[]]$rawAliases, [int]$score, [string]$src) {
    $canon = Clean-CandidateName $rawCanon
    if (-not $canon) { return }
    $ck = Get-NormKey $canon
    if (-not $ck -or $excludeSet.Contains($ck) -or $seenCanon.Contains($ck) -or $seenAlias.Contains($ck)) { return }

    $validAliases = New-Object System.Collections.Generic.List[string]
    [void]$seenCanon.Add($ck)
    [void]$seenAlias.Add($ck)
    foreach ($a in $rawAliases) {
      $ca = Clean-CandidateName $a
      if (-not $ca) { continue }
      $ak = Get-NormKey $ca
      if (-not $ak -or $excludeSet.Contains($ak) -or $seenAlias.Contains($ak) -or $seenCanon.Contains($ak)) { continue }
      [void]$seenAlias.Add($ak)
      $validAliases.Add($ca)
    }
    $merged.Add([pscustomobject]@{
      line   = (@($canon) + @($validAliases)) -join '|'
      score  = $score
      source = $src
    })
  }

  # First pass: Core Italian seeds (inherit real WD sitelinks when matched!)
  $seedIdx = 0
  foreach ($raw in $CoreSeeds) {
    $seedIdx++
    $parts = @($raw -split '\|' | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
    if ($parts.Count -eq 0) { continue }
    $bestSl = 0
    $extraAliases = New-Object System.Collections.Generic.List[string]
    for ($i = 1; $i -lt $parts.Count; $i++) { $extraAliases.Add($parts[$i]) }

    foreach ($p in $parts) {
      $pk = Get-NormKey $p
      if ($pk -and $wdMap.ContainsKey($pk)) {
        $match = $wdMap[$pk]
        if ($match.sl -gt $bestSl) { $bestSl = $match.sl }
        foreach ($ma in $match.aliases) { $extraAliases.Add($ma) }
      }
    }
    # If no WD match for core seed, give a descending popularity proxy so top-listed everyday Italian answers stay high
    $score = if ($bestSl -gt 0) { $bestSl } else { [Math]::Max(15, 110 - $seedIdx) }
    Try-Register $parts[0] @($extraAliases) $score 'seed'
  }

  # Second pass: Wikidata entries sorted by sitelinks
  foreach ($w in ($wdList | Sort-Object -Property sl -Descending)) {
    Try-Register $w.canon $w.aliases $w.sl 'wd'
  }

  # Third pass: Corpora entries (skip already merged, attach WD sitelinks if matched; otherwise long-tail score 5)
  $corpAdded = 0
  foreach ($rawC in $corpAll) {
    if ($merged.Count -ge ($MaxItems + 40)) { break }
    $cName = Clean-CandidateName $rawC
    if (-not $cName) { continue }
    # Skip overly descriptive or sentence-like corpora strings
    if (($cName -split '\s+').Count -gt 5) { continue }
    $ck = Get-NormKey $cName
    if (-not $ck -or $seenCanon.Contains($ck) -or $seenAlias.Contains($ck)) { continue }
    $sl = 5
    $al = @()
    $canon = $cName
    if ($wdMap.ContainsKey($ck)) {
      $m = $wdMap[$ck]
      $sl = $m.sl
      $canon = $m.canon
      $al = @($m.aliases) + @($cName)
    }
    Try-Register $canon $al $sl 'corpora'
    $corpAdded++
  }

  # Sort objectively by score descending, take up to MaxItems
  $final = @($merged | Sort-Object -Property score -Descending | Select-Object -First $MaxItems)
  $n = $final.Count

  $bucket = New-CategoryBucket -id $Id -group $Group -prompt $Prompt -icon $Icon
  if ($n -eq 0) {
    Write-Warning "  [EMPTY] $Id has 0 items!"
    return (ConvertTo-PackCategoryObj $bucket)
  }

  # Objective 4-tier quantile split (top 22% comune, next 26% nonComune, next 26% raro, bottom 26% leggendario)
  $cut1 = [Math]::Max(1, [Math]::Round($n * 0.22))
  $cut2 = [Math]::Max($cut1 + 1, [Math]::Round($n * 0.48))
  $cut3 = [Math]::Max($cut2 + 1, [Math]::Round($n * 0.74))
  for ($i = 0; $i -lt $n; $i++) {
    $tier = if ($i -lt $cut1) { 'comune' }
            elseif ($i -lt $cut2) { 'nonComune' }
            elseif ($i -lt $cut3) { 'raro' }
            else { 'leggendario' }
    [void](Add-Entry $bucket $tier $final[$i].line)
  }

  $total = $bucket.comune.Count + $bucket.nonComune.Count + $bucket.raro.Count + $bucket.leggendario.Count
  Write-Host "  -> DONE $Id : $total entries (C=$($bucket.comune.Count), NC=$($bucket.nonComune.Count), R=$($bucket.raro.Count), L=$($bucket.leggendario.Count)) [wd=$($wdList.Count), corpAdded=$corpAdded]"
  return (ConvertTo-PackCategoryObj $bucket)
}

function Merge-PackFile([string]$packId, [array]$newCats) {
  $fileName = "pack_$($packId.ToLowerInvariant()).js"
  $path = Join-Path $root "packs\$fileName"
  $raw = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)

  # Extract JSON array after `root.PUFFER_PACKS['ID'] = `
  $marker = "root.PUFFER_PACKS['$packId'] = "
  $idx = $raw.IndexOf($marker)
  if ($idx -lt 0) { throw "Marker not found in $path" }
  $header = $raw.Substring(0, $idx + $marker.Length)
  $rest = $raw.Substring($idx + $marker.Length)
  $endMarker = "`;`n})(typeof window"
  $endIdx = $rest.IndexOf($endMarker)
  if ($endIdx -lt 0) {
    $endMarker = ";`r`n})(typeof window"
    $endIdx = $rest.IndexOf($endMarker)
  }
  if ($endIdx -lt 0) {
    $endIdx = $rest.LastIndexOf(";")
  }
  $jsonText = $rest.Substring(0, $endIdx)
  $existing = @($jsonText | ConvertFrom-Json)

  $newIds = New-Object 'System.Collections.Generic.HashSet[string]'
  foreach ($nc in $newCats) { [void]$newIds.Add($nc.id) }

  # Preserve all existing non-replaced categories in exact order, then append new ones
  $combined = New-Object System.Collections.Generic.List[object]
  foreach ($ec in $existing) {
    if (-not $newIds.Contains($ec.id)) { $combined.Add($ec) }
  }
  foreach ($nc in $newCats) { $combined.Add($nc) }

  $encodedItems = foreach ($item in $combined) {
    ($item | ConvertTo-Json -Depth 6 -Compress)
  }
  $jsonOut = '[' + ($encodedItems -join ',') + ']'
  $comment = "Pesce Palla Party — Pack $packId ($($combined.Count) categorie, aggiornato v15 con dariusk/corpora + Wikidata sitelinks)"
  $js = "// $comment`n(function (root) {`n  'use strict';`n  root.PUFFER_PACKS = root.PUFFER_PACKS || {};`n  root.PUFFER_PACKS['$packId'] = $jsonOut;`n})(typeof window !== 'undefined' ? window : globalThis);`n"
  [System.IO.File]::WriteAllText($path, $js, $script:Utf8NoBom)
  $kb = [Math]::Round((Get-Item $path).Length / 1KB, 1)
  Write-Host "WROTE $path ($($combined.Count) categories, $kb KB)"
}

# Run all 6 pack builders
$ciboNew = Build-CorporaCibo
$genNew  = Build-CorporaGenerico
$natNew  = Build-CorporaNatura
$geoNew  = Build-CorporaGeografia
$musNew  = Build-CorporaMusica
$spoNew  = Build-CorporaSport

Write-Host "`n================ MERGING INTO EXISTING PACK FILES ================"
Merge-PackFile 'CIBO'      @($ciboNew)
Merge-PackFile 'GENERICO'  @($genNew)
Merge-PackFile 'NATURA'    @($natNew)
Merge-PackFile 'GEOGRAFIA' @($geoNew)
Merge-PackFile 'MUSICA'    @($musNew)
Merge-PackFile 'SPORT'     @($spoNew)

Write-Host "`n================ SUMMARY OF 36 NEW CATEGORIES ================"
$allNew = @($ciboNew) + @($genNew) + @($natNew) + @($geoNew) + @($musNew) + @($spoNew)
$failCount = 0
foreach ($cat in $allNew) {
  $tot = $cat.tiers.comune.Count + $cat.tiers.nonComune.Count + $cat.tiers.raro.Count + $cat.tiers.leggendario.Count
  $flag = if ($tot -lt 15) { $failCount++; 'LOW!' } else { 'OK' }
  Write-Host ("{0,-4} [{1,-9}] {2,-28} total={3,3} (C={4,2} NC={5,2} R={6,2} L={7,2})" -f $flag, $cat.group, $cat.id, $tot, $cat.tiers.comune.Count, $cat.tiers.nonComune.Count, $cat.tiers.raro.Count, $cat.tiers.leggendario.Count)
}
Write-Host "Total new categories: $($allNew.Count) | Below 15: $failCount"
if ($failCount -gt 0) { exit 1 }
