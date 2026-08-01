# API rate limits

Limits are applied per app, per environment, and reset on a rolling window.

## Default limits

| Plan | Requests / minute | Concurrent AI calls | Documents indexed |
|------|-------------------|---------------------|-------------------|
| Free | 60 | 2 | 100 |
| Pro | 600 | 20 | 10,000 |
| Enterprise | Negotiated | Negotiated | Negotiated |

## Behaviour when exceeded

The API responds with HTTP 429 and a `Retry-After` header in seconds.
Rejected requests are not billed.

## Recommended handling

1. Retry with exponential backoff starting at 1 second.
2. Cap retries at 5 attempts, then surface the error to the caller.
3. Batch document indexing instead of sending one request per record.

Rate-limit counters are shared between HTTP and WebSocket transports, so
switching transport does not raise the ceiling.
