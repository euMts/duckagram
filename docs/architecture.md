# Architecture

## Current implementation

The Next.js App Router owns routing. `app/layout.tsx` defines the root document and metadata and imports `app/globals.css`, which loads Tailwind CSS. `app/page.tsx` serves `/` and currently renders an empty page. `next.config.ts` configures the Turbopack CSS loader and Next.js features. There are no application API routes or Client Components.

The editor is pending. There is no diagram schema, coordinate system, node positioning or sizing model, connection or line representation, persistence, or editing strategy in the current implementation.

## Design direction for the editor

- Give diagrams a serializable model independent of the rendering layer. Define how nodes store position and dimensions, how connections reference endpoints, and how free lines differ from connections if both are supported.
- Define the origin, units, and axes when the coordinate system is introduced. Keep stored diagram coordinates independent of viewport pan and zoom.
- Keep transient state such as selection and drag previews separate from persisted diagram data. Use shared, validated editing operations for both UI interactions and any future programmatic access.
- Give future agents a way to read and modify diagrams through the same model and editing rules used by the editor. Keep provider integrations server-side, with support for different providers, including local models. Keep provider tokens out of browser bundles and prompts out of logs by default. Define how diagram data may be shared before sending it to an external provider.
