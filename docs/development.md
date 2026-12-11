# Local development

Use Node.js 22.13 or later in the Node.js 22 release line and npm. Start MongoDB with Docker Compose or set a MongoDB URI from an existing installation.

```bash
npm ci
cp .env.example .env.local
docker compose up -d db
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `MONGODB_URI` and `AUTH_DISABLED` are server-only. Keep local settings in the ignored `.env.local`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile |
| `npm run dev` | Run the development server with hot reload |
| `npm run typecheck` | Generate App Router types and check TypeScript |
| `npm run lint` | Check the project with ESLint |
| `npm test` | Run domain, geometry, and access policy unit tests |
| `npm run build` | Build the app without connecting to MongoDB |
| `npm start` | Serve the production build, with editor access denied until real authentication is added |

See the [architecture notes](architecture.md) for the domain and editor conventions.

Keep automated tests under `tests/` at the repository root.
