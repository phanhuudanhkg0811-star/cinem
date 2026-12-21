[CmdletBinding()]
param(
    [string]$DockerContext = $(if ($env:DOCKER_CONTEXT) { $env:DOCKER_CONTEXT } else { "desktop-linux" }),
    [string]$PostgresUser = "cinem_user",
    [string]$Database = "cinem_db"
)

$ErrorActionPreference = "Stop"

$dockerPrefix = @()
if (-not [string]::IsNullOrWhiteSpace($DockerContext)) {
    $dockerPrefix += @("--context", $DockerContext)
}

$sql = @"
SELECT
    EXISTS (
        SELECT 1
        FROM pg_extension
        WHERE extname = 'vector'
    ),
    to_regclass('public.knowledge_embeddings') IS NOT NULL,
    COALESCE((
        SELECT format_type(a.atttypid, a.atttypmod) = 'vector(384)'
        FROM pg_attribute a
        JOIN pg_class c ON c.oid = a.attrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'knowledge_embeddings'
          AND a.attname = 'embedding'
          AND NOT a.attisdropped
        LIMIT 1
    ), FALSE),
    (
        SELECT COUNT(*) = 11
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'knowledge_embeddings'
          AND column_name IN (
              'id', 'source_type', 'source', 'chunk_index', 'chunk_start',
              'chunk_end', 'chunk_content', 'content_hash', 'embedding',
              'embedding_model', 'created_at'
          )
    ),
    EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'knowledge_embeddings'
          AND indexname = 'idx_knowledge_embeddings_hnsw'
          AND indexdef LIKE '%USING hnsw%vector_cosine_ops%'
    );
"@

$dockerArgs = $dockerPrefix + @(
    "compose", "exec", "-T", "postgres", "psql", "-X",
    "-v", "ON_ERROR_STOP=1", "-U", $PostgresUser, "-d", $Database,
    "-At", "-F", "|", "-c", $sql
)

$output = & docker @dockerArgs 2>&1
$exitCode = $LASTEXITCODE

if ($exitCode -ne 0) {
    Write-Error ("Không thể kiểm tra PostgreSQL. Docker/compose/psql trả về mã {0}:`n{1}" -f $exitCode, ($output -join [Environment]::NewLine))
    exit $exitCode
}

$resultLines = @(
    $output |
        ForEach-Object { $_.ToString().Trim() } |
        Where-Object { $_ -match '^[tf](\|[tf]){4}$' }
)

if ($resultLines.Count -eq 0) {
    Write-Error ("Không đọc được kết quả xác minh migration:`n{0}" -f ($output -join [Environment]::NewLine))
    exit 1
}

$values = ([string]$resultLines[-1]).Split('|')
$checks = [ordered]@{
    "vector extension" = $values[0]
    "knowledge_embeddings table" = $values[1]
    "embedding vector(384)" = $values[2]
    "required columns" = $values[3]
    "HNSW cosine index" = $values[4]
}

$failed = @($checks.GetEnumerator() | Where-Object { $_.Value -ne "t" })

if ($failed.Count -gt 0) {
    Write-Host "FAIL: migration pgvector 384 chưa được áp dụng đầy đủ." -ForegroundColor Red
    foreach ($check in $checks.GetEnumerator()) {
        $status = if ($check.Value -eq "t") { "PASS" } else { "FAIL" }
        $color = if ($check.Value -eq "t") { "Green" } else { "Red" }
        Write-Host ("  {0}: {1}" -f $check.Key, $status) -ForegroundColor $color
    }
    exit 1
}

Write-Host "PASS: migration pgvector 384 đã được áp dụng vào PostgreSQL." -ForegroundColor Green
foreach ($check in $checks.GetEnumerator()) {
    Write-Host ("  {0}: PASS" -f $check.Key) -ForegroundColor Green
}

exit 0
