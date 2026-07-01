# Scalability & Production Readiness Notes

## Current Architecture

The current single-server architecture works well up to ~10,000 concurrent users. This document outlines the path to scale beyond that.

---

## Horizontal Scaling Strategy

### 1. Stateless API Design ✅ (Already implemented)
JWT authentication is stateless — no session stored on the server. This means any number of API instances can handle any request, enabling horizontal scaling behind a load balancer.

```
[Clients] → [Load Balancer (Nginx / AWS ALB)]
               ├── API Instance 1
               ├── API Instance 2
               └── API Instance N
                        ↓
               [PostgreSQL (Primary + Replicas)]
```

### 2. Caching with Redis (Next step)

Currently, every request hits the database. Redis can reduce DB load significantly:

```javascript
// Example: Cache user task list for 60 seconds
const cacheKey = `tasks:user:${userId}:page:${page}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const tasks = await prisma.task.findMany(...);
await redis.setex(cacheKey, 60, JSON.stringify(tasks));
return tasks;
```

**Recommended for:** Task list queries, user profile lookups, admin dashboards.

Cache invalidation triggers: task create/update/delete → `DEL tasks:user:${userId}:*`

### 3. Database Scaling

- **Read replicas**: Route `SELECT` queries to replica, `INSERT/UPDATE/DELETE` to primary
- **Connection pooling**: Use **PgBouncer** to manage 100s of connections to PostgreSQL efficiently
- **Indexing** (already added in schema): `users.email`, `tasks.userId`, `tasks.status`
- **Partitioning**: For millions of tasks, partition the `tasks` table by `userId` or date range

### 4. Message Queues (Async Operations)

For operations that don't need to be synchronous (email notifications, audit logs, heavy reports):

```
API → [BullMQ / RabbitMQ] → Worker Processes
```

This decouples the API from slow operations, keeping response times fast.

### 5. Microservices Path

When the monolith needs to be split:

```
┌──────────────────────────────────────────────┐
│              API Gateway (Kong/nginx)         │
└───┬──────────────┬──────────────┬────────────┘
    │              │              │
┌───▼───┐    ┌────▼────┐   ┌─────▼─────┐
│ Auth  │    │  Tasks  │   │   Users   │
│Service│    │ Service │   │  Service  │
└───────┘    └─────────┘   └───────────┘
```

Each service has its own database, deployable independently, scales independently.

**Breaking point for splitting:** When a single module (e.g., Tasks) needs 10x more compute than others, or when separate teams own different domains.

---

## Infrastructure Recommendations (Production)

| Layer | Tool | Why |
|---|---|---|
| Container orchestration | Kubernetes (EKS/GKE) | Auto-scaling, self-healing |
| Load balancer | AWS ALB / nginx | SSL termination, health checks |
| Caching | Redis (ElastiCache) | Sub-ms latency for hot data |
| Database | RDS PostgreSQL (Multi-AZ) | Automated failover, read replicas |
| CDN | CloudFront / Cloudflare | Static asset caching, DDoS protection |
| Monitoring | Prometheus + Grafana | Metrics, alerting |
| Logging | ELK Stack / Datadog | Centralized log aggregation |
| CI/CD | GitHub Actions → ECR → EKS | Automated test + deploy pipeline |

---

## Current Bottlenecks & Mitigations

| Bottleneck | Mitigation |
|---|---|
| DB connections under load | PgBouncer connection pooling |
| Slow task list queries | Redis cache + DB indexes (already done) |
| JWT secret rotation | Redis token allowlist / short expiry |
| Single point of failure (server) | Horizontal scaling + health checks |
| Large file uploads | Offload to S3, never store in DB |

---

## Performance Benchmarks (Estimated)

| Setup | RPS (requests/sec) |
|---|---|
| Current: 1 instance, no cache | ~500 |
| + Redis cache | ~2,000 |
| + 3 API instances + LB | ~6,000 |
| + Read replicas + cache | ~15,000+ |
