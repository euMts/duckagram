export function permitsDevelopmentAccess(environment: { NODE_ENV?: string; AUTH_DISABLED?: string }): boolean {
  return environment.NODE_ENV === "development" && environment.AUTH_DISABLED === "true";
}
