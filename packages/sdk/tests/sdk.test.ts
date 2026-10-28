import { describe, expect, it } from "bun:test";
import {
  ConflictError,
  ForbiddenError,
  MulverseClient,
  NotFoundError,
  OfflineLicenseVerifier,
  UnauthorizedError,
  ValidationError,
} from "../src";

describe("MulverseClient SDK (Enterprise Edition)", () => {
  it("should initialize client with default services", () => {
    const client = MulverseClient.create({ baseUrl: "http://localhost:3100" });

    expect(client).toBeDefined();
    expect(client.public).toBeDefined();
    expect(client.applications).toBeDefined();
    expect(client.customers).toBeDefined();
    expect(client.users).toBeDefined();
    expect(client.employees).toBeDefined();
    expect(client.rbac).toBeDefined();
    expect(client.catalog).toBeDefined();
    expect(client.entitlements).toBeDefined();
    expect(client.keys).toBeDefined();
    expect(client.licenses).toBeDefined();
    expect(client.releases).toBeDefined();
    expect(client.audit).toBeDefined();
  });

  it("should inject authentication headers correctly", async () => {
    let capturedHeaders: Record<string, string> = {};

    const mockFetch = async (req: Request): Promise<Response> => {
      req.headers.forEach((value, key) => {
        capturedHeaders[key.toLowerCase()] = value;
      });

      return new Response(JSON.stringify([{ id: "prod_1", stable_key: "ORBIS" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const client = new MulverseClient({
      baseUrl: "https://api.mulverse.io",
      bearerToken: "jwt_token_12345",
      apiKey: "mv_live_secret_key",
      fetch: mockFetch,
    });

    const applications = await client.applications.list();

    expect(applications.length).toBe(1);
    expect(capturedHeaders["authorization"]).toBe("Bearer jwt_token_12345");
    expect(capturedHeaders["x-api-key"]).toBe("mv_live_secret_key");
    expect(capturedHeaders["x-request-id"]).toBeDefined();
    expect(capturedHeaders["x-mulverse-client"]).toContain("mulverse-sdk-js");
  });

  it("should support dynamic token resolver functions", async () => {
    let tokenCount = 0;
    const dynamicToken = async () => {
      tokenCount++;
      return `dynamic_token_${tokenCount}`;
    };

    let capturedAuth = "";
    const mockFetch = async (req: Request): Promise<Response> => {
      capturedAuth = req.headers.get("authorization") || "";
      return new Response(JSON.stringify({}), { status: 200 });
    };

    const client = new MulverseClient({
      baseUrl: "https://api.mulverse.io",
      bearerToken: dynamicToken,
      fetch: mockFetch,
    });

    await client.applications.list();
    expect(capturedAuth).toBe("Bearer dynamic_token_1");

    await client.applications.list();
    expect(capturedAuth).toBe("Bearer dynamic_token_2");
  });

  it("should map HTTP status codes to typed enterprise errors", async () => {
    const createErrorClient = (status: number, message: string, code: string) => {
      const mockFetch = async (): Promise<Response> => {
        return new Response(JSON.stringify({ error: { code, message } }), {
          status,
          headers: { "Content-Type": "application/json" },
        });
      };

      return new MulverseClient({
        baseUrl: "https://api.mulverse.io",
        retries: 0,
        fetch: mockFetch,
      });
    };

    // 400
    const valClient = createErrorClient(400, "Invalid input", "VALIDATION_ERROR");
    expect(valClient.applications.list()).rejects.toBeInstanceOf(ValidationError);

    // 401
    const authClient = createErrorClient(401, "Token expired", "UNAUTHORIZED");
    expect(authClient.applications.list()).rejects.toBeInstanceOf(UnauthorizedError);

    // 403
    const forbClient = createErrorClient(403, "Forbidden resource", "FORBIDDEN");
    expect(forbClient.applications.list()).rejects.toBeInstanceOf(ForbiddenError);

    // 404
    const notFoundClient = createErrorClient(404, "Application not found", "NOT_FOUND");
    expect(notFoundClient.applications.list()).rejects.toBeInstanceOf(NotFoundError);

    // 409
    const conflictClient = createErrorClient(409, "Key already exists", "CONFLICT");
    expect(conflictClient.applications.list()).rejects.toBeInstanceOf(ConflictError);
  });

  it("should execute request and response interceptors", async () => {
    let interceptedReq = false;
    let interceptedRes = false;

    const mockFetch = async (): Promise<Response> => {
      return new Response(JSON.stringify([]), { status: 200 });
    };

    const client = new MulverseClient({
      baseUrl: "https://api.mulverse.io",
      fetch: mockFetch,
      onRequest: (req) => {
        interceptedReq = true;
        return req;
      },
      onResponse: (res) => {
        interceptedRes = true;
        return res;
      },
    });

    await client.applications.list();

    expect(interceptedReq).toBe(true);
    expect(interceptedRes).toBe(true);
  });

  it("should validate signed entitlement documents and reject expired licenses", async () => {
    const expiredDoc = {
      v: 1,
      kid: "key_1",
      alg: "Ed25519",
      payload: {
        license_id: "lic_1",
        application_key: "ORBIS-1234",
        application_id: "prod_1",
        customer_id: "org_1",
        entitlements: [{ key: "students", granted: true }],
        limits: [{ key: "students.max", max_value: 500 }],
        activation_id: "act_1",
        installation_id: "inst_1",
        issued_at: "2020-01-01T00:00:00Z",
        valid_from: "2020-01-01T00:00:00Z",
        valid_until: "2021-01-01T00:00:00Z", // Past date
        offline_allowed: true,
      },
      sig: "dummy_sig",
    };

    const res = await OfflineLicenseVerifier.verify(expiredDoc, "dummy_pubkey");
    expect(res.valid).toBe(false);
    expect(res.reason).toBe("License has expired");
  });
});
