// What each preview page shows: the section as it installs, with its default
// content. Feature split is shown twice, once on each side.

import * as React from "react"

import { AnnouncementBar } from "../website-pack/announcement-bar"
import { ComparisonTable } from "../website-pack/comparison-table"
import { CtaBand } from "../website-pack/cta-band"
import { CustomerStory } from "../website-pack/customer-story"
import { Faq } from "../website-pack/faq"
import { FeatureGrid } from "../website-pack/feature-grid"
import { FeatureSplit } from "../website-pack/feature-split"
import { Footer } from "../website-pack/footer"
import { HeroProduct } from "../website-pack/hero-product"
import { HeroSignup } from "../website-pack/hero-signup"
import { HowItWorks } from "../website-pack/how-it-works"
import { LogoRow } from "../website-pack/logo-row"
import { Navbar } from "../website-pack/navbar"
import { Newsletter } from "../website-pack/newsletter"
import { PricingTable } from "../website-pack/pricing-table"
import { StatsRow } from "../website-pack/stats-row"
import { TestimonialQuote } from "../website-pack/testimonial-quote"
import { TestimonialWall } from "../website-pack/testimonial-wall"

const split = (
  <>
    <FeatureSplit />
    <FeatureSplit
      side="left"
      title="One calendar for every room"
      description="Each clinician and each room has a lane. A booking that would clash is refused before it is made, whoever takes it."
      points={[
        "Lanes for people and for rooms",
        "Phone bookings sit beside online ones",
        "Changes show for everyone at once",
      ]}
      figure={{ value: "0", label: "double bookings since the day you switch" }}
      link={{ label: "How shared calendars work", href: "#shared-calendars" }}
      visual="lanes"
    />
  </>
)

export const demos: Record<string, React.ReactNode> = {
  "navbar": <div className="min-h-[24rem] bg-background"><Navbar /></div>,
  "announcement-bar": <AnnouncementBar />,
  "hero-product": <HeroProduct />,
  "hero-signup": <HeroSignup />,
  "logo-row": <LogoRow />,
  "feature-grid": <FeatureGrid />,
  "feature-split": split,
  "how-it-works": <HowItWorks />,
  "stats-row": <StatsRow />,
  "comparison-table": <ComparisonTable />,
  "testimonial-quote": <TestimonialQuote />,
  "testimonial-wall": <TestimonialWall />,
  "customer-story": <CustomerStory />,
  "faq": <Faq />,
  "pricing-table": <PricingTable />,
  "cta-band": <CtaBand />,
  "newsletter": <Newsletter />,
  "footer": <Footer year={2026} />,
}

// The whole pack as one page, in the order a marketing site uses it. The
// second hero is left out: a page has one.
const pageOrder = [
  "announcement-bar", "navbar", "hero-product", "logo-row", "feature-grid",
  "feature-split", "how-it-works", "stats-row", "testimonial-quote",
  "comparison-table", "customer-story", "testimonial-wall", "pricing-table",
  "faq", "cta-band", "newsletter", "footer",
]

demos["all"] = (
  <>
    {pageOrder.map((slug) => (
      <React.Fragment key={slug}>{demos[slug]}</React.Fragment>
    ))}
  </>
)
