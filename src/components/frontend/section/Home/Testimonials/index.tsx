'use client'

import { gsap } from 'gsap'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import ClientAvatar from '@/components/frontend/ui/ClientAvatar'
import Eyebrow from '@/components/frontend/ui/Eyebrow'
import { ChevronIcon, QuoteMarkIcon, StarFilledIcon, StarOutlineIcon } from '@/icons'

import Container from '@/components/frontend/layout/Container'
import styles from './index.module.css'
import Title from '@/components/frontend/ui/Title'

export type TestimonialItem = {
  clientName: string
  id: number
  propertyTitle: string | null
  rating: number | null
  reviewText: string
}

type Props = {
  testimonials: TestimonialItem[]
  totalCount: number
}

type Direction = -1 | 1

const MIN_QUOTE_FONT_REM = 1.0625
const MAX_QUOTE_FONT_REM = 1.55
const SHORT_QUOTE_LENGTH = 70
const LONG_QUOTE_LENGTH = 260

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function clampRating(rating: number | null) {
  if (typeof rating !== 'number' || Number.isNaN(rating)) return null
  return Math.min(5, Math.max(1, rating))
}

function formatCount(count: number) {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(count >= 10_000_000 ? 0 : 1).replace('.0', '')}m+`
  }

  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(count >= 10_000 ? 0 : 1).replace('.0', '')}k+`
  }

  return `${Math.max(count, 1)}+`
}

function getQuoteFontSize(reviewText: string) {
  const normalizedLength = reviewText.trim().replace(/\s+/g, ' ').length
  const rawLengthRatio = Math.min(
    1,
    Math.max(0, (normalizedLength - SHORT_QUOTE_LENGTH) / (LONG_QUOTE_LENGTH - SHORT_QUOTE_LENGTH)),
  )
  const lengthRatio = Math.sqrt(rawLengthRatio)
  const fontSize = MAX_QUOTE_FONT_REM - (MAX_QUOTE_FONT_REM - MIN_QUOTE_FONT_REM) * lengthRatio

  return `${fontSize.toFixed(3)}rem`
}

function RatingStars({ rating }: { rating: number | null }) {
  const normalized = clampRating(rating)
  if (!normalized) return null

  return (
    <span
      className={styles.stars}
      aria-label={`${normalized.toFixed(1)} out of 5 rating`}
      role="img"
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <span className={styles.starSlot} data-testimonial-star key={index}>
          {index < Math.round(normalized) ? (
            <StarFilledIcon className={styles.starFilled} />
          ) : (
            <StarOutlineIcon className={styles.starOutline} />
          )}
        </span>
      ))}
    </span>
  )
}

export default function Testimonials({ testimonials, totalCount }: Props) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const activeTestimonial = testimonials[activeIndex]
  const animationRef = useRef<gsap.core.Timeline | null>(null)
  const clientRef = useRef<HTMLDivElement>(null)
  const quoteRef = useRef<HTMLQuoteElement>(null)
  const quoteMarkRef = useRef<HTMLSpanElement>(null)
  const isAnimatingRef = useRef(false)

  const averageRating = useMemo(() => {
    const ratings = testimonials
      .map((testimonial) => clampRating(testimonial.rating))
      .filter((rating): rating is number => typeof rating === 'number')

    if (ratings.length === 0) return null

    return ratings.reduce((total, rating) => total + rating, 0) / ratings.length
  }, [testimonials])

  const hasMultipleTestimonials = testimonials.length > 1
  const ratingText = averageRating
    ? averageRating.toFixed(Number.isInteger(averageRating) ? 1 : 2)
    : 'Featured'
  const quoteStyle = useMemo(
    () =>
      ({
        '--testimonial-quote-size': getQuoteFontSize(activeTestimonial?.reviewText ?? ''),
      }) as CSSProperties & Record<'--testimonial-quote-size', string>,
    [activeTestimonial?.reviewText],
  )

  useEffect(() => {
    return () => {
      animationRef.current?.kill()
    }
  }, [])

  const animateToIndex = useCallback(
    (nextIndex: number, direction: Direction) => {
      if (!hasMultipleTestimonials || isAnimatingRef.current) return

      const client = clientRef.current
      const quote = quoteRef.current
      const quoteMark = quoteMarkRef.current
      if (!client || !quote || !quoteMark || prefersReducedMotion()) {
        setActiveIndex(nextIndex)
        return
      }

      isAnimatingRef.current = true
      setIsAnimating(true)
      animationRef.current?.kill()

      const exitX = direction * -24
      const enterX = direction * 24
      const quoteMarkShift = direction * 6
      const starTargets = () =>
        clientRef.current
          ? Array.from(clientRef.current.querySelectorAll('[data-testimonial-star]'))
          : []
      const finishAnimation = () => {
        isAnimatingRef.current = false
        setIsAnimating(false)
        animationRef.current = null
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          setActiveIndex(nextIndex)

          requestAnimationFrame(() => {
            const nextClient = clientRef.current
            const nextQuote = quoteRef.current
            const nextQuoteMark = quoteMarkRef.current

            if (!nextClient || !nextQuote || !nextQuoteMark) {
              finishAnimation()
              return
            }

            const nextStars = starTargets()
            const enterTl = gsap.timeline({
              defaults: { ease: 'power3.out' },
              onComplete: () => {
                gsap.set([nextClient, nextQuote, nextQuoteMark], {
                  clearProps: 'transform,opacity,visibility,filter',
                })
                finishAnimation()
              },
            })

            animationRef.current = enterTl

            gsap.set(nextQuote, {
              autoAlpha: 0,
              filter: 'blur(8px)',
              x: enterX,
              y: -8,
            })
            gsap.set(nextClient, {
              autoAlpha: 0,
              scale: 0.98,
              x: enterX * 0.45,
            })
            gsap.set(nextQuoteMark, {
              autoAlpha: 0.5,
              force3D: true,
              scale: 0.96,
              transformOrigin: '50% 50%',
              x: quoteMarkShift,
            })
            gsap.set(nextStars, {
              autoAlpha: 0,
              scale: 0.72,
              y: 3,
            })

            enterTl
              .to(
                nextQuote,
                {
                  autoAlpha: 1,
                  duration: 0.34,
                  filter: 'blur(0px)',
                  x: 0,
                  y: 0,
                },
                0,
              )
              .to(
                nextClient,
                {
                  autoAlpha: 1,
                  duration: 0.3,
                  scale: 1,
                  x: 0,
                },
                0.04,
              )
              .to(
                nextQuoteMark,
                {
                  autoAlpha: 1,
                  duration: 0.52,
                  ease: 'power2.out',
                  force3D: true,
                  scale: 1,
                  x: 0,
                },
                0,
              )
              .to(
                nextStars,
                {
                  autoAlpha: 1,
                  duration: 0.2,
                  scale: 1,
                  stagger: 0.045,
                  y: 0,
                },
                0.16,
              )
          })
        },
      })

      animationRef.current = tl

      tl.to(
        quote,
        {
          autoAlpha: 0,
          duration: 0.18,
          filter: 'blur(8px)',
          x: exitX,
          y: 8,
        },
        0,
      )
        .to(
          client,
          {
            autoAlpha: 0,
            duration: 0.16,
            scale: 0.96,
            x: exitX * 0.45,
          },
          0.02,
        )
        .to(
          quoteMark,
          {
            autoAlpha: 0.5,
            duration: 0.26,
            ease: 'power2.out',
            force3D: true,
            scale: 0.96,
            x: -quoteMarkShift,
          },
          0,
        )
    },
    [hasMultipleTestimonials],
  )

  const goToPrevious = () => {
    const nextIndex = activeIndex === 0 ? testimonials.length - 1 : activeIndex - 1
    animateToIndex(nextIndex, -1)
  }

  const goToNext = () => {
    const nextIndex = activeIndex === testimonials.length - 1 ? 0 : activeIndex + 1
    animateToIndex(nextIndex, 1)
  }

  if (!activeTestimonial) return null

  return (
    <section className={styles.section} aria-labelledby="testimonials-heading">
      <Container>
        <div className={styles.layout}>
          <div className={styles.summary}>
            <Title
              title="What our customers are saying"
              eyebrow="Client stories"
              subtitle="Real feedback from buyers, sellers, and families who trusted us with their next move in St. John's."
              align="left"
            />
            <div className={styles.metrics} aria-label="Client feedback summary">
              <div className={styles.metric}>
                <strong>{formatCount(totalCount || testimonials.length)}</strong>
                <span>Happy clients</span>
              </div>

              <div className={styles.metric}>
                <strong
                  aria-label={
                    averageRating ? `${ratingText} out of 5 overall rating` : 'Featured rating'
                  }
                  className={styles.ratingValue}
                >
                  {ratingText}
                  {averageRating ? <StarFilledIcon className={styles.ratingStar} /> : null}
                </strong>
                <span>Overall rating</span>
              </div>
            </div>
          </div>

          <article className={styles.testimonial} aria-live="polite">
            <div className={styles.testimonialHeader}>
              <div className={styles.client} ref={clientRef}>
                <ClientAvatar
                  className={styles.clientAvatar}
                  name={activeTestimonial.clientName}
                  size="lg"
                />
                <div className={styles.clientText}>
                  <h3>{activeTestimonial.clientName}</h3>
                  <RatingStars rating={activeTestimonial.rating} />
                </div>
              </div>

              <span className={styles.quoteMark} aria-hidden="true" ref={quoteMarkRef}>
                <QuoteMarkIcon className={styles.quoteIcon} />
              </span>
            </div>

            <blockquote className={styles.quote} ref={quoteRef} style={quoteStyle}>
              <p>{activeTestimonial.reviewText}</p>
            </blockquote>

            <div className={styles.footer}>
              <div className={styles.controls}>
                <button
                  aria-label="Show previous testimonial"
                  className={styles.control}
                  disabled={!hasMultipleTestimonials || isAnimating}
                  onClick={goToPrevious}
                  type="button"
                >
                  <ChevronIcon className={styles.previousIcon} size={18} />
                </button>

                <button
                  aria-label="Show next testimonial"
                  className={styles.control}
                  disabled={!hasMultipleTestimonials || isAnimating}
                  onClick={goToNext}
                  type="button"
                >
                  <ChevronIcon className={styles.nextIcon} size={18} />
                </button>
              </div>
            </div>
          </article>
        </div>
      </Container>
    </section>
  )
}
