"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";

import Container from "@/components/frontend/layout/Container";
import {
  AreaIcon,
  ArrowRightIcon,
  ArrowTopRightIcon,
  BathIcon,
  BedIcon,
  MapPinIcon,
} from "@/icons";
import type { DDFCard, DDFDetailSection } from "@/lib/ddf";
import type { PersonalInfo } from "@/lib/fetch-personal-info";
import { getLoginPathWithRedirect } from "@/utils/authRedirect";

import PropertyCard from "@/components/frontend/ui/PropertyCard/PropertyCard";
import { ddfCardToPropertyCard } from "@/components/frontend/ui/PropertyCard/DDFCardToPropertyCard";

import DDFGallery from "./DDFGallery";
import styles from "./index.module.css";

const PropertyMap = dynamic(() => import("./PropertyMap"), {
  ssr: false,
  loading: () => <div style={{ height: "100%", width: "100%", background: "#EBEAE6" }} />
});

type Props = {
  property: DDFCard;
  media: { id: number; url: string | null; alt: string }[];
  description: string;
  details: DDFDetailSection[];
  buildingAreaUnits: string | null;
  listingId: string | null;
  mapUrl: string | null;
  realtorUrl: string | null;
  personalInfo: PersonalInfo | null;
  relatedProperties?: DDFCard[];
};

const money = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

async function responseMessage(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    error?: string;
    message?: string;
  } | null;
  return body?.error || body?.message || `Request failed (${response.status}).`;
}

function CalendarIcon({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width={size}>
      <rect height="17" rx="3" width="18" x="3" y="4" />
      <path d="M3 9.5h18M8 2.5V6M16 2.5V6" />
    </svg>
  );
}

function TagIcon({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width={size}>
      <path d="M20.6 13.3 13.3 20.6a2 2 0 0 1-2.8 0l-6.1-6.1A2 2 0 0 1 3.8 13V5A1.2 1.2 0 0 1 5 3.8h8a2 2 0 0 1 1.4.6l6.2 6.1a2 2 0 0 1 0 2.8Z" />
      <circle cx="8.2" cy="8.2" r="1.4" />
    </svg>
  );
}

function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" viewBox="0 0 24 24" width={size}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z" />
    </svg>
  );
}

function MailIcon({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" viewBox="0 0 24 24" width={size}>
      <rect height="16" rx="2.5" width="20" x="2" y="4" />
      <path d="m3 6 9 7 9-7" />
    </svg>
  );
}

function ChevronDownIcon({ size = 14 }: { size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width={size}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default function DDFPropertyDetail({
  property,
  media,
  description,
  details,
  buildingAreaUnits,
  listingId,
  mapUrl,
  realtorUrl,
  personalInfo,
  relatedProperties = [],
}: Props) {
  const { status } = useSession();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descriptionOverflows, setDescriptionOverflows] = useState(false);
  const descriptionRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;

    fetch("/api/ddf/saved-properties")
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseMessage(response));
        return response.json() as Promise<{ listingKeys?: string[] }>;
      })
      .then((data) => {
        if (active)
          setSaved(Boolean(data.listingKeys?.includes(property.listingKey)));
      })
      .catch((error: unknown) => {
        if (active) {
          setSaveError(
            error instanceof Error
              ? error.message
              : "Unable to load saved properties.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [property.listingKey, status]);

  useEffect(() => {
    if (descriptionExpanded) return;
    const el = descriptionRef.current;
    if (!el) return;

    const check = () => {
      setDescriptionOverflows(el.scrollHeight > el.clientHeight + 4);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [description, descriptionExpanded]);

  async function toggleSaved() {
    if (status === "unauthenticated") {
      router.push(getLoginPathWithRedirect(window.location.pathname));
      return;
    }
    if (status !== "authenticated" || loadingSaved) return;

    setLoadingSaved(true);
    setSaveError("");
    try {
      const response = await fetch("/api/ddf/saved-properties", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingKey: property.listingKey }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setSaved(!saved);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to update this saved property.",
      );
    } finally {
      setLoadingSaved(false);
    }
  }

  const isRent = property.listingType === "for_rent";

  const stats = [
    property.bedrooms !== null
      ? { label: "Bedrooms", value: property.bedrooms.toLocaleString(), Icon: BedIcon }
      : null,
    property.bathrooms !== null
      ? { label: "Bathrooms", value: property.bathrooms.toLocaleString(), Icon: BathIcon }
      : null,
    property.squareFeet !== null
      ? { label: "Interior", value: `${property.squareFeet.toLocaleString()}${buildingAreaUnits ? ` ${buildingAreaUnits}` : ""}`, Icon: AreaIcon }
      : null,
    property.listingDate
      ? { label: "Updated", value: property.listingDate, Icon: CalendarIcon }
      : null,
    property.price !== null
      ? { label: isRent ? "Rent" : "Price", value: `${money.format(property.price)}${property.priceSuffix ? ` ${property.priceSuffix}` : ""}`, Icon: TagIcon }
      : null,
  ].filter((stat): stat is NonNullable<typeof stat> => stat !== null);

  const contactHref = `/contact?type=request_information&title=${encodeURIComponent(
    property.title,
  )}&listingKey=${encodeURIComponent(property.listingKey)}`;

  const phone = personalInfo?.phone?.trim() || "";
  const email = personalInfo?.email?.trim() || "";
  const hasRealtorContact = Boolean(phone || email);

  return (
    <main className={styles.main}>
      <Container>
        <div className={styles.page}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <Link href="/properties">Properties</Link>
            <span aria-hidden="true">·</span>
            <span>{property.city || "Property details"}</span>
          </nav>

          <header className={styles.header}>
            <div className={styles.heading}>
              <p className={styles.eyebrowRow}>
                <span className={styles.status}>
                  {isRent ? "For rent" : "For sale"}
                </span>
                <span>{property.propertyType}</span>
              </p>
              <h1 className={styles.title}>{property.title}</h1>
              {property.address && (
                <p className={styles.address}>
                  <MapPinIcon size={16} />
                  {property.address}
                </p>
              )}
            </div>

            <div className={styles.headerActions}>
              <button
                aria-pressed={saved}
                className={`${styles.button} ${styles.outline} ${
                  saved ? styles.isSaved : ""
                }`}
                disabled={loadingSaved || status === "loading"}
                onClick={toggleSaved}
                type="button"
              >
                {loadingSaved ? "Updating…" : saved ? "♥ Saved" : "♡ Save property"}
              </button>
              <Link className={`${styles.button} ${styles.solid}`} href={contactHref}>
                Request information
                <ArrowRightIcon size={16} />
              </Link>
            </div>
          </header>

          {saveError && (
            <p className={styles.saveError} role="alert">
              {saveError}
            </p>
          )}

          <DDFGallery media={media} title={property.title} />

          {stats.length > 0 && (
            <ul aria-label="Property highlights" className={styles.stats}>
              {stats.map(({ label, value, Icon }) => (
                <li className={styles.stat} key={label}>
                  <span className={styles.statIcon}>
                    <Icon size={20} />
                  </span>
                  <span className={styles.statLabel}>{label}</span>
                  <strong className={styles.statValue}>{value}</strong>
                </li>
              ))}
            </ul>
          )}

          <div className={styles.bodyGrid}>
            <div className={styles.content}>
              {description && (
                <section className={styles.section}>
                  <p className={styles.eyebrow}>The home</p>
                  <h2 className={styles.sectionTitle}>About this property</h2>

                  <div className={styles.descriptionWrap}>
                    <p
                      className={`${styles.description} ${
                        !descriptionExpanded ? styles.descriptionClamped : ""
                      }`}
                      ref={descriptionRef}
                    >
                      {description}
                    </p>
                    {!descriptionExpanded && descriptionOverflows && (
                      <div aria-hidden="true" className={styles.descriptionFade} />
                    )}
                  </div>

                  {(descriptionOverflows || descriptionExpanded) && (
                    <button
                      className={`${styles.readMore} ${
                        descriptionExpanded ? styles.readMoreExpanded : ""
                      }`}
                      onClick={() => setDescriptionExpanded((value) => !value)}
                      type="button"
                    >
                      {descriptionExpanded ? "Show less" : "Read more"}
                      <ChevronDownIcon />
                    </button>
                  )}
                </section>
              )}

              {details.length > 0 && (
                <section className={styles.section}>
                  <p className={styles.eyebrow}>Property information</p>
                  <h2 className={styles.sectionTitle}>Details & features</h2>
                  <div className={styles.detailsGrid}>
                    {details.map((section) => (
                      <article className={styles.detailCard} key={section.title}>
                        <h3>{section.title}</h3>
                        <dl>
                          {section.details.map(({ label, value }) => (
                            <div className={styles.detailRow} key={label}>
                              <dt>{label}</dt>
                              <dd>{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {property.latitude && property.longitude && (
                <section className={`${styles.section} ${styles.mapSection}`}>
                  <div className={styles.mapHeader}>
                    <div>
                      <p className={styles.eyebrow}>Explore the area</p>
                      <h2 className={styles.sectionTitle}>Live Map View</h2>
                      <p className={styles.mapAddress}>
                        <MapPinIcon size={16} /> {property.address || property.city}
                      </p>
                    </div>
                    {mapUrl && (
                      <a className={`${styles.button} ${styles.outline}`} href={mapUrl} rel="noreferrer" target="_blank">
                        Open in Google Maps
                        <ArrowTopRightIcon size={16} />
                      </a>
                    )}
                  </div>

                  <div className={styles.mapWrapper}>
                    <PropertyMap
                      center={[property.latitude, property.longitude]}
                      property={property}
                    />
                  </div>
                </section>
              )}
            </div>

            <aside className={styles.sidebar}>
              <div className={styles.priceCard}>
                <p className={styles.priceLabel}>
                  {isRent ? "Rental price" : "Listed price"}
                </p>
                <p className={styles.price}>
                  {property.price !== null ? money.format(property.price) : "Price on request"}
                  {property.price !== null && property.priceSuffix && (
                    <span className={styles.priceSuffix}> {property.priceSuffix}</span>
                  )}
                </p>

                <div className={styles.rows}>
                  <div className={styles.row}>
                    <span>Status</span>
                    <strong>{isRent ? "For rent" : "For sale"}</strong>
                  </div>
                  {listingId && (
                    <div className={styles.row}>
                      <span>MLS® number</span>
                      <strong>{listingId}</strong>
                    </div>
                  )}
                  {property.listingDate && (
                    <div className={styles.row}>
                      <span>Updated</span>
                      <strong>{property.listingDate}</strong>
                    </div>
                  )}
                </div>

                <div className={styles.realtorBlock}>
                  <div className={styles.realtorHeader}>
                    <Image
                      alt="Tanvir Rifat"
                      className={styles.realtorPhoto}
                      height={64}
                      src="/images/tnl_short.jpg"
                      width={64}
                    />
                    <div className={styles.realtorIdentity}>
                      <p className={styles.realtorName}>Tanvir Rifat</p>
                      <p className={styles.realtorRole}>REALTOR®</p>
                    </div>
                  </div>

                  {hasRealtorContact && (
                    <ul className={styles.realtorList}>
                      {phone && (
                        <li>
                          <PhoneIcon />
                          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
                        </li>
                      )}
                      {email && (
                        <li>
                          <MailIcon />
                          <a href={`mailto:${email}`}>{email}</a>
                        </li>
                      )}
                    </ul>
                  )}

                  <Link className={`${styles.button} ${styles.solid} ${styles.realtorCta}`} href={contactHref}>
                    Request information
                    <ArrowRightIcon size={16} />
                  </Link>
                </div>
              </div>

              <div className={styles.realtorCard}>
                <div className={styles.realtorBody}>
                  <p className={styles.realtorBrandName}>
                    {property.listingOffice || "Listing brokerage"}
                  </p>
                  {realtorUrl && (
                    <a className={styles.realtorLink} href={realtorUrl} rel="noreferrer" target="_blank">
                      View original on REALTOR.ca
                      <ArrowTopRightIcon size={14} />
                    </a>
                  )}
                </div>
                <a className={styles.brand} href="https://www.realtor.ca/en" rel="noreferrer" target="_blank">
                  <Image
                    alt="Powered by REALTOR.ca"
                    height={30}
                    src="https://www.realtor.ca/images/en-ca/powered_by_realtor.svg"
                    unoptimized
                    width={105}
                  />
                </a>
              </div>
            </aside>
          </div>

          {relatedProperties.length > 0 && (
            <section className={styles.relatedSection}>
              <div className={styles.relatedHeader}>
                <div>
                  <p className={styles.eyebrow}>Discover more</p>
                  <h2 className={styles.sectionTitle}>Nearby properties</h2>
                </div>
                <Link href={`/properties?city=${encodeURIComponent(property.city)}`} className={`${styles.button} ${styles.outline}`}>
                  View all in {property.city}
                  <ArrowRightIcon size={16} />
                </Link>
              </div>

              <div className={styles.relatedGrid}>
                {relatedProperties.map((p) => (
                  <PropertyCard
                    key={p.listingKey}
                    property={ddfCardToPropertyCard(p)}
                    href={`/properties/${encodeURIComponent(p.listingKey)}`}
                  />
                ))}
              </div>
            </section>
          )}

        </div>
      </Container>
    </main>
  );
}
