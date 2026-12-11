import assert from "node:assert/strict";
import { test } from "node:test";
import { permitsDevelopmentAccess } from "@/modules/auth/server/access-policy";

test("only the exact server-side development bypass permits access", () => {
  for (const NODE_ENV of ["development", "production", "test", undefined]) {
    for (const AUTH_DISABLED of ["true", "false", "TRUE", "1", "", undefined]) {
      assert.equal(
        permitsDevelopmentAccess({ NODE_ENV, AUTH_DISABLED }),
        NODE_ENV === "development" && AUTH_DISABLED === "true",
        `${NODE_ENV} / ${AUTH_DISABLED}`,
      );
    }
  }
});
