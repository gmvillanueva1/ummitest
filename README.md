Vessel Module — Local Development

Quick start (dev):

1. Start mock API server (local Node):

```bash
npm run mock-api
```

2. Start the frontend dev server:

```bash
npm run dev -- --host
```

Open http://localhost:5173/

Docker (build & serve):

1. Build assets locally:

```bash
npm ci
npm run build
```

2. Build and run containers:

```bash
docker-compose up --build
```

Frontend will be served at http://localhost:8080 and mock API at http://localhost:4000/api

Notes
- The mock API is at `server/mock-api.js` and provides SSE at `/api/stream`.
- To map the frontend to your reference document, upload it and I will implement behaviors and data mappings.
