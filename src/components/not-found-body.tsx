"use client";

/* The 404 content. A prop-less client component, because Next.js embeds the not-found tree in every page's RSC payload. */
import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";

const popular = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/tools", label: "Free tools" },
  { href: "/blog", label: "Blog" },
];

export function NotFoundBody() {
  return (
    <section className="track-edge flex flex-1 items-center">
      <Container className="py-16 sm:py-24">
        <p className="font-display text-[clamp(6.5rem,20vw,13rem)] font-extrabold leading-[0.78] tracking-[-0.05em] text-accent">404</p>
        <h1 className="mt-9 text-page font-extrabold">This page doesn&apos;t exist</h1>
        <p className="mt-4 text-lg text-text-2">It may have moved, or the link is mistyped.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/">Back to home</LinkButton>
          <LinkButton href="/contact" variant="secondary">
            Get support
          </LinkButton>
        </div>
        <nav aria-label="Popular pages" className="mt-10">
          <ul className="flex flex-wrap gap-x-7 gap-y-3">
            {popular.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-link">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
