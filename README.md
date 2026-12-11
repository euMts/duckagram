<h2 align="center"><strong>🦆 duckagram</strong></h2>

<p align="center">Make complexity quack.</p>

<h5 align="center">Open-source diagramming for curious minds.</h5>

Duckagram is an early-stage project for creating and editing diagrams visually, with self-hosting as a project goal. The current application provides a Next.js project shell with an empty home page. The diagram editor, persistence, authentication, and AI integrations are planned.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, and npm.

## Run locally

Use Node.js 22.13 or later in the Node.js 22 release line and npm. From the repository root, run:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The application currently requires no environment variables. See [`.env.example`](.env.example) for the configuration baseline.

There is no database service or migration step in this checkout. When a Compose service named `db` is available, the database startup convention is:

```bash
docker compose up db -d
```

## Documentation and contributions

- [Development guide](docs/development.md)
- [Architecture](docs/architecture.md)
- [Self-hosting guide](docs/self-hosting.md)
- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## License

Duckagram is licensed under the [MIT License](LICENSE).
