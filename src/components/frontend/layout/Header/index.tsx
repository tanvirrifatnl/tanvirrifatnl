"use client";

import * as NavigationMenu from "@radix-ui/react-navigation-menu";
import { gsap } from "gsap";
import Button from "@/components/frontend/ui/Button";
import ClientAvatar from "@/components/frontend/ui/ClientAvatar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { getLoginPathWithRedirect } from "@/utils/authRedirect";
import Container from "../Container";

import styles from "./index.module.css";
import Logo from "../../ui/Logo";
import MobileMenu from "./MobileMenu";

const navLinks = [
  { href: "/about", label: "About" },
  {
    href: "/",
    label: "Properties",
    links: [
      { href: "/properties", label: "Properties" },
      { href: "/sold-properties", label: "Sold Homes" },
    ],
  },
  {
    href: "/",
    label: "Resources",
    links: [
      { href: "/buyer-intake-form", label: "Buyer Intake Form" },
      { href: "/mortgage-calculator", label: "Mortgage Calculator" },
      { href: "/client-referral", label: "Client Referral" },
    ],
  },
  { href: "/blogs", label: "Blog" },
];

const callLink = "https://cal.com";

function isActiveHref(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function LinkDropdown({
  item,
  pathname,
}: {
  item: (typeof navLinks)[number] & {
    links: { href: string; label: string }[];
  };
  pathname: string | null;
}) {
  return (
    <div className={styles.dropdownPanel}>
      <ul className={styles.dropdownList}>
        {item.links.map((link) => (
          <li key={link.label}>
            <NavigationMenu.Link asChild>
              <Link
                aria-current={
                  isActiveHref(pathname, link.href) ? "page" : undefined
                }
                className={[
                  styles.dropdownLink,
                  isActiveHref(pathname, link.href)
                    ? styles.dropdownLinkActive
                    : "",
                ].join(" ")}
                href={link.href}
              >
                {link.label}
              </Link>
            </NavigationMenu.Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Header({
  email,
  serviceArea,
}: {
  email?: string | null;
  serviceArea?: string | null;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const navbarRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [desktopViewport, setDesktopViewport] = useState<HTMLDivElement | null>(
    null,
  );
  const [desktopIndicator, setDesktopIndicator] =
    useState<HTMLDivElement | null>(null);
  const viewportShellRef = useRef<HTMLDivElement>(null);
  const viewportShapeRef = useRef<SVGSVGElement>(null);
  const viewportPathRef = useRef<SVGPathElement>(null);
  const closeMenuRef = useRef<() => void>(() => {});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const profileHref =
    status === "authenticated"
      ? "/profile"
      : getLoginPathWithRedirect(pathname || "/");
  const profileName = session?.user?.name;
  const profileEmail = session?.user?.email;
  const profileImageURL =
    status === "authenticated" ? session?.user?.image : undefined;
  const isHome = pathname === "/";

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const handleProfileClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (status === "authenticated") return;

      const target = event.currentTarget.getAttribute("target");
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        (target && target !== "_self")
      ) {
        return;
      }

      event.preventDefault();
      router.push(
        getLoginPathWithRedirect(
          `${window.location.pathname}${window.location.search}`,
        ),
      );
    },
    [router, status],
  );

  const handleToggle = useCallback(() => {
    if (isMobileMenuOpen) {
      triggerRef.current?.classList.remove(styles.triggerOpen);
      closeMenuRef.current();
    } else {
      setIsMobileMenuOpen(true);
    }
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1041px)");

    const closeMenuOnDesktop = () => {
      if (desktopQuery.matches) {
        setIsMobileMenuOpen(false);
      }
    };

    closeMenuOnDesktop();
    desktopQuery.addEventListener("change", closeMenuOnDesktop);

    return () => {
      desktopQuery.removeEventListener("change", closeMenuOnDesktop);
    };
  }, []);

  useEffect(() => {
    const viewport = desktopViewport;
    const shell = viewportShellRef.current;
    if (!viewport || !shell) return;

    const reduceMotion = prefersReducedMotion();

    const getContentOffset = (el: HTMLElement) => {
      const motion = el.getAttribute("data-motion");
      if (motion === "from-start") return -18;
      if (motion === "from-end") return 18;
      return 0;
    };

    const contentAnimateIn = (el: HTMLElement) => {
      if (reduceMotion) return;
      const x = getContentOffset(el);
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        { autoAlpha: 0, x, y: x === 0 ? 8 : 0, filter: "blur(8px)" },
        {
          autoAlpha: 1,
          x: 0,
          y: 0,
          filter: "blur(0px)",
          duration: 0.28,
          delay: 0.04,
          ease: "power3.out",
          clearProps: "filter,transform",
        },
      );
    };

    const animateShellState = (state: string | null) => {
      gsap.killTweensOf(shell);

      if (reduceMotion) {
        gsap.set(shell, { clearProps: "all" });
        return;
      }

      if (state === "open") {
        gsap.set(shell, { autoAlpha: 0 });
        gsap.to(shell, {
          autoAlpha: 1,
          duration: 0.24,
          ease: "power3.out",
          clearProps: "opacity,visibility",
        });
      } else if (state === "closed") {
        gsap.to(shell, {
          autoAlpha: 0,
          duration: 0.16,
          ease: "power2.inOut",
        });
      }
    };

    const stateObserver = new MutationObserver(() => {
      animateShellState(viewport.getAttribute("data-state"));
    });

    const contentObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type !== "childList") continue;
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          const target = node.hasAttribute("data-dropdown-content")
            ? node
            : node.querySelector<HTMLElement>("[data-dropdown-content]");
          if (target) contentAnimateIn(target);
        }
      }
    });

    stateObserver.observe(viewport, {
      attributes: true,
      attributeFilter: ["data-state"],
    });
    contentObserver.observe(viewport, { childList: true });
    animateShellState(viewport.getAttribute("data-state"));

    return () => {
      stateObserver.disconnect();
      contentObserver.disconnect();
      gsap.killTweensOf(shell);
      gsap.set(shell, { clearProps: "all" });
    };
  }, [desktopViewport]);

  useEffect(() => {
    const viewport = desktopViewport;
    const indicator = desktopIndicator;
    const shell = viewportShellRef.current;
    const svg = viewportShapeRef.current;
    const path = viewportPathRef.current;

    if (!viewport || !indicator || !shell || !svg || !path) return;

    const radius = 24;
    const arrowWidth = 58;
    const arrowHeight = 20;

    const clamp = (value: number, min: number, max: number) => {
      return Math.max(min, Math.min(max, value));
    };

    const createPath = (width: number, height: number, rawArrowX: number) => {
      const topY = arrowHeight - 1;

      const arrowX = clamp(
        rawArrowX,
        radius + arrowWidth / 2,
        width - radius - arrowWidth / 2,
      );

      const leftBase = arrowX - arrowWidth / 2;
      const rightBase = arrowX + arrowWidth / 2;

      return `
        M ${radius} ${topY}
        H ${leftBase}

        C ${leftBase + 10} ${topY},
          ${arrowX - 18} ${topY - 1},
          ${arrowX - 7} 5

        C ${arrowX - 4} 1,
          ${arrowX + 4} 1,
          ${arrowX + 7} 5

        C ${arrowX + 18} ${topY - 1},
          ${rightBase - 10} ${topY},
          ${rightBase} ${topY}

        H ${width - radius}

        Q ${width} ${topY},
          ${width} ${topY + radius}

        V ${height - radius}

        Q ${width} ${height},
          ${width - radius} ${height}

        H ${radius}

        Q 0 ${height},
          0 ${height - radius}

        V ${topY + radius}

        Q 0 ${topY},
          ${radius} ${topY}

        Z
      `.replace(/\s+/g, " ");
    };

    const updateShape = () => {
      const shellRect = shell.getBoundingClientRect();
      const indicatorRect = indicator.getBoundingClientRect();

      const width = shellRect.width;
      const height = shellRect.height;

      if (width <= 0 || height <= 0) return;

      const arrowX =
        indicatorRect.left + indicatorRect.width / 2 - shellRect.left;
      const shellPath = createPath(width, height, arrowX);

      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      path.setAttribute("d", shellPath);
      shell.style.clipPath = `path('${shellPath}')`;
      shell.style.setProperty("-webkit-clip-path", `path('${shellPath}')`);
    };

    let rafId: number | null = null;

    const startTicking = () => {
      if (rafId !== null) return;
      const tick = () => {
        updateShape();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const stopTicking = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleStateChange = () => {
      if (viewport.getAttribute("data-state") === "open") {
        startTicking();
      } else {
        stopTicking();
        updateShape();
      }
    };

    const stateObserver = new MutationObserver(handleStateChange);
    stateObserver.observe(viewport, {
      attributes: true,
      attributeFilter: ["data-state"],
    });

    const resizeObserver = new ResizeObserver(() => {
      if (rafId === null) updateShape();
    });
    resizeObserver.observe(shell);
    resizeObserver.observe(indicator);

    const handleWindowResize = () => {
      if (rafId === null) updateShape();
    };
    window.addEventListener("resize", handleWindowResize);

    if (viewport.getAttribute("data-state") === "open") {
      startTicking();
    } else {
      updateShape();
    }

    return () => {
      stopTicking();
      stateObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleWindowResize);
    };
  }, [desktopViewport, desktopIndicator]);

  return (
    <>
      <header
        className={[
          styles.header,
          isHome ? styles.headerHome : "",
          isScrolled ? styles.headerScrolled : "",
          isMobileMenuOpen ? styles.headerMenuOpen : "",
        ].join(" ")}
      >
        <Container className={styles.headerContainer}>
          <nav
            className={[
              styles.navbar,
              isMobileMenuOpen ? styles.navbarMenuOpen : "",
            ].join(" ")}
            aria-label="Primary navigation"
            ref={navbarRef}
          >
            <NavigationMenu.Root className={styles.desktopNav}>
              <NavigationMenu.List className={styles.menuList}>
                {navLinks.map((link) => (
                  <NavigationMenu.Item
                    className={styles.menuItem}
                    key={link.label}
                  >
                    {link.links ? (
                      <>
                        <NavigationMenu.Trigger
                          className={[
                            styles.dropdownTrigger,
                            link.links.some((child) =>
                              isActiveHref(pathname, child.href),
                            )
                              ? styles.navLinkActive
                              : "",
                          ].join(" ")}
                        >
                          {link.label}
                          <span className={styles.chevron} aria-hidden="true" />
                        </NavigationMenu.Trigger>
                        <NavigationMenu.Content
                          className={styles.dropdownContent}
                          data-dropdown-content
                        >
                          <LinkDropdown item={link} pathname={pathname} />
                        </NavigationMenu.Content>
                      </>
                    ) : (
                      <NavigationMenu.Link asChild>
                        <Link
                          aria-current={
                            isActiveHref(pathname, link.href)
                              ? "page"
                              : undefined
                          }
                          className={[
                            styles.navLink,
                            isActiveHref(pathname, link.href)
                              ? styles.navLinkActive
                              : "",
                          ].join(" ")}
                          href={link.href}
                        >
                          {link.label}
                        </Link>
                      </NavigationMenu.Link>
                    )}
                  </NavigationMenu.Item>
                ))}

                <NavigationMenu.Indicator
                  ref={setDesktopIndicator}
                  className={styles.menuIndicator}
                />
              </NavigationMenu.List>

              <div className={styles.viewportPosition}>
                <div
                  ref={viewportShellRef}
                  className={styles.viewportShell}
                  data-liquid-glass
                >
                  <svg
                    ref={viewportShapeRef}
                    className={styles.viewportShape}
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      ref={viewportPathRef}
                      className={styles.viewportPath}
                    />
                  </svg>

                  <NavigationMenu.Viewport
                    ref={setDesktopViewport}
                    className={styles.menuViewport}
                  />
                </div>
              </div>
            </NavigationMenu.Root>

            <div className={styles.logoWrapper}>
              <Logo height={40} width={"auto"} />
            </div>

            <div className={styles.actions}>
              <div className={styles.desktopActions}>
                <Button
                  aria-label={
                    status === "authenticated" ? "Open user profile" : "Sign in"
                  }
                  className={[
                    styles.actionButton,
                    isHome ? styles.homeProfileButton : "",
                  ].join(" ")}
                  href={profileHref}
                  onClick={handleProfileClick}
                  size="icon"
                  variant="secondary"
                  shadow="none"
                >
                  <ClientAvatar
                    email={profileEmail}
                    imageURL={profileImageURL}
                    name={profileName}
                    size="sm"
                  />
                </Button>

                <Button
                  className={styles.phoneAction}
                  href={callLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  variant={isScrolled || !isHome ? "primary" : "light"}
                  shadow="none"
                >
                  Call now
                </Button>
              </div>

              <button
                ref={triggerRef}
                className={`${styles.trigger} ${isMobileMenuOpen ? styles.triggerOpen : ""}`}
                aria-controls="mobile-navigation-panel"
                aria-expanded={isMobileMenuOpen}
                onClick={handleToggle}
                aria-label={
                  isMobileMenuOpen
                    ? "Close navigation menu"
                    : "Open navigation menu"
                }
              >
                <span className={styles.hamburger}>
                  <span className={styles.triggerLine} />
                  <span className={styles.triggerLine} />
                </span>
              </button>
            </div>

            <MobileMenu
              id="mobile-navigation-panel"
              navLinks={navLinks}
              pathname={pathname}
              closeMenuRef={closeMenuRef}
              navbarRef={navbarRef}
              overlayRef={overlayRef}
              onOpenChange={setIsMobileMenuOpen}
              open={isMobileMenuOpen}
              callLink={callLink}
              email={email}
              serviceArea={serviceArea}
              profileHref={profileHref}
              profileName={profileName}
              profileEmail={profileEmail}
              profileImageURL={profileImageURL}
              status={status}
              handleProfileClick={handleProfileClick}
            />
          </nav>
        </Container>
      </header>
      <div ref={overlayRef} className={styles.mobileOverlay} />
    </>
  );
}
