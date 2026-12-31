import { FaqBrowser } from "@/components/faq-browser";
import { CtaBand } from "@/components/home/cta-band";
import { IconMail } from "@/components/icons";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { LinkButton, buttonClasses } from "@/components/ui/button";
import { Container, PageHero, Section } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { site } from "@/config/site";
import { allFaqs, faqGroups } from "@/content/faq";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "GrowX FAQ: Pricing, Safety, Auto Follow & Scheduler",
  description: `Answers to every common GrowX question: pricing and crypto payments, the ${TRIAL_DAYS}-day free trial, auto follow safety, scheduler, GrowX AI, analytics and privacy.`,
  path: "/faq",
  defaultImage: false,
  keywords: ["GrowX FAQ", "GrowX help", "GrowX pricing questions", "is GrowX safe", "GrowX free trial", "X auto follow FAQ", "Twitter growth tool FAQ"],
});

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }]),
          webPageLd({ path: "/faq", name: "GrowX FAQ", description: metadata.description as string, extra: dateModifiedFor("/faq") }),
          faqLd(allFaqs),
        ]}
      />
      <PageHero title="Frequently asked questions">
        <p>
          Everything about GrowX in one place: plans and payments, the {TRIAL_DAYS}-day free trial, auto follow and safety, the scheduler, GrowX AI,
          analytics and your data. Search below or jump to a topic.
        </p>
        <LastUpdated path="/faq" />
      </PageHero>
      <Section className="pt-10 sm:pt-14">
        <Container>
          <FaqBrowser groups={faqGroups} supportEmail={site.supportEmail} />
          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-3xl bg-tint p-7 sm:p-9 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-2xl font-extrabold">Still have a question?</h2>
              <p className="mt-2 text-text-2">Ask the developer directly. Include the email on your GrowX account for account and billing questions.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href={`mailto:${site.supportEmail}`} className={buttonClasses("primary")}>
                <IconMail size={18} /> Email support
              </a>
              <LinkButton href="/contact" variant="secondary">
                All support options
              </LinkButton>
            </div>
          </div>
        </Container>
      </Section>
      <CtaBand campaign="faq" />
    </>
  );
}
