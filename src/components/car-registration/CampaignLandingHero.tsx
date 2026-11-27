"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Car, ChevronLeft, ChevronRight, Megaphone } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchCampaigns,
  fetchManufacturers,
  fetchVehicleModels,
} from "@/lib/supabase/campaigns";
import { campaignTypeLabels, toFa } from "@/context/campaignLabels";
import type {
  CampaignFilter,
  CampaignListItem,
  Manufacturer,
  VehicleModel,
} from "@/types/campaigns";

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const arrowClass =
  "flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-40";

function CardSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-elevated space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

function FeaturedCampaignCard({
  campaign,
}: {
  campaign: CampaignListItem;
}) {
  const models = [
    ...new Set(
      campaign.vehicles
        .map((v) => v.vehicle_model?.name ?? v.display_name ?? "")
        .filter(Boolean),
    ),
  ];
  const cover =
    campaign.vehicles.find((v) => v.vehicle_model?.image_url)?.vehicle_model
      ?.image_url ?? campaign.manufacturer?.logo_url ?? null;

  return (
    <Link
      href={`/car-registration/${campaign.slug}`}
      className="card-elevated card-hover flex flex-col overflow-hidden"
    >
      {/* Cover */}
      <div className="relative h-40 shrink-0 overflow-hidden bg-linear-to-br from-primary/25 via-accent/15 to-negotiable/20">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt={campaign.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-primary">
            <Car size={44} className="opacity-60" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-md bg-background/90 px-2 py-1 text-2xs font-700 text-foreground shadow-sm">
          {campaignTypeLabels[campaign.campaign_type]}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-sm font-800 leading-6 text-foreground">
          {campaign.title}
        </h3>
        <p className="line-clamp-2 text-xs leading-6 text-muted-foreground">
          {campaign.description ??
            "جزئیات این طرح در صفحه اختصاصی آن قابل مشاهده است."}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
              {campaign.manufacturer?.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={campaign.manufacturer.logo_url}
                  alt={campaign.manufacturer.name}
                  className="size-full object-contain"
                  loading="lazy"
                />
              ) : (
                <Building2 size={14} />
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-2xs font-700 text-foreground">
                {campaign.manufacturer?.name ?? "خودروساز"}
              </div>
              <div className="truncate text-2xs text-muted-foreground">
                {models[0] ?? campaignTypeLabels[campaign.campaign_type]}
              </div>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-0.5 text-2xs font-700 text-negotiable">
            جزئیات
            <ChevronLeft size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function CampaignLandingHero({
  onApplyFilter,
}: {
  onApplyFilter?: (patch: Partial<CampaignFilter>) => void;
}) {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<CampaignListItem[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [models, setModels] = useState<VehicleModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [manufacturerId, setManufacturerId] = useState("");
  const [vehicleModelId, setVehicleModelId] = useState("");

  const [perView, setPerView] = useState(3);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [c, m, v] = await Promise.all([
          fetchCampaigns({ status: ["ACTIVE"], sort: "newest", pageSize: 12 }),
          fetchManufacturers(),
          fetchVehicleModels(),
        ]);
        if (cancelled) return;
        setCampaigns(c.items);
        setManufacturers(m);
        setModels(v);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const lg = window.matchMedia("(min-width: 1024px)");
    const sm = window.matchMedia("(min-width: 640px)");
    const update = () => setPerView(lg.matches ? 3 : sm.matches ? 2 : 1);
    update();
    lg.addEventListener("change", update);
    sm.addEventListener("change", update);
    return () => {
      lg.removeEventListener("change", update);
      sm.removeEventListener("change", update);
    };
  }, []);

  const filteredModels = useMemo(
    () =>
      manufacturerId
        ? models.filter((m) => m.manufacturer_id === manufacturerId)
        : models,
    [models, manufacturerId],
  );

  const pageCount = Math.max(1, Math.ceil(campaigns.length / perView));

  useEffect(() => {
    setPage((prev) => Math.min(prev, pageCount - 1));
  }, [pageCount]);

  const visible = campaigns.slice(page * perView, page * perView + perView);
  const canPrev = page > 0;
  const canNext = page < pageCount - 1;

  const handleViewAll = () => {
    if (onApplyFilter) {
      onApplyFilter({
        manufacturerId: manufacturerId || undefined,
        vehicleModelId: vehicleModelId || undefined,
      });
      return;
    }
    router.push("/car-registration");
  };

  return (
    <section dir="rtl" className="rounded-3xl bg-negotiable/10 p-4 sm:p-6 lg:p-8">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-800 text-foreground sm:text-3xl">
          طرح‌های ثبت‌نام خودرو
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
          خودروساز و مدل مورد نظر خود را انتخاب کنید تا طرح‌های فعال و پیش‌روی آن
          نمایش داده شود.
        </p>
      </div>

      {/* Latest active plans carousel */}
      <div className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-base font-700 text-foreground">
          <span className="size-2 rounded-full bg-primary" />
          آخرین طرح‌های فعال
        </h2>

        {loading ? (
          <CardSkeletonGrid />
        ) : error || campaigns.length === 0 ? (
          <div className="card-elevated flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Megaphone size={22} />
            </div>
            <p className="text-sm text-muted-foreground">
              {error
                ? "خطا در بارگذاری طرح‌ها. لطفاً دوباره تلاش کنید."
                : "در حال حاضر طرح فعالی برای نمایش وجود ندارد."}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              {pageCount > 1 && (
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={!canPrev}
                  aria-label="قبلی"
                  className={`${arrowClass} shrink-0`}
                >
                  <ChevronRight size={16} />
                </button>
              )}

              <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((c) => (
                  <FeaturedCampaignCard key={c.id} campaign={c} />
                ))}
              </div>

              {pageCount > 1 && (
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={!canNext}
                  aria-label="بعدی"
                  className={`${arrowClass} shrink-0`}
                >
                  <ChevronLeft size={16} />
                </button>
              )}
            </div>

            {pageCount > 1 && (
              <div className="mt-4 flex items-center justify-center gap-1.5">
                {Array.from({ length: pageCount }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPage(i)}
                    aria-label={`صفحه ${toFa(i + 1)}`}
                    aria-current={i === page ? "true" : undefined}
                    className={`h-1.5 rounded-full transition-all ${
                      i === page
                        ? "w-5 bg-primary"
                        : "w-1.5 bg-border hover:bg-muted-foreground"
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick selection + view all */}
      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[26rem]">
          <div>
            <label
              htmlFor="hero-manufacturer"
              className="mb-1.5 block text-2xs font-600 text-muted-foreground"
            >
              خودروساز
            </label>
            <select
              id="hero-manufacturer"
              className={selectClass}
              value={manufacturerId}
              onChange={(e) => {
                setManufacturerId(e.target.value);
                setVehicleModelId("");
              }}
              aria-label="خودروساز"
            >
              <option value="">انتخاب خودروساز</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="hero-model"
              className="mb-1.5 block text-2xs font-600 text-muted-foreground"
            >
              مدل
            </label>
            <select
              id="hero-model"
              className={selectClass}
              value={vehicleModelId}
              onChange={(e) => setVehicleModelId(e.target.value)}
              disabled={!manufacturerId}
              aria-label="مدل"
            >
              <option value="">
                {manufacturerId
                  ? "انتخاب مدل"
                  : "ابتدا خودروساز را انتخاب کنید"}
              </option>
              {filteredModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:shrink-0">
          <button
            type="button"
            onClick={handleViewAll}
            className="btn-primary rounded-lg px-5 py-2.5"
          >
            مشاهده همه طرح‌ها
            <ChevronLeft size={15} />
          </button>
          <p className="mt-2 text-2xs text-muted-foreground">
            مرجع رسمی پرسش‌ها و طرح‌های فروش خودرو
          </p>
        </div>
      </div>
    </section>
  );
}
