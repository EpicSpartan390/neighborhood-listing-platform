import { apiError, readJsonBody } from "@/lib/http";
import { createSupabasePublicClient } from "@/lib/supabaseServer";
import { validateSponsorTelemetryEvent } from "@/schemas/sponsorTelemetry";

export async function POST(request: Request) {
  const body = await readJsonBody(request);

  if (body.response) return body.response;

  const parsed = validateSponsorTelemetryEvent(body.data);

  if (!parsed.valid) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Check the sponsor click fields.",
      parsed.errors,
    );
  }

  try {
    const { data, error } = await createSupabasePublicClient().rpc(
      "record_sponsor_click",
      {
        p_sponsor_id: parsed.data.sponsorId,
        p_property_id: parsed.data.propertyId,
        p_placement: parsed.data.placement,
        p_impression_event_id: parsed.data.impressionEventId,
      },
    );

    if (error) {
      return apiError(
        500,
        "CLICK_CREATE_FAILED",
        "Unable to record the sponsor click.",
      );
    }

    if (data !== true) {
      return apiError(
        400,
        "CLICK_REJECTED",
        "The sponsor click is not attributable to an eligible impression.",
      );
    }

    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return apiError(
      500,
      "SERVER_ERROR",
      "Unable to record the sponsor click. Check server setup.",
    );
  }
}
