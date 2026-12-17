import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ publicClient: vi.fn() }));

vi.mock("@/lib/supabaseServer", () => ({
  createSupabasePublicClient: mocks.publicClient,
}));

import { POST } from "../src/app/api/sponsor-clicks/route";

const validClick = {
  sponsorId: "20000000-0000-4000-8000-000000000101",
  propertyId: "10000000-0000-4000-8000-000000000101",
  placement: "PROPERTY_DETAIL",
  impressionEventId: "30000000-0000-4000-8000-000000000101",
};

function request(payload: unknown) {
  return new Request("https://example.com/api/sponsor-clicks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

beforeEach(() => vi.resetAllMocks());

describe("POST /api/sponsor-clicks", () => {
  it("records a click through the constrained database function", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    mocks.publicClient.mockReturnValue({ rpc });

    const response = await POST(request(validClick));

    expect(response.status).toBe(204);
    expect(rpc).toHaveBeenCalledWith("record_sponsor_click", {
      p_sponsor_id: validClick.sponsorId,
      p_property_id: validClick.propertyId,
      p_placement: validClick.placement,
      p_impression_event_id: validClick.impressionEventId,
    });
  });

  it("rejects unknown identity and tracking fields before querying", async () => {
    const response = await POST(request({
      ...validClick,
      ipAddress: "203.0.113.10",
      userAgent: "example",
    }));

    expect(response.status).toBe(400);
    expect(mocks.publicClient).not.toHaveBeenCalled();
  });

  it("rejects a click that has no matching eligible impression", async () => {
    mocks.publicClient.mockReturnValue({
      rpc: vi.fn().mockResolvedValue({ data: false, error: null }),
    });

    const response = await POST(request(validClick));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "CLICK_REJECTED",
        message: "The sponsor click is not attributable to an eligible impression.",
      },
    });
  });

  it("does not expose database errors", async () => {
    mocks.publicClient.mockReturnValue({
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: "XX000", message: "private database detail" },
      }),
    });

    const response = await POST(request(validClick));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.code).toBe("CLICK_CREATE_FAILED");
    expect(JSON.stringify(body)).not.toContain("private database detail");
  });
});
