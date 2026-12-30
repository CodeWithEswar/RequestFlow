# RequestFlow API Testing Guide

Use **Local Workspace** (`npm run demo:setup && npm run demo:dev`) for reproducible testing without a Google account or Supabase credentials.

## Postman Collection

Import [requestflow.postman_collection.json](requestflow.postman_collection.json) into Postman. It uses environment variables (`baseUrl = http://127.0.0.1:3000`, `requestId`) and Postman's cookie jar automatically stores `rf_demo_session` and `rf_workspace`.

## PowerShell End-to-End Example

```powershell
$base = "http://127.0.0.1:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

# 1. Sign in as Demo Creator
Invoke-RestMethod "$base/api/auth/demo" -Method POST -WebSession $session `
  -Headers @{ Origin = $base } -ContentType "application/json" `
  -Body '{"account":"creator"}'

# 2. Create Draft request
$created = Invoke-RestMethod "$base/api/requests" -Method POST -WebSession $session `
  -Headers @{ Origin = $base } -ContentType "application/json" `
  -Body '{"title":"Laptop upgrade","description":"Need 32GB RAM for builds."}'
$id = $created.data.id

# 3. Submit request
Invoke-RestMethod "$base/api/requests/$id/submit" -Method POST -WebSession $session `
  -Headers @{ Origin = $base }

# 4. Logout & sign in as Demo Reviewer
Invoke-RestMethod "$base/api/auth/logout" -Method POST -WebSession $session `
  -Headers @{ Origin = $base }
Invoke-RestMethod "$base/api/auth/demo" -Method POST -WebSession $session `
  -Headers @{ Origin = $base } -ContentType "application/json" `
  -Body '{"account":"reviewer"}'

# 5. Approve request & inspect history
Invoke-RestMethod "$base/api/requests/$id/approve" -Method POST -WebSession $session `
  -Headers @{ Origin = $base }
Invoke-RestMethod "$base/api/requests/$id/history" -WebSession $session
```

## Automated Tests

```bash
npm test
```

Integration tests run against isolated temporary SQLite databases created under `os.tmpdir()` and never touch `prisma/requestflow.db` or `prisma/requestflow-demo.db`.
