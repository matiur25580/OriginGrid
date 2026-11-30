import { beforeAll, describe, expect, it, vi } from "vitest";

let tokenUtils: typeof import("./tokens.js") | undefined;

beforeAll(async () => {
  // Load the module only after providing isolated, non-production test configuration.
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/origingrid-test");
  vi.stubEnv("JWT_ACCESS_SECRET", "origingrid-test-secret-with-at-least-thirty-two-characters");
  tokenUtils = await import("./tokens.js");
});

describe("refresh token utilities", () => {
  it("generates opaque refresh tokens with matching SHA-256 hashes", () => {
    const { createRefreshToken, hashToken } = tokenUtils!;
    const first = createRefreshToken();
    const second = createRefreshToken();

    expect(first.token).toHaveLength(64);
    expect(first.tokenHash).toBe(hashToken(first.token));
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.token).not.toBe(first.tokenHash);
    expect(first.familyId).not.toBe(second.familyId);
    expect(second.token).not.toBe(first.token);
  });

  it("hashes the same token deterministically", () => {
    const { hashToken } = tokenUtils!;
    expect(hashToken("opaque-refresh-token")).toBe(hashToken("opaque-refresh-token"));
    expect(hashToken("opaque-refresh-token")).not.toBe(hashToken("different-token"));
  });
});

describe("access token utilities", () => {
  it("signs and verifies an access token with the expected identity", () => {
    const { signAccessToken, verifyAccessToken } = tokenUtils!;
    const payload = { sub: "user-123", email: "user@example.test" };

    expect(verifyAccessToken(signAccessToken(payload))).toEqual(payload);
  });

  it("rejects tampered access tokens", () => {
    const { signAccessToken, verifyAccessToken } = tokenUtils!;
    const token = signAccessToken({ sub: "user-123", email: "user@example.test" });
    const tampered = token.slice(0, -1) + (token.endsWith("a") ? "b" : "a");

    expect(() => verifyAccessToken(tampered)).toThrow();
  });
});
