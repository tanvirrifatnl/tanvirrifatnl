import { gsap } from "gsap";
import Button from "@/components/frontend/ui/Button";
import ClientAvatar from "@/components/frontend/ui/ClientAvatar";
import Link from "next/link";
import type { MutableRefObject, RefObject } from "react";
import { useEffect, useLayoutEffect, useRef } from "react";

import styles from "./index.module.css";

type NavLink = {
  href: string;
  image?: string;
  label: string;
  links?: {
    href: string;
    label: string;
  }[];
};

type Props = {
  closeMenuRef: MutableRefObject<() => void>;
  id: string;
  navbarRef: RefObject<HTMLElement | null>;
  navLinks: NavLink[];
  onOpenChange: (open: boolean) => void;
  open: boolean;
  overlayRef: RefObject<HTMLDivElement | null>;
  pathname: string | null;
  callLink: string;
  email?: string | null;
  serviceArea?: string | null;
  profileHref: string;
  profileName?: string | null;
  profileEmail?: string | null;
  profileImageURL?: string | null;
  status: "loading" | "authenticated" | "unauthenticated";
  handleProfileClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getMenuItems(content: HTMLElement) {
  return Array.from(
    content.querySelectorAll<HTMLElement>("[data-mobile-menu-item]"),
  );
}

function isActiveHref(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MobileMenu({
  closeMenuRef,
  id,
  navbarRef,
  navLinks,
  onOpenChange,
  open,
  overlayRef,
  pathname,
  callLink,
  email,
  serviceArea,
  profileHref,
  profileName,
  profileEmail,
  profileImageURL,
  status,
  handleProfileClick,
}: Props) {
  const contentWrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const openingTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const closingTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const handleCloseRef = useRef(() => {});

  const primaryLinks = navLinks.filter((link) => !link.links);
  const groupedLinks = navLinks.filter((link) => link.links);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useIsomorphicLayoutEffect(() => {
    if (!open) return;

    const wrapper = contentWrapperRef.current;
    const navbar = navbarRef.current;
    const overlay = overlayRef.current;

    if (!wrapper) return;

    openingTimelineRef.current?.kill();
    closingTimelineRef.current?.kill();
    closingTimelineRef.current = null;

    const menuItems = getMenuItems(wrapper);
    const allTargets = [wrapper, navbar, overlay, ...menuItems].filter(Boolean);
    gsap.killTweensOf(allTargets);

    if (prefersReducedMotion()) {
      gsap.set(allTargets, { clearProps: "all" });
      gsap.set(wrapper, { display: "flex" });
      if (overlay) gsap.set(overlay, { autoAlpha: 1 });
      return;
    }

    gsap.set(wrapper, { display: "flex", overflow: "hidden" });
    void wrapper.offsetHeight;
    const expandedHeight = wrapper.scrollHeight;
    gsap.set(wrapper, { height: 0 });

    gsap.set(menuItems, { autoAlpha: 0, y: 8 });
    if (overlay) gsap.set(overlay, { autoAlpha: 0 });
    if (navbar) gsap.set(navbar, { overflow: "hidden" });

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        openingTimelineRef.current = null;
        requestAnimationFrame(() => {
          gsap.set(wrapper, { clearProps: "height" });
        });
      },
    });

    openingTimelineRef.current = tl;

    if (overlay)
      tl.to(overlay, { autoAlpha: 1, duration: 0.36, ease: "power3.out" }, 0);

    tl.to(
      wrapper,
      { height: expandedHeight, duration: 0.48, ease: "power3.out" },
      0,
    )
      .to(contentRef.current, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.16)
      .to(
        menuItems,
        { autoAlpha: 1, y: 0, duration: 0.34, stagger: 0.035 },
        0.18,
      );

    return () => {
      tl.kill();
    };
  }, [open, navbarRef, overlayRef]);

  const handleClose = () => {
    if (!open || closingTimelineRef.current) return;

    const wrapper = contentWrapperRef.current;
    const content = contentRef.current;
    const navbar = navbarRef.current;
    const overlay = overlayRef.current;

    if (!wrapper) {
      onOpenChange(false);
      return;
    }

    if (prefersReducedMotion()) {
      gsap.set(wrapper, { display: "none" });
      if (navbar) gsap.set(navbar, { clearProps: "overflow" });
      onOpenChange(false);
      return;
    }

    openingTimelineRef.current?.kill();
    openingTimelineRef.current = null;

    const menuItems = getMenuItems(wrapper);
    const allTargets = [wrapper, content, overlay, ...menuItems].filter(
      Boolean,
    );
    const currentHeight = wrapper.offsetHeight;

    gsap.killTweensOf([...allTargets, navbar].filter(Boolean));

    gsap.set(wrapper, {
      height: currentHeight,
      overflow: "hidden",
    });
    if (navbar) gsap.set(navbar, { overflow: "hidden" });

    const tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: () => {
        closingTimelineRef.current = null;
        onOpenChange(false);
        window.requestAnimationFrame(() => {
          gsap.set(allTargets, { clearProps: "all" });
          gsap.set(wrapper, { display: "" });
        });
      },
    });

    closingTimelineRef.current = tl;

    tl.to(
      menuItems,
      {
        autoAlpha: 0,
        y: -4,
        duration: 0.14,
        stagger: { each: 0.02, from: "end" },
      },
      0,
    )
      .to(content, { autoAlpha: 0, y: -3, duration: 0.16 }, 0.04)
      .to(wrapper, { height: 0, duration: 0.32, ease: "expo.out" }, 0.06);

    if (overlay)
      tl.to(
        overlay,
        { autoAlpha: 0, duration: 0.22, ease: "power3.out" },
        0.06,
      );
  };

  useLayoutEffect(() => {
    handleCloseRef.current = handleClose;
  });

  useLayoutEffect(() => {
    closeMenuRef.current = handleClose;
  });

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    const handler = () => handleCloseRef.current();
    el.addEventListener("click", handler);
    return () => el.removeEventListener("click", handler);
  }, [overlayRef]);

  return (
    <div className={styles.contentWrapper} id={id} ref={contentWrapperRef}>
      <div className={styles.content} ref={contentRef}>
        <nav className={styles.nav} aria-label="Mobile navigation">
          {primaryLinks.length > 0 && (
            <div className={styles.primaryList}>
              {primaryLinks.map((link) => (
                <Link
                  aria-current={
                    isActiveHref(pathname, link.href) ? "page" : undefined
                  }
                  className={[
                    styles.primaryLink,
                    isActiveHref(pathname, link.href)
                      ? styles.primaryLinkActive
                      : "",
                  ].join(" ")}
                  key={link.href}
                  href={link.href}
                  onClick={handleClose}
                  data-mobile-menu-item
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}

          {groupedLinks.length > 0 && (
            <div className={styles.groups}>
              {groupedLinks.map((group) => {
                return (
                  <section className={styles.group} key={group.label}>
                    <h2 className={styles.groupTitle}>{group.label}</h2>
                    <ul className={styles.groupLinks}>
                      {group.links?.map((link) => (
                        <li key={link.href}>
                          <Link
                            aria-current={
                              isActiveHref(pathname, link.href)
                                ? "page"
                                : undefined
                            }
                            className={[
                              styles.childLink,
                              isActiveHref(pathname, link.href)
                                ? styles.childLinkActive
                                : "",
                            ].join(" ")}
                            href={link.href}
                            onClick={handleClose}
                            data-mobile-menu-item
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </nav>

        <div className={styles.footer}>
          <Button
            className={styles.contactButton}
            href={callLink}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
            size="md"
            shadow="none"
            onClick={handleClose}
            data-mobile-menu-item
          >
            Call now
          </Button>

          <Button
            className={styles.profileButton}
            href={profileHref}
            variant="secondary"
            size="md"
            shadow="none"
            onClick={(e) => {
              handleClose();
              handleProfileClick(e);
            }}
            data-mobile-menu-item
          >
            {status === "authenticated" ? (
              <span className={styles.profileBtnContent}>
                <ClientAvatar
                  email={profileEmail}
                  imageURL={profileImageURL}
                  name={profileName}
                  size="sm"
                />
                Profile
              </span>
            ) : (
              "Login"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
