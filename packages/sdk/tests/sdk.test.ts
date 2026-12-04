import { beforeEach, describe, expect, it } from "bun:test";
import {
  client,
  listApplications,
  publicActivate,
  publicCheckUpdates,
  publicDeactivate,
  publicRefresh,
} from "../src";

describe("@mulverse/sdk", () => {
  beforeEach(() => {
    client.setConfig({
      baseUrl: "https://api.mulverse.com",
      headers: undefined,
    });
  });

  it("exports client and generated SDK operations", () => {
    expect(client).toBeDefined();
    expect(typeof client.setConfig).toBe("function");
    expect(typeof listApplications).toBe("function");
    expect(typeof publicActivate).toBe("function");
    expect(typeof publicRefresh).toBe("function");
    expect(typeof publicDeactivate).toBe("function");
    expect(typeof publicCheckUpdates).toBe("function");
  });

  it("sends authenticated requests using configured baseUrl and headers", async () => {
    let capturedUrl = "";
    let capturedMethod = "";
    let capturedAuth = "";

    const mockFetch = async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const req = input instanceof Request ? input : new Request(input, init);
      capturedUrl = req.url;
      capturedMethod = req.method;
      capturedAuth = req.headers.get("authorization") ?? "";

      return new Response(
        JSON.stringify([{ id: "app_1", stable_key: "ORBIS" }]),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    };

    client.setConfig({
      baseUrl: "https://api.mulverse.com",
      headers: {
        Authorization: "Bearer jwt_token_12345",
      },
      fetch: mockFetch as typeof fetch,
    });

    const result = await listApplications();

    expect(capturedUrl).toBe(
      "https://api.mulverse.com/api/v1/admin/applications",
    );
    expect(capturedMethod).toBe("GET");
    expect(capturedAuth).toBe("Bearer jwt_token_12345");
    expect(result.error).toBeUndefined();
    expect(result.data).toEqual([
      { id: "app_1", stable_key: "ORBIS" } as never,
    ]);
  });

  it("returns error payload on non-2xx responses and throws when throwOnError is true", async () => {
    const mockFetch = async (): Promise<Response> => {
      return new Response(
        JSON.stringify({
          error: { code: "CONFLICT", message: "Activation limit reached" },
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" },
        },
      );
    };

    client.setConfig({
      baseUrl: "https://api.mulverse.com",
      fetch: mockFetch as typeof fetch,
    });

    const payload = {
      body: {
        application_key: "ORBIS-1111-2222-3333-4444",
        customer_id: "cust_1",
        installation_id: "inst_1",
        platform: "linux",
      },
    };

    const res = await publicActivate(payload);
    expect(res.data).toBeUndefined();
    expect(res.response.status).toBe(409);
    expect(res.error).toEqual({
      error: { code: "CONFLICT", message: "Activation limit reached" },
    });

    await expect(
      publicActivate({
        ...payload,
        throwOnError: true,
      }),
    ).rejects.toBeDefined();
  });

  it("executes request and response interceptors", async () => {
    let interceptedReq = false;
    let interceptedRes = false;

    const mockFetch = async (): Promise<Response> => {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    client.setConfig({
      baseUrl: "https://api.mulverse.com",
      fetch: mockFetch as typeof fetch,
    });

    const reqId = client.interceptors.request.use((req) => {
      interceptedReq = true;
      return req;
    });

    const resId = client.interceptors.response.use((res) => {
      interceptedRes = true;
      return res;
    });

    try {
      await listApplications();
      expect(interceptedReq).toBe(true);
      expect(interceptedRes).toBe(true);
    } finally {
      client.interceptors.request.eject(reqId);
      client.interceptors.response.eject(resId);
    }
  });
});
