# Production Deployment Checklist

## 🚀 Pre-Deployment Steps

### 1. Generate Secure API Keys

```bash
# Generate 32-character API key
openssl rand -hex 32

# Generate JWT secrets
openssl rand -hex 32  # For JWT_ACCESS_SECRET
openssl rand -hex 32  # For JWT_REFRESH_SECRET
```

### 2. Update Environment Variables

**Backend `.env`**:
```bash
# Required
NODE_ENV=production
DATABASE_URL=<postgresql-connection-string>
DB_SSL=true

# Security (MUST be 32+ characters)
AI_SERVICE_API_KEY=<generated-secure-key-32-chars>
JWT_ACCESS_SECRET=<generated-jwt-access-secret-32-chars>
JWT_REFRESH_SECRET=<generated-jwt-refresh-secret-32-chars>

# Optional (if cloud storage enabled)
ENABLE_CLOUDINARY=true
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>

# Optional (if email enabled)
ENABLE_EMAIL=true
SMTP_EMAIL=<your-smtp-email>
SMTP_APP_PASSWORD=<your-smtp-password>
```

**AI Service `.env`**:
```bash
# Must match backend AI_SERVICE_API_KEY
BACKEND_URL=https://your-backend-domain.com/api/v1
BACKEND_API_KEY=<same-as-backend-ai-service-key>
```

### 3. Verify Environment Validation

```bash
# Test environment validation (should pass)
NODE_ENV=production node backend/src/server.js

# Expected output:
# 🔍 Starting environment validation...
# ✅ DATABASE_URL: Present
# ✅ JWT_ACCESS_SECRET: Present
# ✅ JWT_ACCESS_SECRET: Length validated (64 chars)
# ✅ JWT_REFRESH_SECRET: Present
# ✅ JWT_REFRESH_SECRET: Length validated (64 chars)
# ✅ AI_SERVICE_API_KEY: Present
# ✅ AI_SERVICE_API_KEY: Length validated (64 chars)
# ✅ NODE_ENV: Present
# ✅ Environment validation complete
```

### 4. Test Health Checks

```bash
# Health check (with DB ping)
curl http://localhost:5001/api/v1/health

# Expected:
# {
#   "success": true,
#   "message": "AI TrafficCam API is running",
#   "timestamp": "2026-02-20T...",
#   "version": "v1",
#   "database": "connected",
#   "uptime": 123.456
# }

# Readiness check
curl http://localhost:5001/api/v1/ready

# Expected:
# {
#   "success": true,
#   "message": "Service ready to accept traffic",
#   "database": "ready"
# }
```

### 5. Test API Key Authentication

```bash
# Test with valid key
curl -X POST http://localhost:5001/api/v1/evidence/upload \
  -H "X-API-Key: <your-production-api-key>" \
  -F "file=@test.jpg" \
  -F "evidenceId=test-123" \
  -F "type=frame"

# Expected: 200 OK with upload response

# Test with invalid key (should fail)
curl -X POST http://localhost:5001/api/v1/evidence/upload \
  -H "X-API-Key: wrong-key" \
  -F "file=@test.jpg"

# Expected: 403 Forbidden
```

### 6. Test Rate Limiting

```bash
# Payment rate limit (10 requests per 15 minutes)
for i in {1..12}; do
  curl -X POST http://localhost:5001/api/v1/payments/initiate \
    -H "Authorization: Bearer <user-token>" \
    -H "Content-Type: application/json" \
    -d '{"violationId": "test-123"}'
  echo "Request $i"
done

# Expected: Requests 1-10 succeed, 11-12 return 429 Too Many Requests
```

### 7. Test Graceful Shutdown

```bash
# Start backend
node backend/src/server.js &
PID=$!

# Wait for startup
sleep 3

# Send SIGTERM
kill -TERM $PID

# Expected logs:
# 🛑 SIGTERM received - Starting graceful shutdown...
# ✅ HTTP server closed
# ✅ Database connections closed
# ✅ Graceful shutdown complete
```

### 8. Test Circuit Breaker (AI Service)

```bash
# Stop backend to trigger circuit breaker
lsof -ti:5001 | xargs kill -9

# Start AI service and process video
python ai-service/main.py

# Process video (will fail backend uploads)
# Expected after 5 failures:
# [Circuit Breaker] backend-evidence-upload: Opening circuit (backend unreachable)

# Restart backend
node backend/src/server.js &

# Wait 60 seconds (circuit timeout)
sleep 60

# Process another video
# Expected:
# [Circuit Breaker] backend-evidence-upload: Entering HALF_OPEN state
# Upload succeeds 2x
# [Circuit Breaker] backend-evidence-upload: Closing circuit (backend recovered)
```

---

## 📋 Deployment Verification

### Backend Service

- [ ] Environment validation passes
- [ ] Health check returns 200 with `"database": "connected"`
- [ ] Readiness check returns 200
- [ ] API key authentication works (valid key = 200, invalid = 403)
- [ ] Payment rate limiter blocks after 10 requests
- [ ] Evidence upload rate limiter allows 1000/hour
- [ ] CORS blocks unauthorized origins
- [ ] Request IDs appear in response headers
- [ ] Graceful shutdown works (SIGTERM)
- [ ] Database sync skipped in production mode

### AI Service

- [ ] Circuit breaker initialized
- [ ] Evidence upload includes X-API-Key header
- [ ] Upload timeout set to 30 seconds
- [ ] Correlation IDs sent with uploads
- [ ] Upload failures logged as errors
- [ ] Circuit opens after 5 failures
- [ ] Circuit recovers after backend returns

---

## 🔍 Monitoring Setup

### Backend Logs to Monitor

```bash
# Error-level logs (set up alerts)
grep "ERROR" backend/logs/*.log

# Rate limit hits
grep "Rate limit exceeded" backend/logs/*.log

# Invalid API key attempts
grep "Invalid API key attempt" backend/logs/*.log

# CORS blocked origins
grep "CORS blocked origin" backend/logs/*.log

# Graceful shutdowns
grep "Graceful shutdown" backend/logs/*.log
```

### AI Service Logs to Monitor

```bash
# Circuit breaker state changes
grep "Circuit Breaker.*state" ai-service/logs/*.log

# Upload failures
grep "❌.*Upload" ai-service/logs/*.log

# Timeout errors
grep "Request timeout" ai-service/logs/*.log
```

### Metrics to Track

- **Request IDs**: Unique requests per hour
- **Rate Limit Hits**: Payment/evidence upload limits hit
- **Circuit Breaker State**: Time in OPEN state
- **Upload Success Rate**: % of successful evidence uploads
- **API Key Failures**: Invalid authentication attempts
- **Health Check Failures**: Database connectivity issues

---

## 🚨 Production Incidents

### Scenario 1: Backend Unreachable

**Symptoms**:
- Circuit breaker enters OPEN state
- Evidence uploads fail
- Logs: "Circuit breaker OPEN - backend may be unreachable"

**Resolution**:
1. Check backend health: `curl https://backend/api/v1/health`
2. Check backend logs for database connection issues
3. Restart backend if necessary
4. Circuit breaker will auto-recover after 60s + 2 successful requests

---

### Scenario 2: Rate Limit Exceeded

**Symptoms**:
- 429 Too Many Requests responses
- Logs: "Rate limit exceeded for IP: x.x.x.x"

**Resolution**:
1. Check if legitimate traffic: Review user activity
2. If attack: Block IP at firewall/load balancer level
3. If legitimate: Temporarily increase rate limit in config
4. Wait for rate limit window to expire (15 min for payments)

---

### Scenario 3: Invalid API Key

**Symptoms**:
- 403 Forbidden on evidence uploads
- Logs: "Invalid API key attempt from x.x.x.x"

**Resolution**:
1. Verify AI_SERVICE_API_KEY matches in both services
2. Check API key length (must be 32+ chars)
3. Restart services after updating .env
4. Test with: `curl -H "X-API-Key: <key>" /api/v1/health`

---

### Scenario 4: Database Connection Failure

**Symptoms**:
- Health check returns 503
- Response: `{"database": "disconnected"}`
- Logs: "Health check failed: Connection refused"

**Resolution**:
1. Check database status: `pg_isready -h <host>`
2. Verify DATABASE_URL in .env
3. Check database connection pool: Review pool metrics
4. Check firewall rules if database is remote
5. Restart backend after fixing connection

---

## 📦 Docker Deployment

### Docker Compose Configuration

Add to `docker-compose.yml`:

```yaml
services:
  backend:
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    
    environment:
      NODE_ENV: production
      AI_SERVICE_API_KEY: ${AI_SERVICE_API_KEY}
      JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
    
    # Graceful shutdown with SIGTERM
    stop_signal: SIGTERM
    stop_grace_period: 30s
  
  ai-service:
    environment:
      BACKEND_API_KEY: ${AI_SERVICE_API_KEY}
      BACKEND_URL: http://backend:5001/api/v1
    
    depends_on:
      backend:
        condition: service_healthy
```

---

## ☸️ Kubernetes Deployment

### Deployment YAML

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ai-trafficcam-backend
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: backend
        image: ai-trafficcam-backend:latest
        env:
        - name: NODE_ENV
          value: "production"
        - name: AI_SERVICE_API_KEY
          valueFrom:
            secretKeyRef:
              name: api-keys
              key: ai-service-key
        
        # Health check (liveness)
        livenessProbe:
          httpGet:
            path: /api/v1/health
            port: 5001
          initialDelaySeconds: 30
          periodSeconds: 10
          timeoutSeconds: 5
          failureThreshold: 3
        
        # Readiness check (readiness)
        readinessProbe:
          httpGet:
            path: /api/v1/ready
            port: 5001
          initialDelaySeconds: 10
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 3
        
        # Graceful shutdown
        lifecycle:
          preStop:
            exec:
              command: ["/bin/sh", "-c", "sleep 10"]
```

---

## ✅ Final Checklist

Before going live:

- [ ] All secure API keys generated (32+ chars)
- [ ] Environment variables updated in production
- [ ] Environment validation passes
- [ ] Health check returns database: connected
- [ ] Readiness check passes
- [ ] API key authentication tested
- [ ] Rate limiters tested
- [ ] CORS configured for production frontend
- [ ] Graceful shutdown tested
- [ ] Circuit breaker tested
- [ ] Monitoring/alerts set up
- [ ] Rollback plan documented
- [ ] Incident response procedures reviewed
- [ ] Docker/K8s health checks configured

---

## 📞 Support Contacts

**For production issues**:
- Check logs: `backend/logs/*.log`, `ai-service/logs/*.log`
- Review PRODUCTION_HARDENING_SUMMARY.md
- Check circuit breaker status: `GET /api/v1/health`
- Verify environment variables are set correctly

**Emergency Rollback**:
```bash
# Disable new features by commenting out middleware
# See "Rollback Plan" in PRODUCTION_HARDENING_SUMMARY.md
```

---

**Production Hardening**: ✅ Complete  
**Deployment Ready**: After completing checklist above  
**Risk Level**: Low (all changes backward-compatible)
