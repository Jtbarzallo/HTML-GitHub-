# Etiquetas JAT: ayudante de Windows. Muestra el programa y manda las etiquetas directo a la Zebra, sin ventana de imprimir.
param([switch]$SinVentana)
$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8765'; $web = 'https://jtbarzallo.github.io/HTML-GitHub-/etiquetas-jat/#pasar'
$archivo = Join-Path $PSScriptRoot 'datos.json'
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
$utf8 = New-Object Text.UTF8Encoding $false

function Abrir {
  if ($SinVentana) { return }
  $u = $(if (Test-Path $archivo) { "$base/" } else { $web })   # la primera vez trae los pedidos que estaban en Edge
  try { Start-Process msedge "--app=$u" } catch { Start-Process $u }
}
function Zebras { @([Drawing.Printing.PrinterSettings]::InstalledPrinters | Where-Object { $_ -match 'ZDesigner|Zebra' }) }
# puertos USB que tienen una impresora conectada en este momento
function PuertosVivos {
  @(Get-ChildItem 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceClasses\{28d78fad-5a12-11d1-ae5b-0000f803a8c2}' -ErrorAction SilentlyContinue | ForEach-Object {
    $k = $_.PSPath + '\#'; $n = (Get-ItemProperty "$k\Device Parameters" -ErrorAction SilentlyContinue).'Port Number'
    if ($n -ne $null -and (Get-ItemProperty "$k\Control" -ErrorAction SilentlyContinue).Linked -eq 1) { 'USB{0:000}' -f $n } })
}
function Cola { @(Get-CimInstance Win32_PrintJob | Where-Object { $_.Name -match '^.*(ZDesigner|Zebra)' }) }
function DeCola($j) { $j.Name -replace ',\s*\d+$' }
function Trabado($j) { ($j.StatusMask -band 0x222) -ne 0 }        # error, sin conexión o bloqueado
# Windows deja copias repetidas de la Zebra ("Copiar 1"): escoge la que de verdad está conectada
function Estado {
  $z = Zebras; $vivos = PuertosVivos; $cola = Cola; $r = @{ app = 'etiquetas-jat'; zebras = $z; dpi = @{}; mejor = ''; trabados = 0 }; $max = -99; $nota = @("$(Get-Date)  puertos USB vivos: $vivos")
  foreach ($w in @(Get-CimInstance Win32_Printer | Where-Object { $z -contains $_.Name })) {
    $s = New-Object Drawing.Printing.PrinterSettings; $s.PrinterName = $w.Name
    $g = $s.CreateMeasurementGraphics(); $r.dpi[$w.Name] = [int]$g.DpiX; $g.Dispose()
    $mal = @($cola | Where-Object { (DeCola $_) -eq $w.Name -and (Trabado $_) }).Count
    $n = 0.0; if ($w.Default) { $n += 0.5 }; if ($w.WorkOffline) { $n -= 4 }; if ($mal) { $n -= 2 }
    if ($vivos -contains $w.PortName) { $n += 8 } elseif ($vivos.Count -and $w.PortName -like 'USB*') { $n -= 8 }
    if ($mal) { $r.trabados += @($cola | Where-Object { (DeCola $_) -eq $w.Name -and $_.Document -eq 'Etiquetas JAT' }).Count }
    if ($n -gt $max) { $max = $n; $r.mejor = $w.Name }
    $nota += "$($w.Name) | $($w.PortName) | $($w.DriverName) | fuera de linea=$($w.WorkOffline) | estado=$($w.PrinterStatus) | papel=$($s.DefaultPageSettings.PaperSize) | puntos=$n"
  }
  foreach ($j in $cola) { $nota += "cola: $($j.Name) | $($j.Document) | $($j.JobStatus) | $($j.StatusMask)" }
  try { [IO.File]::WriteAllLines((Join-Path $PSScriptRoot 'diagnostico.txt'), [string[]]$nota, $utf8) } catch {}
  ConvertTo-Json $r -Compress
}
function BorrarTrabados {
  $c = Cola; $malas = @($c | Where-Object { Trabado $_ } | ForEach-Object { DeCola $_ })
  $c | Where-Object { $_.Document -eq 'Etiquetas JAT' -and $malas -contains (DeCola $_) } | Remove-CimInstance -ErrorAction SilentlyContinue
}
function Imprimir($nombre, $lineas) {
  if ((Zebras) -notcontains $nombre) { throw 'No encuentro la Zebra en esta computadora.' }
  $w = Get-CimInstance Win32_Printer | Where-Object { $_.Name -eq $nombre }
  if ($w.WorkOffline) { throw 'La Zebra está apagada o desconectada. Enciéndala, revise el cable y toque Imprimir otra vez.' }
  $script:hojas = @($lineas | Where-Object { $_ }); $script:i = 0
  if (!$script:hojas.Count) { throw 'No llegó ninguna etiqueta.' }
  $d = New-Object Drawing.Printing.PrintDocument
  $d.PrinterSettings.PrinterName = $nombre; $d.DocumentName = 'Etiquetas JAT'
  $d.PrintController = New-Object Drawing.Printing.StandardPrintController
  $d.add_PrintPage({ param($o, $e)
    $m = New-Object IO.MemoryStream (, [Convert]::FromBase64String($script:hojas[$script:i])); $f = [Drawing.Image]::FromStream($m)
    $g = $e.Graphics; $g.PageUnit = 'Pixel'; $g.InterpolationMode = 'NearestNeighbor'; $g.PixelOffsetMode = 'Half'
    # centrado a lo ancho y pegado arriba, igual que salía bien desde Edge
    $x = [int](($e.PageBounds.Width / 100 * $g.DpiX - $f.Width) / 2 - $e.PageSettings.HardMarginX / 100 * $g.DpiX)
    $y = [int](-$e.PageSettings.HardMarginY / 100 * $g.DpiY)
    $g.DrawImage($f, (New-Object Drawing.Rectangle $x, $y, $f.Width, $f.Height)); $f.Dispose(); $m.Dispose()
    $script:i++; $e.HasMorePages = $script:i -lt $script:hojas.Count })
  $antes = @(Cola | ForEach-Object { $_.JobId })
  $d.Print(); $d.Dispose()
  # mira la cola unos segundos: si la Zebra no recibe, quita este pedido y avisa
  for ($k = 0; $k -lt 6; $k++) {
    Start-Sleep -Milliseconds 700; $c = @(Cola | Where-Object { (DeCola $_) -eq $nombre }); $mio = @($c | Where-Object { $antes -notcontains $_.JobId -and $_.Document -eq 'Etiquetas JAT' })
    if (!$mio.Count) { return }
    if (@($c | Where-Object { Trabado $_ }).Count) {
      $mio | Remove-CimInstance -ErrorAction SilentlyContinue
      throw 'La Zebra no recibió las etiquetas y no se contaron. Revise que esté prendida y con el cable puesto. Si abajo dice que hay pedidos trabados, bórrelos y toque Imprimir otra vez.'
    }
    if (@($c | Where-Object { $_.StatusMask -band 0x440 }).Count) { return 'La Zebra pide atención: revise el rollo y la tapa. Las etiquetas salen solas cuando esté lista.' }
  }
}
function Guardar($t) {
  if ((ConvertFrom-Json $t).historial -isnot [array]) { throw 'Datos no válidos.' }
  [IO.File]::WriteAllText("$archivo.nuevo", $t, $utf8); Move-Item "$archivo.nuevo" $archivo -Force
  # segundo respaldo, en Documentos
  try { [IO.File]::WriteAllText((Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Respaldo Etiquetas JAT.json'), $t, $utf8) } catch {}
}

# quita el acceso directo anterior (30 dic 2026), solo si es el que abría la página web
try { $v = Join-Path $PSScriptRoot '..\..\Etiquetas JAT.url'
  if ((Test-Path $v) -and (Get-Content $v -Raw) -match 'microsoft-edge:.*etiquetas-jat|Etiquetas%20JAT%20Zebra\.lnk') { Remove-Item $v, (Join-Path $PSScriptRoot '..\Etiquetas JAT.ico') } } catch {}

try { $ya = (Invoke-RestMethod "$base/estado" -TimeoutSec 5).app -eq 'etiquetas-jat' } catch { $ya = $false }
if ($ya) { Abrir; exit }
$h = New-Object Net.HttpListener; $h.Prefixes.Add("$base/")
try { $h.Start() } catch { [void][Windows.Forms.MessageBox]::Show("No se pudo abrir Etiquetas JAT. Reinicie la computadora y pruebe otra vez.", 'Etiquetas JAT'); exit 1 }
Abrir
$espera = 0
while ($espera -lt 1200) {                       # se cierra solo después de 10 horas sin uso
  $t = $h.GetContextAsync(); while (!$t.Wait(30000)) { if (++$espera -ge 1200) { break } }
  if (!$t.IsCompleted) { break }
  $espera = 0; $c = $t.Result; $q = $c.Request; $r = $c.Response; $tipo = 'text/plain; charset=utf-8'; $sale = [byte[]]@()
  try {
    $ruta = "$($q.HttpMethod) $($q.Url.AbsolutePath)"
    if ($q.HttpMethod -eq 'POST') {
      if ($q.Headers['Origin'] -ne $base) { throw 'No permitido.' }   # ninguna otra página puede imprimir ni guardar
      $l = New-Object IO.StreamReader $q.InputStream, $utf8; $cuerpo = $l.ReadToEnd(); $l.Dispose()
    }
    switch ($ruta) {
      'GET /' { $tipo = 'text/html; charset=utf-8'; $sale = [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'index.html')) }
      'GET /estado' { $tipo = 'application/json; charset=utf-8'; $sale = $utf8.GetBytes((Estado)) }
      'GET /datos' { if (Test-Path $archivo) { $sale = [IO.File]::ReadAllBytes($archivo) } }
      'POST /datos' { Guardar $cuerpo }
      'POST /borrar' { BorrarTrabados }
      'POST /imprimir' { $p = $cuerpo -split "`n"; $sale = $utf8.GetBytes([string](Imprimir $p[0] $p[1..($p.Count - 1)])) }
      default { $r.StatusCode = 404 }
    }
  } catch { $r.StatusCode = 500; $sale = $utf8.GetBytes($_.Exception.GetBaseException().Message) }
  try { $r.ContentType = $tipo; $r.Headers['Cache-Control'] = 'no-store'; $r.ContentLength64 = $sale.Length; $r.OutputStream.Write($sale, 0, $sale.Length); $r.Close() } catch {}
}
$h.Stop()
