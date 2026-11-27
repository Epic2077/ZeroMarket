import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { slugify } from "@/lib/utils";
import type { ApplicantCategory, CampaignDetail } from "@/types/campaigns";

const DETAIL_SELECT = `
  *,
  manufacturer:manufacturers(*),
  vehicles:campaign_vehicles(*, vehicle_model:vehicle_models(*)),
  conditions:campaign_conditions(*),
  applicant_categories:campaign_applicant_categories(applicant_category:applicant_categories(*)),
  faqs:campaign_faqs(*),
  guides:campaign_registration_guides(*),
  amendments:campaign_amendments(*)
`;

function createServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: async () => (await cookies()).getAll(),
      setAll: () => {},
    },
  });
}

type DetailRow = Omit<CampaignDetail, "applicant_categories" | "vehicles"> & {
  applicant_categories?: Array<{
    applicant_category: ApplicantCategory | null;
  }> | null;
  vehicles?: CampaignDetail["vehicles"] | null;
};

/** Server-side fetch used by the SEO detail page + generateMetadata. */
export async function fetchCampaignDetailBySlug(
  slug: string,
): Promise<CampaignDetail | null> {
  const supabase = createServerSupabase();
  if (!supabase) return null;

  // Params arrive decoded, but stay tolerant of an extra encoding layer.
  let targetSlug = slug;
  try {
    targetSlug = decodeURIComponent(slug);
  } catch {
    // keep the raw value when decoding fails
  }

  const hydrate = (data: unknown): CampaignDetail | null => {
    if (!data) return null;
    const row = data as unknown as DetailRow;
    return {
      ...row,
      vehicles: (row.vehicles ?? []).sort(
        (a, b) => a.sort_order - b.sort_order,
      ),
      conditions: row.conditions ?? [],
      faqs: (row.faqs ?? []).sort((a, b) => a.display_order - b.display_order),
      guides: (row.guides ?? []).sort((a, b) => a.step_order - b.step_order),
      amendments: (row.amendments ?? []).sort(
        (a, b) => +new Date(b.published_at) - +new Date(a.published_at),
      ),
      applicant_categories: (row.applicant_categories ?? [])
        .map((c) => c.applicant_category)
        .filter((c): c is ApplicantCategory => Boolean(c)),
    };
  };

  const { data, error } = await supabase
    .from("registration_campaigns")
    .select(DETAIL_SELECT)
    .eq("slug", targetSlug)
    .maybeSingle();

  if (error) return null;
  const exact = hydrate(data);
  if (exact) return exact;

  // Fallback for legacy rows whose slug was stored with spaces/commas/dots:
  // match against a URL-safe normalization of the slug instead of failing.
  const target = slugify(targetSlug);
  if (!target) return null;

  const { data: candidates } = await supabase
    .from("registration_campaigns")
    .select("id, slug")
    .limit(500);

  const match = (candidates ?? []).find(
    (row) => slugify(String((row as { slug: string }).slug)) === target,
  );
  if (!match) return null;

  const { data: resolved, error: resolvedError } = await supabase
    .from("registration_campaigns")
    .select(DETAIL_SELECT)
    .eq("slug", String((match as { slug: string }).slug))
    .maybeSingle();

  if (resolvedError || !resolved) return null;
  return hydrate(resolved);
}
