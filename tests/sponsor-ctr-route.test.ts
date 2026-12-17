import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ serverClient: vi.fn() }));

vi.mock("@/lib/supabaseServer", () => ({
  createSupabaseServerClient: mocks.serverClient,
}));

import { GET } from "../src/app/api/analytics/sponsor-ctr/route";

const sponsorId = "20000000-0000-4000-8000-000000000101";
const start = "2026-12-01T00:00:00.000Z";
const end = "2026-12-16T00:00:00.000Z";

function request(candidateStart = start, candidateEnd = end) {
  return new Request(
    `https://example.com/api/analytics/sponsor-ctr?start=${encodeURIComponent(candidateStart)}&end=${encodeURIComponent(candidateEnd)}`,
  );
}

function mockClient(options: {
  user?: { id: string } | null;
  role?: string | null;
  rows?: unknown[];
  rpcError?: unknown;
} = {}) {
  const user = options.user === undefined ? { id: "admin-id" } : options.user;
  const profileQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({
      data: options.role === undefined ? { role: "admin" } :
        options.role === null ? null : { role: options.role },
      error: null,
    }),
  };
  const rpc = vi.fn().mockResolvedValue({
    data: options.rows ?? [],
    error: options.rpcError ?? null,
  });
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: null,
      }),
    },
    from: vi.fn().mockReturnValue(profileQuery),
    rpc,
  };
  mocks.serverClient.mockResolvedValue(client);
  return { client, profileQuery, rpc };
}

beforeEach(() => vi.resetAllMocks());

describe("GET /api/analytics/sponsor-ctr", () => {
  it.each([
    ["not-a-date", end],
    [end, start],
    ["2026-01-01T00:00:00.000Z", "2026-03-01T00:00:00.000Z"],
  ])("rejects an invalid reporting window", async (candidateStart, candidateEnd) => {
    const response = await GET(request(candidateStart, candidateEnd));
    expect(response.status).toBe(400);
    expect(mocks.serverClient).not.toHaveBeenCalled();
  });

  it("requires an authenticated user", async () => {
    mockClient({ user: null });
    const response = await GET(request());
    expect(response.status).toBe(401);
  });

  it("requires the administrator role", async () => {
    mockClient({ role: "property_owner" });
    const response = await GET(request());
    expect(response.status).toBe(403);
  });

  it("returns validated aggregate rows to an administrator", async () => {
    const { rpc } = mockClient({
      rows: [{
        sponsor_id: sponsorId,
        neighborhood: "90032",
        placement: "PROPERTY_DETAIL",
        qualified_impressions: "2",
        attributed_clicks: "1",
        ctr: "0.5000",
      }],
    });

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [{
        sponsorId,
        neighborhood: "90032",
        placement: "PROPERTY_DETAIL",
        qualifiedImpressions: 2,
        attributedClicks: 1,
        ctr: 0.5,
      }],
    });
    expect(rpc).toHaveBeenCalledWith("get_sponsor_ctr", {
      p_start: start,
      p_end: end,
    });
  });

  it("fails closed on malformed aggregate data", async () => {
    mockClient({
      rows: [{
        sponsor_id: sponsorId,
        neighborhood: "raw address",
        placement: "PROPERTY_DETAIL",
        qualified_impressions: 1,
        attributed_clicks: 2,
        ctr: 2,
      }],
    });

    const response = await GET(request());
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("ANALYTICS_DATA_INVALID");
  });
});
