# Self-hosting

The current application shell can run on your own machine. It has no authentication, persistence, Dockerfile, or Compose configuration. Keep the preview on a trusted interface, as public production hosting is pending.

## Run a local preview

Install the prerequisites from the [development guide](development.md). From the repository root:

```bash
npm ci
npm run build
npm start -- --hostname 127.0.0.1
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). To run multiple previews on one machine, use a different port for each process with `--port`.

## Database and independent installations

The current shell has no database setup or migrations. The startup command when a Compose service named `db` is introduced will be:

```bash
docker compose up db -d
```

The self-hosting goal is to use the same source for each installation, with a separate database, credentials, configuration, and persistent storage for every instance. Keep any development database port bound to `127.0.0.1` if the host needs access. Supply credentials at runtime and keep database data, backups, and volumes out of Git and container build contexts.
