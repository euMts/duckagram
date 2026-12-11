import "server-only";
import { permitsDevelopmentAccess } from "./access-policy";

export async function resolveIdentity(): Promise<{ id: string } | null> {
  return permitsDevelopmentAccess({
    NODE_ENV: process.env.NODE_ENV,
    AUTH_DISABLED: process.env.AUTH_DISABLED,
  }) ? { id: "local-development" } : null;
}
