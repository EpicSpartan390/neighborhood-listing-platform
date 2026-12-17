import { apiError } from "@/lib/http";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { validateAnalyticsWindow } from "@/schemas/analyticsWindow";

interface SponsorCtrRow {
  sponsor_id: string;
  neighborhood: string;
  placement: "PROPERTY_DETAIL" | "PROPERTY_LIST";
  qualified_impressions: number | string;
  attributed_clicks: number | string;
  ctr: number | string | null;
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toSafeInteger(value: unknown) {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" &&
    Number.isSafeInteger(number) && number >= 0
    ? number
    : null;
}

function toCtr(value: unknown) {
  if (value === null) return null;
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" &&
    Number.isFinite(number) && number >= 0 && number <= 1
    ? number
    : null;
}

function mapRow(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<SponsorCtrRow>;
  const impressions = toSafeInteger(row.qualified_impressions);
  const clicks = toSafeInteger(row.attributed_clicks);
  const ctr = toCtr(row.ctr);

  if (
    typeof row.sponsor_id !== "string" ||
    !uuidPattern.test(row.sponsor_id) ||
    typeof row.neighborhood !== "string" ||
    !/^\d{5}$/.test(row.neighborhood) ||
    !["PROPERTY_DETAIL", "PROPERTY_LIST"].includes(row.placement ?? "") ||
    impressions === null ||
    clicks === null ||
    clicks > impressions ||
    (impressions > 0 && ctr === null)
  ) {
    return null;
  }

  return {
    sponsorId: row.sponsor_id,
    neighborhood: row.neighborhood,
    placement: row.placement,
    qualifiedImpressions: impressions,
    attributedClicks: clicks,
    ctr,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = validateAnalyticsWindow({
    start: url.searchParams.get("start") ?? "",
    end: url.searchParams.get("end") ?? "",
  });

  if (!parsed.valid) {
    return apiError(400, "INVALID_WINDOW", "Use a valid UTC reporting window.");
  }

  const start = new Date(parsed.data.start);
  const end = new Date(parsed.data.end);
  if (end <= start || end.getTime() - start.getTime() > 31 * 86_400_000) {
    return apiError(400, "INVALID_WINDOW", "Use a window of 31 days or less.");
  }

  try {
    const supabase = await createSupabaseServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return apiError(401, "UNAUTHENTICATED", "Sign in to view analytics.");
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return apiError(500, "PROFILE_QUERY_FAILED", "Unable to verify access.");
    }

    if (profile?.role !== "admin") {
      return apiError(403, "FORBIDDEN", "Administrator access is required.");
    }

    const { data, error } = await supabase.rpc("get_sponsor_ctr", {
      p_start: parsed.data.start,
      p_end: parsed.data.end,
    });

    if (error || !Array.isArray(data)) {
      return apiError(500, "ANALYTICS_QUERY_FAILED", "Unable to load analytics.");
    }

    const mapped = data.map(mapRow);
    if (mapped.some((row) => row === null)) {
      return apiError(500, "ANALYTICS_DATA_INVALID", "Analytics data is unavailable.");
    }

    return Response.json(
      { data: mapped },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return apiError(500, "SERVER_ERROR", "Unable to load analytics.");
  }
}
