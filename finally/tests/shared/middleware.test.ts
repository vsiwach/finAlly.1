import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";

describe("Security Headers Middleware", () => {
  it("sets HSTS header", async () => {
    const { middleware } = await import("@/middleware");
    const req = new NextRequest(new URL("http://localhost:3000/"));
    const response = await middleware(req);
    expect(response.headers.get("Strict-Transport-Security")).toContain(
      "max-age=63072000"
    );
  });

  it("sets X-Frame-Options header", async () => {
    const { middleware } = await import("@/middleware");
    const req = new NextRequest(new URL("http://localhost:3000/"));
    const response = await middleware(req);
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("sets X-Content-Type-Options header", async () => {
    const { middleware } = await import("@/middleware");
    const req = new NextRequest(new URL("http://localhost:3000/"));
    const response = await middleware(req);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("sets Content-Security-Policy header", async () => {
    const { middleware } = await import("@/middleware");
    const req = new NextRequest(new URL("http://localhost:3000/"));
    const response = await middleware(req);
    const csp = response.headers.get("Content-Security-Policy");
    expect(csp).toContain("default-src 'self'");
  });

  it("sets Referrer-Policy header", async () => {
    const { middleware } = await import("@/middleware");
    const req = new NextRequest(new URL("http://localhost:3000/"));
    const response = await middleware(req);
    expect(response.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    );
  });
});
