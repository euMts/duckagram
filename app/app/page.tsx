import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { authorizeDiagrams } from "@/modules/diagram/server/service";
import { PersistedEditor } from "./persisted-editor";

export default function AppPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading diagram…</p>}>
      <AuthorizedEditor />
    </Suspense>
  );
}

async function AuthorizedEditor() {
  await connection();
  const diagrams = await authorizeDiagrams();
  if (!diagrams) notFound();

  const diagram = await diagrams.loadInitial().catch(() => null);
  if (!diagram) {
    return (
      <main className="p-6">
        <h1 className="font-semibold">Diagram unavailable</h1>
        <p>Check the MongoDB connection and reload this page.</p>
      </main>
    );
  }
  return <PersistedEditor initialDiagram={diagram} />;
}
