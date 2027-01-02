import "server-only";

export function mockEnabled() {
  return process.env.NODE_ENV === "development" && process.env.MOCK_MODE === "true";
}
