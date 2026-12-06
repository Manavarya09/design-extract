import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { photo } from "../../preview/photos"
import { FooterReveal, type FooterRevealProps } from "../footer-reveal"

// A photograph filling its box. The caption beside each one names the
// building, so the pictures carry no alt text.
function Plate({ name, small }: { name: string; small?: boolean }) {
  return <img src={photo(name, small)} alt="" className="size-full object-cover" loading="lazy" decoding="async" draggable={false} />
}

const link = "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function StudioFooter({ large = false }: { large?: boolean }) {
  return (
    <div className={large ? "grid grid-cols-4 gap-8 px-10 pt-9 text-lg" : "grid grid-cols-2 gap-x-6 gap-y-5 px-6 pt-7 text-sm sm:grid-cols-4"}>
      <div>
        <p className="text-muted-foreground">Studio</p>
        <p className="mt-2">14 Quay Street</p>
        <p>Bristol BS1 4DJ</p>
      </div>
      <div>
        <p className="text-muted-foreground">Work</p>
        <p className="mt-2"><a href="#projects" className={link}>Projects</a></p>
        <p><a href="#journal" className={link}>Journal</a></p>
      </div>
      <div>
        <p className="text-muted-foreground">Elsewhere</p>
        <p className="mt-2"><a href="#newsletter" className={link}>Newsletter</a></p>
        <p><a href="#prints" className={link}>Print shop</a></p>
      </div>
      <div>
        <p className="text-muted-foreground">New projects</p>
        <a
          href="#hello"
          className="mt-2 inline-flex h-10 items-center rounded-button bg-primary px-4 font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_80%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Write to us
        </a>
      </div>
    </div>
  )
}

export default function Demo({ thumb, ...props }: FooterRevealProps & { thumb?: boolean }) {
  const mark = React.useRef<HTMLDivElement>(null)
  // On a card the panel starts part of the way down, so the footer is already showing.
  React.useLayoutEffect(() => {
    const box = mark.current?.closest('[role="region"]')
    if (thumb && box) box.scrollTop = 150
  }, [thumb])

  if (thumb)
    return (
      <ScrollBox className="h-[630px]" label="A page lifting off its footer">
        <div ref={mark} />
        <FooterReveal {...props} revealHeight={Math.max(props.revealHeight ?? 440, 470)} footer={<StudioFooter large />}>
          <div className="px-10 pt-10 pb-12">
            <div className="grid h-[25rem] grid-cols-3 gap-5">
              {["sunset-field", "mountain-ridge", "surf-rocks"].map((name) => (
                <div key={name} className="overflow-hidden rounded-card border border-border">
                  <Plate name={name} small />
                </div>
              ))}
            </div>
            <p className="mt-9 text-[5rem] leading-none font-pack-display tracking-display">Shall we talk?</p>
          </div>
        </FooterReveal>
      </ScrollBox>
    )

  return (
    <ScrollBox className="h-[36rem]" label="Northlight Studio, the end of the page; scroll to uncover the footer">
      <FooterReveal {...props} footer={<StudioFooter />}>
        <div className="mx-auto max-w-5xl px-6 pt-12 pb-14">
          <p className="text-sm text-muted-foreground">Northlight Studio, selected work</p>
          <h2 className="mt-3 max-w-[16ch] text-display font-pack-display tracking-display text-balance">Buildings for slow afternoons</h2>
          <p className="mt-4 max-w-[52ch] text-body text-muted-foreground">
            Scroll to the end of this panel. The page lifts away and the footer is already there underneath it.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              { picture: "sunset-field", name: "Saltmarsh Library", place: "Norfolk, 2024" },
              { picture: "mountain-ridge", name: "Hollin Ridge cabins", place: "Cumbria, 2023" },
              { picture: "surf-rocks", name: "Tide Rooms", place: "Pembrokeshire, 2022" },
            ].map((work) => (
              <figure key={work.name}>
                <div className="aspect-[4/5] overflow-hidden rounded-card border border-border">
                  <Plate name={work.picture} />
                </div>
                <figcaption className="mt-3 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{work.name}</span>
                  <span className="text-muted-foreground">{work.place}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-14 max-w-[24ch] text-title font-pack-heading text-balance">
            We take on four projects a year. Two places are open for 2026.
          </p>
        </div>
      </FooterReveal>
    </ScrollBox>
  )
}
