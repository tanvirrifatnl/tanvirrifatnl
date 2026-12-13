import Link from 'next/link'
import type { SVGProps } from 'react'
import Logo from '@/components/frontend/ui/Logo'
import NewsletterSubscribe from '@/components/frontend/ui/NewsletterSubscribe'
import Container from '../Container'
import type { PersonalInfo } from '@/lib/fetch-personal-info'
import styles from './index.module.css'

const exploreLinks = [
  { href: '/about', label: 'About' },
  { href: '/blogs', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
]

const resourceLinks = [
  { href: '/halal-financing', label: 'Halal Financing' },
  { href: '/mortgage-calculator', label: 'Mortgage Calculator' },
  { href: '/privacy-policy', label: 'Privacy Policy' },
  { href: '/terms-and-conditions', label: 'Terms & Conditions' },
]

function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M14.2 8.3V6.8c0-.7.5-.9.9-.9h2.3V2.1L14.2 2c-3.6 0-4.4 2.7-4.4 4.4v1.9H7v3.9h2.8V22h4.4v-9.8h3.1l.5-3.9z" />
    </svg>
  )
}
function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.4 3h3.2l-7 8 8.2 10h-6.4l-5-6.3L4.7 21H1.5l7.5-8.6L1.2 3h6.6l4.5 5.7zm-1.1 16.2h1.8L6.8 4.7H4.9z" />
    </svg>
  )
}
function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect width="16" height="16" x="4" y="4" rx="4.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="2" />
      <circle cx="16.8" cy="7.2" r="1.1" fill="currentColor" />
    </svg>
  )
}
function LinkedinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.8 8.8H3V21h3.8zM4.9 3a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 4.9 3m6.2 5.8H7.5V21h3.8v-6c0-1.6.3-3.1 2.3-3.1 1.9 0 1.9 1.8 1.9 3.2V21h3.8v-6.7c0-3.3-.7-5.8-4.5-5.8-1.8 0-3 .9-3.5 1.8h-.1z" />
    </svg>
  )
}
function YoutubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M21.6 7.2c-.2-.9-1-1.6-1.9-1.8C18 5 12 5 12 5s-6 0-7.7.4c-.9.2-1.6.9-1.9 1.8C2 9 2 12 2 12s0 3 .4 4.8c.2.9 1 1.6 1.9 1.8C6 19 12 19 12 19s6 0 7.7-.4c.9-.2 1.6-.9 1.9-1.8.4-1.8.4-4.8.4-4.8s0-3-.4-4.8zM10 15.5V8.5l5.2 3.5z" />
    </svg>
  )
}
function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  )
}

const platformIcons: Record<string, (props: SVGProps<SVGSVGElement>) => React.JSX.Element> = {
  facebook: FacebookIcon,
  x: XIcon,
  instagram: InstagramIcon,
  linkedin: LinkedinIcon,
  youtube: YoutubeIcon,
  tiktok: TikTokIcon,
}

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: { href: string; label: string }[]
}) {
  return (
    <div className={styles.column}>
      <h2 className={styles.heading}>{title}</h2>
      <ul className={styles.linkList}>
        {links.map((link) => (
          <li key={link.label}>
            <Link className={styles.link} href={link.href}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Props = {
  personalInfo: PersonalInfo | null
}

export default function Footer({ personalInfo }: Props) {
  const year = new Date().getFullYear()

  const email = personalInfo?.email ?? ''
  const phone = personalInfo?.phone ?? ''
  const phoneHref = phone ? `tel:${phone.replace(/[^+\d]/g, '')}` : undefined
  const socialLinks = personalInfo?.socialLinks ?? []

  return (
    <footer className={styles.footer}>
      <Container className={styles.container}>
        {/* Main Grid */}
        <div className={styles.grid}>
          <div className={styles.brandCol}>
            <div className={styles.brand}>
              <Logo className={styles.logo} />
            </div>
            <p className={styles.blurb}>
              Newfoundland real estate, handled with care. Local insight, honest advice,
              and listings that fit your life.
            </p>

            {socialLinks.length > 0 && (
              <ul className={styles.socialList} aria-label="Social links">
                {socialLinks.map((link) => {
                  const Icon = platformIcons[link.platform]
                  if (!Icon) return null
                  return (
                    <li key={link.id ?? link.platform}>
                      <Link
                        className={styles.socialLink}
                        href={link.url}
                        aria-label={link.label || link.platform}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Icon />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <FooterColumn title="Explore" links={exploreLinks} />
          <FooterColumn title="Resources" links={resourceLinks} />

          <div className={styles.subscribeCol}>
            <h2 className={styles.heading} id="footer-subscribe">
              Newsletter
            </h2>
            <p className={styles.note}>
              Subscribe to receive our weekly feed of listings, tips, and market updates.
            </p>
            <NewsletterSubscribe />
          </div>
        </div>

        <div className={styles.rule} aria-hidden="true" />

        {/* Contact Strip */}
        {(email || phone) && (
          <div className={styles.contactStrip}>
            {email && (
              <div className={styles.contactItem}>
                <span className={styles.contactLabel}>Email</span>
                <a className={styles.contactValue} href={`mailto:${email}`}>
                  {email}
                </a>
              </div>
            )}
            {phone && phoneHref && (
              <div className={styles.contactItem}>
                <span className={styles.contactLabel}>Call</span>
                <a className={styles.contactValue} href={phoneHref}>
                  {phone}
                </a>
              </div>
            )}
          </div>
        )}

        {/* Bottom Bar */}
        <div className={styles.bottom}>
          <p>© {year} TNL Reale Estate. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  )
}
