"use client";

import { Suspense, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import Button from "@/components/frontend/ui/Button";
import Input from "@/components/frontend/ui/Input";
import Textarea from "@/components/frontend/ui/Textarea";
import Select from "@/components/frontend/ui/Select";
import Container from "@/components/frontend/layout/Container";
import Title from "@/components/frontend/ui/Title";
import type { PersonalInfo } from "@/lib/fetch-personal-info";
import {
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  MessageIcon,
  PhoneIcon,
  HomeIcon,
  ArrowRightIcon,
} from "@/icons";

import styles from "./index.module.css";

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  message: string;
  contactType: string;
  propertyId: number | null;
};

type Props = {
  personalInfo: PersonalInfo | null;
  contactType?: string;
  propertyId?: number;
  propertyTitle?: string;
  ddfListingKey?: string;
};

const contactTypeOptions = [
  { value: "general", label: "General" },
  { value: "request_information", label: "Request Information" },
  { value: "bif_submitted", label: "BIF Submitted" },
];

const reasons = [
  "Buying or selling a home",
  "Questions about a listing",
  "Halal financing guidance",
  "Mortgage planning",
];

export default function ContactPanel(props: Props) {
  return (
    <Suspense fallback={null}>
      <ContactPanelInner {...props} />
    </Suspense>
  );
}

function ContactPanelInner({
  personalInfo,
  contactType: contactTypeProp,
  propertyId: propertyIdProp,
  propertyTitle: propertyTitleProp,
  ddfListingKey: ddfListingKeyProp,
}: Props) {
  // ★ read URL params directly so /contact?type=…&title=…&listingKey=… just works
  const searchParams = useSearchParams();
  const getParam = (key: string) => searchParams?.get(key) ?? null;

  const idParam = getParam("id");
  const parsedId =
    idParam && !Number.isNaN(Number(idParam)) ? Number(idParam) : undefined;

  const contactType = contactTypeProp ?? getParam("type") ?? undefined;
  const propertyId = propertyIdProp ?? parsedId;
  const propertyTitle = propertyTitleProp ?? getParam("title") ?? undefined;
  const ddfListingKey =
    ddfListingKeyProp ?? getParam("listingKey") ?? undefined;

  const phoneHref = personalInfo?.phone
    ? `tel:${personalInfo.phone.replace(/[^+\d]/g, "")}`
    : undefined;

  const contactItems = [
    {
      label: "Call",
      value: personalInfo?.phone ?? "",
      href: phoneHref ?? null,
      icon: PhoneIcon,
    },
    {
      label: "Email",
      value: personalInfo?.email ?? "",
      href: personalInfo?.email ? `mailto:${personalInfo.email}` : null,
      icon: MessageIcon,
    },
    {
      label: "Service area",
      value: personalInfo?.serviceArea ?? "",
      href: null,
      icon: MapPinIcon,
    },
    {
      label: "Response time",
      value: "Usually within one business day",
      href: null,
      icon: ClockIcon,
    },
  ];

  // ★ preserve contactType and propertyId across resets so the DDF card stays put
  const initialForm: FormState = {
    fullName: "",
    email: "",
    phone: "",
    message: "",
    contactType: contactType || "general",
    propertyId: propertyId ?? null,
  };

  const [form, setForm] = useState<FormState>(initialForm);
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [feedback, setFeedback] = useState("");

  // ★ honeypot — uncontrolled, read directly from the DOM at submit time
  const botcheckRef = useRef<HTMLInputElement>(null);

  function updateField(
    field: Exclude<keyof FormState, "propertyId">,
    value: string,
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateContactType(value: string) {
    setForm((current) => ({ ...current, contactType: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setFeedback("");

    try {
      // ★ value from a real type="hidden" input — password managers skip these
      const botcheck = botcheckRef.current?.value ?? "";

      const body: Record<string, unknown> = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        message: form.message,
        botcheck,
        contactType: form.contactType,
      };

      if (form.contactType === "request_information") {
        if (form.propertyId) body.propertyId = form.propertyId;
        if (ddfListingKey) body.listingKey = ddfListingKey;
        if (propertyTitle) body.propertyTitle = propertyTitle;
      }

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        message?: string;
        success?: boolean;
      };

      if (!res.ok) {
        throw new Error(data.message || "Unable to send your message.");
      }

      setForm(initialForm);
      setStatus("success");
      setFeedback("Thanks. Your message has been sent.");
    } catch (error) {
      setStatus("error");
      setFeedback(
        error instanceof Error ? error.message : "Unable to send your message.",
      );
    }
  }

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.inner}>
          {/* Left: info */}
          <div className={styles.content}>
            <Title
              title="Let's talk about your next move."
              eyebrow="Contact"
              subtitle="Send a note with what you're working toward and we'll help you choose the clearest next step."
              align="left"
            />

            <div className={styles.reasonGrid}>
              {reasons.map((reason) => (
                <div className={styles.reasonItem} key={reason}>
                  <CheckCircleIcon size={16} />
                  <span>{reason}</span>
                </div>
              ))}
            </div>

            <div className={styles.dividerLine} />

            <div className={styles.contactGrid}>
              {contactItems.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <span className={styles.contactIcon}>
                      <Icon size={18} />
                    </span>
                    <div className={styles.contactText}>
                      <span className={styles.contactLabel}>{item.label}</span>
                      <span className={styles.contactValue}>{item.value}</span>
                    </div>
                  </>
                );

                return item.href ? (
                  <a
                    className={styles.contactItem}
                    href={item.href}
                    key={item.label}
                  >
                    {content}
                  </a>
                ) : (
                  <div className={styles.contactItem} key={item.label}>
                    {content}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: form */}
          <div className={styles.formPanel}>
            <div className={styles.formHeader}>
              <p className={styles.formEyebrow}>Send a message</p>
              <h2 className={styles.formTitle}>How can we help?</h2>
              <p className={styles.formDescription}>
                Fill out the form and we&apos;ll get back to you within one
                business day.
              </p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              {/* ★ true hidden honeypot — password managers do not autofill type="hidden" */}
              <input
                ref={botcheckRef}
                aria-hidden="true"
                autoComplete="off"
                className={styles.botcheck}
                defaultValue=""
                name="website_url"
                tabIndex={-1}
                type="hidden"
              />

              <Select
                label="Contact type"
                options={contactTypeOptions}
                value={form.contactType}
                onChange={updateContactType}
              />

              {form.contactType === "request_information" && propertyTitle ? (
                <div className={styles.propertyCard}>
                  <HomeIcon size={16} />
                  <span className={styles.propertyCardText}>
                    {propertyTitle}
                  </span>
                </div>
              ) : null}

              <Input
                required
                autoComplete="name"
                disabled={status === "loading"}
                label="Full name"
                placeholder="Your name"
                value={form.fullName}
                onChange={(event) =>
                  updateField("fullName", event.target.value)
                }
              />
              <Input
                required
                autoComplete="email"
                disabled={status === "loading"}
                label="Email"
                placeholder="you@example.com"
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
              />
              <Input
                autoComplete="tel"
                disabled={status === "loading"}
                label="Phone"
                placeholder="Optional"
                type="tel"
                value={form.phone}
                onChange={(event) => updateField("phone", event.target.value)}
              />
              <Textarea
                required
                disabled={status === "loading"}
                label="Message"
                placeholder="Tell us about your timeline, location, budget, or listing question."
                rows={5}
                value={form.message}
                onChange={(event) => updateField("message", event.target.value)}
              />

              {feedback ? (
                <p
                  className={
                    status === "success"
                      ? styles.successMessage
                      : styles.errorMessage
                  }
                  role={status === "error" ? "alert" : "status"}
                >
                  {feedback}
                </p>
              ) : null}

              <Button
                fullWidth
                isLoading={status === "loading"}
                shadow="none"
                size="lg"
                type="submit"
                rightIcon={
                  status !== "loading" ? <ArrowRightIcon /> : undefined
                }
              >
                Send message
              </Button>
            </form>
          </div>
        </div>
      </Container>
    </section>
  );
}
