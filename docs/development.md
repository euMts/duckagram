# Local development

Use Node.js 22.13 or later in the Node.js 22 release line and npm. This meets the requirements of both Next.js and the ESLint version in the lockfile.

From the repository root:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home page is currently blank. The current app needs no environment variables, database, or sign-in. [`.env.example`](../.env.example) records the configuration baseline.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile |
| `npm run dev` | Start the Next.js development server with hot reload |
| `npm run lint` | Check the project with ESLint |
| `npm run build` | Build the application and check TypeScript |
| `npm start` | Serve the most recent production build locally |

Use TypeScript for application code and follow the existing App Router and Tailwind conventions. Check the [architecture notes](architecture.md) before changing app structure. Run lint and build before submitting an application change.

When adding configuration, list each variable and its purpose in `.env.example`. Document whether it is public or server-only and validate required values on the server during initialization. Put local values in an ignored file such as `.env.local`.
