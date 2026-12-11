# PrivaDocsPDF - servidor local (somente localhost)
# Compativel com Windows PowerShell 5.1 (nativo do Windows 10/11). Nao requer instalacao.
# Serve a pasta "app" em http://localhost:<porta>/ e abre o navegador padrao.

param(
    [int]$Porta = 0,
    [switch]$SemNavegador
)

$ErrorActionPreference = 'Stop'
$raiz = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'app'))
if (-not (Test-Path (Join-Path $raiz 'index.html'))) {
    Write-Host "ERRO: pasta 'app' nao encontrada ao lado deste script. Extraia o ZIP inteiro antes de executar." -ForegroundColor Red
    Read-Host 'Pressione ENTER para sair'
    exit 1
}

$tipos = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm'  = 'text/html; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.mjs'  = 'text/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.wasm' = 'application/wasm'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.ico'  = 'image/x-icon'
    '.gz'   = 'application/octet-stream'
    '.txt'  = 'text/plain; charset=utf-8'
    '.md'   = 'text/plain; charset=utf-8'
}

# Escolhe uma porta livre (localhost nao exige privilegio de administrador)
$listener = $null
$portas = if ($Porta -gt 0) { @($Porta) } else { 8765..8799 }
foreach ($p in $portas) {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$p/")
    try { $l.Start(); $listener = $l; $Porta = $p; break } catch { $l.Close() }
}
if (-not $listener) {
    Write-Host 'ERRO: nao foi possivel abrir uma porta local (8765-8799).' -ForegroundColor Red
    Read-Host 'Pressione ENTER para sair'
    exit 1
}

$url = "http://localhost:$Porta/"
$Host.UI.RawUI.WindowTitle = "PrivaDocsPDF - $url"
Write-Host ''
Write-Host '  PrivaDocsPDF' -ForegroundColor Cyan
Write-Host "  Rodando em: $url"
Write-Host '  Seus arquivos NAO saem deste computador: todo o processamento ocorre no navegador.'
Write-Host '  Para encerrar: clique em "Encerrar" na pagina, ou feche esta janela.'
Write-Host ''

if (-not $SemNavegador) { Start-Process $url }

function Enviar($ctx, [int]$status, [byte[]]$corpo, [string]$tipo) {
    $r = $ctx.Response
    $r.StatusCode = $status
    $r.ContentType = $tipo
    $r.Headers['Cache-Control'] = 'no-cache'
    $r.Headers['X-Content-Type-Options'] = 'nosniff'
    $r.Headers['Referrer-Policy'] = 'no-referrer'
    # Mesma politica de seguranca da versao web: nada pode ser enviado para fora.
    $r.Headers['Content-Security-Policy'] = "default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    $r.ContentLength64 = $corpo.Length
    try { $r.OutputStream.Write($corpo, 0, $corpo.Length) } catch {}
    try { $r.OutputStream.Close() } catch {}
}

$utf8 = [System.Text.Encoding]::UTF8
$rodando = $true
try {
    while ($rodando -and $listener.IsListening) {
        # Espera assincrona em fatias curtas para que Ctrl+C funcione
        $async = $listener.BeginGetContext($null, $null)
        while (-not $async.AsyncWaitHandle.WaitOne(300)) { }
        try { $ctx = $listener.EndGetContext($async) } catch { continue }

        try {
            $req = $ctx.Request
            $caminho = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)

            if ($caminho -eq '/__encerrar' -and $req.HttpMethod -eq 'POST') {
                Enviar $ctx 200 ($utf8.GetBytes('ok')) 'text/plain'
                $rodando = $false
                continue
            }
            if ($req.HttpMethod -ne 'GET' -and $req.HttpMethod -ne 'HEAD') {
                Enviar $ctx 405 ($utf8.GetBytes('Metodo nao permitido')) 'text/plain'
                continue
            }
            if ($caminho -eq '/') { $caminho = '/index.html' }

            $relativo = $caminho.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $arquivo = [System.IO.Path]::GetFullPath((Join-Path $raiz $relativo))

            # Bloqueia acesso fora da pasta app
            if (-not $arquivo.StartsWith($raiz + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -or
                -not (Test-Path -LiteralPath $arquivo -PathType Leaf)) {
                Enviar $ctx 404 ($utf8.GetBytes('Nao encontrado')) 'text/plain'
                continue
            }

            $ext = [System.IO.Path]::GetExtension($arquivo).ToLowerInvariant()
            $tipo = if ($tipos.ContainsKey($ext)) { $tipos[$ext] } else { 'application/octet-stream' }
            $bytes = [System.IO.File]::ReadAllBytes($arquivo)
            Enviar $ctx 200 $bytes $tipo
        } catch {
            try { Enviar $ctx 500 ($utf8.GetBytes('Erro interno')) 'text/plain' } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
    Write-Host 'Servidor encerrado.'
}
