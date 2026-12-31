"use client";

import { Button, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="track-edge flex flex-1 items-center">
      <Container className="py-16 sm:py-24">
        <h1 className="text-page font-extrabold">Something went wrong</h1>
        <p className="mt-4 max-w-xl text-lg text-text-2">This page could not be shown. Try again, and if it happens once more, please tell us.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button onClick={reset}>Try again</Button>
          <LinkButton href="/contact" variant="secondary">
            Get support
          </LinkButton>
        </div>
      </Container>
    </section>
  );
}
