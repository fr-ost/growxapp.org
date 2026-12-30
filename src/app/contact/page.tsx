import { IconArrowRight, IconMail, IconSend } from "@/components/icons";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { stagger } from "@/components/motion/stagger";
import { Container, IconBubble, Notice, PageHero, Section } from "@/components/ui/primitives";
import { X_PROFILE_URL, site } from "@/config/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact and Support | GrowX for X (Twitter)",
  description: "Get help with GrowX, the X (Twitter) growth extension for Chrome: email support@growxapp.org or message the developer on Telegram for setup or billing.",
  path: "/contact",
  defaultImage: false,
  keywords: ["GrowX support", "GrowX contact", "X auto follow help"],
});

export default function ContactPage() {
  return (
    <>
      <JsonLd data={[breadcrumbLd([{ name: "Home", path: "/" }, { name: "Support", path: "/contact" }]), webPageLd({ path: "/contact", type: "ContactPage", name: "GrowX support and contact", description: "Email support or message the GrowX developer on Telegram.", about: false })]} />
      <PageHero eyebrow="Support" title={<>We&apos;re here to <span className="text-gradient">help.</span></>}>
        Questions, bug reports, feature requests or account help: reach the GrowX developer directly.
      </PageHero>
      <Section>
        <Container className="max-w-4xl space-y-8">
          <div data-spotlight-group="" className="grid gap-5 md:grid-cols-2">
            <a
              href={`mailto:${site.supportEmail}`}
              data-spotlight=""
              className="reveal lift group rounded-3xl border border-hairline bg-white p-6 shadow-hair sm:p-7"
              style={stagger(0)}
            >
              <IconBubble className="h-14 w-14 rounded-2xl">
                <IconMail size={26} />
              </IconBubble>
              <h2 className="mt-4 text-xl font-bold">Email support</h2>
              <p className="mt-1 text-text-2">Best for account, trial and billing questions. Include the email address on your account.</p>
              <span className="mt-3 inline-flex items-center gap-1.5 break-all font-semibold text-accent-ink group-hover:underline">
                {site.supportEmail} <IconArrowRight size={16} className="nudge shrink-0" />
              </span>
            </a>
            {site.telegram.map((t, i) => (
              <a
                key={t.href}
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                data-spotlight=""
                className="reveal lift group rounded-3xl border border-hairline bg-white p-6 shadow-hair sm:p-7"
                style={stagger((i + 1) % 2)}
              >
                <IconBubble className="h-14 w-14 rounded-2xl">
                  <IconSend size={24} />
                </IconBubble>
                <h2 className="mt-4 text-xl font-bold">Telegram · {t.label}</h2>
                <p className="mt-1 text-text-2">Quick questions and feature requests, straight to the developer.</p>
                <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-accent-ink group-hover:underline">
                  Open chat <IconArrowRight size={16} className="nudge" />
                </span>
              </a>
            ))}
          </div>
          {X_PROFILE_URL ? (
            <p className="reveal text-text-2">
              GrowX is on X too: follow{" "}
              <a href={X_PROFILE_URL} target="_blank" rel="me noopener" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                {site.profiles.x}
              </a>
              . For help with your account or a payment, please use email, so we can find your account.
            </p>
          ) : null}
          <div className="reveal">
            <Notice tone="info" title="Account deletion">
              To delete your account and its data for good, email us from the address on your account. Payment records stay for accounting, without
              your email address.{" "}
              <a href="/privacy#delete-account" className="font-semibold underline underline-offset-4">
                What we delete and what we keep
              </a>
            </Notice>
          </div>
        </Container>
      </Section>
    </>
  );
}
