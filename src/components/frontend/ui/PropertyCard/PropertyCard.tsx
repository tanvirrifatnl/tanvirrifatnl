"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Image from "next/image";

import { getLoginPathWithRedirect } from "@/utils/authRedirect";

import {
  AreaIcon,
  BathIcon,
  BedIcon,
  BuildingIcon,
  CalendarIcon,
  CameraIcon,
  CarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CoinIcon,
  HeartIcon,
  HomeIcon,
  LinkIcon,
  LotIcon,
  MapPinIcon,
  StarIcon,
  TrendingUpIcon,
} from "./PropertyCardIcons";
import styles from "./PropertyCard.module.css";

export type PropertyCardImage = {
  url: string;
  alt?: string | null;
  /** Optional tiny base64 preview. If you have one, it is used as the blurred backdrop. */
  blurDataURL?: string;
};

export type PropertyCardData = {
  id: number;
  title: string;
  address: string;
  price: number;
  priceOnRequest?: boolean;
  listingType: "for_sale" | "for_rent" | "tokenized";
  isFeatured: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  squareFeet: number | null;
  imageUrl: string | null | undefined;
  imageAlt: string | null | undefined;
  slug: string;

  status?: "Active" | "Pending" | "Sold" | "active" | "pending" | "sold";
  parkingSpaces?: number | null;
  tokenPrice?: number | null;
  projectedIrr?: number | null;
  projectedApr?: number | null;
  isSaved?: boolean;
  /** Present only for a live REALTOR.ca DDF listing. */
  ddfListingKey?: string;
  priceSuffix?: string | null;
  listingOffice?: string | null;
  listingDate?: string | null;

  /** Street line only, e.g. "155 Merchants' Wharf". Shown under `address`. */
  locality?: string | null;
  /** e.g. "Condo", "Single family", "Townhouse". */
  propertyType?: string | null;
  yearBuilt?: number | null;
  /** Pre-formatted, e.g. "0.25 ac" or "4,200 sq ft". */
  lotSize?: string | null;
  /** Condo / strata / HOA fee. */
  associationFee?: number | null;
  /** DDF AssociationFeeFrequency, e.g. "Monthly". Defaults to monthly. */
  associationFeeFrequency?: string | null;
  annualTax?: number | null;
  /** Pre-formatted next open house, e.g. "Sat 2–4 PM". */
  openHouse?: string | null;

  /**
   * Gallery photos, already in display order
   * (DDF Media: MediaCategory "Property Photo", sorted by Order).
   * `imageUrl` is always shown first; duplicates are removed.
   */
  images?: PropertyCardImage[];
};

type PropertyCardProps = {
  property: PropertyCardData;
  variant?: "default" | "compact";
  onFavoriteChangeAction?: (
    propertyId: number,
    isSaved: boolean,
  ) => void | Promise<void>;
  href?: string;
  /** Cap on gallery photos mounted per card. Keeps big DDF listings cheap. */
  maxImages?: number;
};

const priceFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-CA");

function formatPercent(value: number) {
  const normalized = Math.abs(value) <= 1 ? value * 100 : value;
  return `${normalized.toFixed(1)}%`;
}

function formatFeeSuffix(frequency?: string | null) {
  const f = frequency?.toLowerCase() ?? "";
  if (!f || f.startsWith("month")) return "/mo";
  if (f.startsWith("year") || f.startsWith("annual")) return "/yr";
  if (f.startsWith("week")) return "/wk";
  if (f.startsWith("quarter")) return "/qtr";
  return `/${f}`;
}

/** Stable 0–359 hue so each listing gets its own soft placeholder tint. */
function hueFromSeed(seed: string | number) {
  const s = String(seed);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

/* ------------------------------------------------------------------ */
/* Lazy image with blur-up reveal                                      */
/* ------------------------------------------------------------------ */

function CardImage({
  src,
  alt,
  sizes,
  blurDataURL,
}: {
  src: string;
  alt: string;
  sizes: string;
  blurDataURL?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Cached images can finish before hydration, so onLoad never fires.
  useEffect(() => {
    const el = imgRef.current;
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  if (failed) {
    return (
      <div className={styles.frame} data-state="idle">
        <div className={styles.fallback} aria-hidden="true">
          <HomeIcon size={32} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.frame} data-state={loaded ? "loaded" : "loading"}>
      {blurDataURL && (
        <span
          className={styles.blurBg}
          style={{ backgroundImage: `url(${blurDataURL})` }}
          aria-hidden="true"
        />
      )}
      <Image
        ref={imgRef}
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading="lazy"
        unoptimized
        draggable={false}
        className={`${styles.img} ${loaded ? styles.imgLoaded : ""}`}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

export default function PropertyCard({
  property,
  variant = "default",
  onFavoriteChangeAction,
  href,
  maxImages = 8,
}: PropertyCardProps) {
  const { status } = useSession();
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(Boolean(property.isSaved));
  const [saveLoading, setSaveLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasUserToggledSave = useRef(false);

  // Gallery state
  const [index, setIndex] = useState(0);
  const [seenMax, setSeenMax] = useState(0);
  const [warm, setWarm] = useState(false);
  const mediaRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const gallery = useMemo<PropertyCardImage[]>(() => {
    const seen = new Set<string>();
    const list: PropertyCardImage[] = [];
    const push = (img: PropertyCardImage | undefined) => {
      if (!img?.url || seen.has(img.url)) return;
      seen.add(img.url);
      list.push(img);
    };
    if (property.imageUrl) {
      push({ url: property.imageUrl, alt: property.imageAlt });
    }
    property.images?.forEach(push);
    return list.slice(0, Math.max(1, maxImages));
  }, [property.imageUrl, property.imageAlt, property.images, maxImages]);

  const hasMultiple = gallery.length > 1;
  const lastIndex = gallery.length - 1;

  const listingHref =
    href ??
    (property.ddfListingKey
      ? `/properties/${encodeURIComponent(property.ddfListingKey)}`
      : `/listing/${property.slug}`);
  const listingStatus = property.status?.toLowerCase();
  const isComingSoon = listingStatus === "pending";
  const isSold = listingStatus === "sold";
  const shouldShowPrice = !isComingSoon && !isSold;

  const tint = {
    "--ph-hue": hueFromSeed(property.ddfListingKey ?? property.id),
  } as CSSProperties;

  useEffect(() => {
    if (
      variant === "compact" ||
      status !== "authenticated" ||
      hasUserToggledSave.current
    )
      return;

    let isActive = true;

    const endpoint = property.ddfListingKey
      ? "/api/ddf/saved-properties"
      : "/api/saved-listings";
    fetch(endpoint)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isActive || !data) return;
        const saved = property.ddfListingKey ? data.listingKeys : data.savedIds;
        setIsSaved(
          Array.isArray(saved) &&
            saved.includes(property.ddfListingKey ?? property.id),
        );
      })
      .catch(() => {});

    return () => {
      isActive = false;
    };
  }, [property.ddfListingKey, property.id, status, variant]);

  /* ---- shared pieces ---- */

  const rentSuffix =
    property.listingType === "for_rent"
      ? property.ddfListingKey
        ? property.priceSuffix
        : "per month"
      : null;

  const priceNode = isSold ? null : shouldShowPrice &&
    !property.priceOnRequest ? (
    <div className={styles.priceBlock}>
      <p className={variant === "compact" ? styles.compactPrice : styles.price}>
        {priceFormatter.format(property.price)}
      </p>
      {rentSuffix && <span className={styles.priceSuffix}>{rentSuffix}</span>}
    </div>
  ) : (
    <p className={styles.pricePlaceholder}>
      {shouldShowPrice ? "Price on request" : "Price coming soon"}
    </p>
  );

  const bedCount = property.bedrooms;
  const bathCount = property.bathrooms;

  const specs = [
    bedCount != null
      ? bedCount === 0
        ? {
            key: "bd",
            icon: <BedIcon />,
            value: "Studio",
            label: "Layout",
            unit: null,
          }
        : {
            key: "bd",
            icon: <BedIcon />,
            value: String(bedCount),
            label: bedCount === 1 ? "Bed" : "Beds",
            unit: bedCount === 1 ? "bed" : "beds",
          }
      : null,
    bathCount != null
      ? {
          key: "ba",
          icon: <BathIcon />,
          value: String(bathCount),
          label: bathCount === 1 ? "Bath" : "Baths",
          unit: bathCount === 1 ? "bath" : "baths",
        }
      : null,
    property.squareFeet != null && property.squareFeet > 0
      ? {
          key: "sqft",
          icon: <AreaIcon />,
          value: numberFormatter.format(property.squareFeet),
          label: "Sq ft",
          unit: "sq ft",
        }
      : null,
    property.parkingSpaces != null
      ? {
          key: "park",
          icon: <CarIcon />,
          value: String(property.parkingSpaces),
          label: "Parking",
          unit: "parking",
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    icon: ReactNode;
    value: string;
    label: string;
    unit: string | null;
  }>;

  const specsNode =
    specs.length === 0 ? null : variant === "compact" ? (
      <ul className={styles.specsInline} aria-label="Property details">
        {specs.map((spec) => (
          <li key={spec.key} className={styles.spec}>
            {spec.icon}
            <strong>{spec.value}</strong>
            {spec.unit && <span>{spec.unit}</span>}
          </li>
        ))}
      </ul>
    ) : (
      <ul className={styles.specs} aria-label="Property details">
        {specs.map((spec) => (
          <li key={spec.key} className={styles.specCell}>
            <span className={styles.specValue}>
              {spec.icon}
              <strong>{spec.value}</strong>
            </span>
            <span className={styles.specLabel}>{spec.label}</span>
          </li>
        ))}
      </ul>
    );

  const facts = [
    property.propertyType
      ? { key: "type", icon: <HomeIcon />, text: property.propertyType }
      : null,
    property.yearBuilt
      ? {
          key: "year",
          icon: <CalendarIcon />,
          text: `Built ${property.yearBuilt}`,
        }
      : null,
    property.lotSize
      ? { key: "lot", icon: <LotIcon />, text: `Lot ${property.lotSize}` }
      : null,
  ].filter(Boolean) as Array<{ key: string; icon: ReactNode; text: string }>;

  const pricePerSqft =
    property.listingType === "for_sale" &&
    shouldShowPrice &&
    !property.priceOnRequest &&
    property.price > 0 &&
    property.squareFeet != null &&
    property.squareFeet > 0
      ? Math.round(property.price / property.squareFeet)
      : null;

  const costs = [
    property.associationFee
      ? {
          key: "fee",
          label: "Maintenance fee",
          value: `${priceFormatter.format(property.associationFee)}${formatFeeSuffix(property.associationFeeFrequency)}`,
        }
      : null,
    property.annualTax
      ? {
          key: "tax",
          label: "Property tax",
          value: `${priceFormatter.format(property.annualTax)}/yr`,
        }
      : null,
    pricePerSqft
      ? {
          key: "psf",
          label: "Price / sq ft",
          value: priceFormatter.format(pricePerSqft),
        }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; value: string }>;

  /* ---- compact variant ---- */

  if (variant === "compact") {
    return (
      <Link
        href={listingHref}
        className={styles.compact}
        aria-label={`View ${property.title}`}
        style={tint}
      >
        <div className={styles.compactMedia}>
          {gallery[0] ? (
            <CardImage
              src={gallery[0].url}
              alt={gallery[0].alt || property.title}
              sizes="120px"
              blurDataURL={gallery[0].blurDataURL}
            />
          ) : (
            <div className={styles.frame} data-state="idle">
              <div className={styles.fallback} aria-hidden="true">
                <HomeIcon size={22} />
              </div>
            </div>
          )}
        </div>

        <div className={styles.compactBody}>
          <div className={styles.compactHeadingRow}>
            <h3 className={styles.compactTitle}>{property.title}</h3>
            {priceNode}
          </div>
          <p className={styles.compactAddress}>
            <MapPinIcon />
            <span>{property.address}</span>
          </p>
          {specsNode}
        </div>
      </Link>
    );
  }

  /* ---- default variant ---- */

  const badges = [
    !property.ddfListingKey && listingStatus === "sold"
      ? { label: "Sold", type: "sold" }
      : null,
    !property.ddfListingKey && isComingSoon
      ? { label: "Coming soon", type: "coming-soon" }
      : null,
    !property.ddfListingKey &&
    !isComingSoon &&
    !isSold &&
    property.listingType === "for_sale"
      ? { label: "For sale", type: "for-sale" }
      : null,
    !property.ddfListingKey &&
    !isComingSoon &&
    !isSold &&
    property.listingType === "for_rent"
      ? { label: "For rent", type: "for-rent" }
      : null,
    !property.ddfListingKey && property.isFeatured
      ? { label: "Featured", type: "featured" }
      : null,
  ].filter(Boolean) as Array<{ label: string; type: string }>;

  const investmentStats = [
    property.tokenPrice != null
      ? {
          label: "Token price",
          value: priceFormatter.format(property.tokenPrice),
          icon: <CoinIcon />,
        }
      : null,
    property.projectedIrr != null
      ? {
          label: "Proj. IRR",
          value: formatPercent(property.projectedIrr),
          icon: <TrendingUpIcon />,
        }
      : null,
    property.projectedApr != null
      ? {
          label: "Proj. APR",
          value: formatPercent(property.projectedApr),
          icon: <TrendingUpIcon />,
        }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    icon: ReactNode;
  }>;

  async function handleCopyLink(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    try {
      const url = new URL(listingHref, window.location.origin).toString();
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Fall through — no clipboard access
    }
  }

  async function handleFavoriteClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (status === "loading" || saveLoading) return;
    if (status === "unauthenticated") {
      router.push(
        getLoginPathWithRedirect(
          `${window.location.pathname}${window.location.search}`,
        ),
      );
      return;
    }

    const next = !isSaved;
    hasUserToggledSave.current = true;
    setIsSaved(next);
    setSaveLoading(true);

    try {
      if (onFavoriteChangeAction) {
        await onFavoriteChangeAction(property.id, next);
      } else {
        const res = await fetch(
          property.ddfListingKey
            ? "/api/ddf/saved-properties"
            : "/api/saved-listings",
          {
            method: next ? "POST" : "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              property.ddfListingKey
                ? { listingKey: property.ddfListingKey }
                : { propertyId: property.id },
            ),
          },
        );

        if (!res.ok) {
          throw new Error("Failed to update saved listing.");
        }
      }
    } catch {
      setIsSaved(!next);
    } finally {
      setSaveLoading(false);
    }
  }

  /* ---- gallery handlers ---- */

  function goTo(next: number) {
    const clamped = Math.min(Math.max(next, 0), lastIndex);
    setIndex(clamped);
    setSeenMax((m) => Math.max(m, clamped));
  }

  function handleStep(event: MouseEvent<HTMLButtonElement>, dir: 1 | -1) {
    event.preventDefault();
    event.stopPropagation();
    goTo(index + dir);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!hasMultiple) return;
    if (event.key === "ArrowRight" && index < lastIndex) {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      goTo(index - 1);
    }
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    if (!hasMultiple) return;
    setWarm(true);
    const rect = mediaRef.current?.getBoundingClientRect();
    const touch = event.touches[0];
    if (
      !rect ||
      !touch ||
      touch.clientY < rect.top ||
      touch.clientY > rect.bottom
    ) {
      touchStart.current = null;
      return;
    }
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goTo(index + (dx < 0 ? 1 : -1));
  }

  const warmUp = () => setWarm(true);

  return (
    <article
      className={styles.card}
      style={tint}
      onPointerEnter={warmUp}
      onFocus={warmUp}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Link
        href={listingHref}
        className={styles.cardLink}
        aria-label={`View ${property.title}`}
      />

      {/* ---- Media ---- */}
      <div
        ref={mediaRef}
        className={styles.media}
        data-sold={isSold ? "true" : undefined}
      >
        {gallery.length > 0 ? (
          <div
            className={styles.track}
            style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
          >
            {gallery.map((img, i) => {
              // Slide 0 always mounts (native lazy loading handles viewport).
              // The rest mount one step ahead of the furthest slide reached,
              // and only after the card has been hovered, focused or touched.
              const shouldRender = i === 0 || (warm && i <= seenMax + 1);
              return (
                <div
                  key={img.url}
                  className={styles.slide}
                  aria-hidden={i !== index}
                >
                  {shouldRender ? (
                    <CardImage
                      src={img.url}
                      alt={img.alt || `${property.title}, photo ${i + 1}`}
                      sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                      blurDataURL={img.blurDataURL}
                    />
                  ) : (
                    <div className={styles.frame} data-state="idle" />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.frame} data-state="idle">
            <div className={styles.fallback} aria-hidden="true">
              <HomeIcon size={40} />
            </div>
          </div>
        )}

        {badges.length > 0 && (
          <div className={styles.badges} aria-label="Property highlights">
            {badges.map((badge) => (
              <span
                key={badge.type}
                className={styles.badge}
                data-type={badge.type}
              >
                {badge.type === "featured" && <StarIcon size={12} />}
                {badge.label}
              </span>
            ))}
          </div>
        )}

        {property.openHouse && (
          <span className={styles.openHouse}>
            <CalendarIcon />
            <span>Open {property.openHouse}</span>
          </span>
        )}

        {/* Save + copy link */}
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.actionButton} ${styles.linkButton}`}
            aria-label={copied ? "Link copied" : "Copy listing link"}
            data-copied={copied ? "true" : undefined}
            onClick={handleCopyLink}
          >
            {copied ? <CheckIcon /> : <LinkIcon />}
          </button>

          <button
            type="button"
            className={`${styles.actionButton} ${isSaved ? styles.savedAction : ""}`}
            aria-label={isSaved ? "Remove from saved listings" : "Save listing"}
            aria-pressed={isSaved}
            disabled={saveLoading}
            onClick={handleFavoriteClick}
          >
            <HeartIcon filled={isSaved} />
          </button>
        </div>

        {/* Gallery controls */}
        {hasMultiple && (
          <>
            {index > 0 && (
              <button
                type="button"
                className={`${styles.arrow} ${styles.arrowPrev}`}
                aria-label="Previous photo"
                onClick={(e) => handleStep(e, -1)}
              >
                <ChevronLeftIcon />
              </button>
            )}
            {index < lastIndex && (
              <button
                type="button"
                className={`${styles.arrow} ${styles.arrowNext}`}
                aria-label="Next photo"
                onClick={(e) => handleStep(e, 1)}
              >
                <ChevronRightIcon />
              </button>
            )}
            <span className={styles.counter} aria-live="polite">
              <CameraIcon />
              <span>
                {index + 1} / {gallery.length}
              </span>
            </span>
          </>
        )}
      </div>

      {/* ---- Body ---- */}
      <div className={styles.body}>
        {(priceNode || property.listingDate) && (
          <div className={styles.topRow}>
            {priceNode}
            {property.listingDate && (
              <time className={styles.date}>
                <ClockIcon />
                {property.listingDate}
              </time>
            )}
          </div>
        )}

        <div className={styles.identity}>
          {!property.ddfListingKey && (
            <h3 className={styles.title}>{property.title}</h3>
          )}
          <p
            className={`${styles.address} ${property.ddfListingKey ? styles.addressPrimary : ""}`}
          >
            <MapPinIcon />
            <span>{property.address}</span>
          </p>
          {property.locality && (
            <p className={styles.locality}>{property.locality}</p>
          )}
        </div>

        {facts.length > 0 && (
          <ul className={styles.facts} aria-label="Key facts">
            {facts.map((fact) => (
              <li key={fact.key} className={styles.fact}>
                {fact.icon}
                <span>{fact.text}</span>
              </li>
            ))}
          </ul>
        )}

        {specsNode}

        {/* {costs.length > 0 && (
          <dl className={styles.costs}>
            {costs.map((cost) => (
              <div key={cost.key} className={styles.cost}>
                <dt>{cost.label}</dt>
                <dd>{cost.value}</dd>
              </div>
            ))}
          </dl>
        )} */}

        {investmentStats.length > 0 && (
          <div className={styles.invest}>
            {investmentStats.map((stat) => (
              <div key={stat.label} className={styles.investItem}>
                <span className={styles.investLabel}>
                  {stat.icon}
                  {stat.label}
                </span>
                <strong className={styles.investValue}>{stat.value}</strong>
              </div>
            ))}
          </div>
        )}

        {property.ddfListingKey && property.listingOffice && (
          <p className={styles.office}>
            <BuildingIcon />
            <span>Listed by {property.listingOffice}</span>
          </p>
        )}
      </div>
    </article>
  );
}
