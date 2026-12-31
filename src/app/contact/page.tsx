import { IconMail, IconSend } from "@/components/icons";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { Container, PageHero, Section } from "@/components/ui/primitives";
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
      <PageHero title="We&apos;re here to help.">
        Questions, bug reports, feature requests or account help: reach the GrowX developer directly.
      </PageHero>
      <Section>
        <Container>
          <div className="grid gap-5 md:grid-cols-2">
            <a href={`mailto:${site.supportEmail}`} className="on-ink group flex flex-col rounded-3xl bg-accent p-7 text-white sm:p-8">
              <IconMail size={30} />
              <h2 className="mt-7 text-2xl font-extrabold">Email support</h2>
              <p className="mt-2 leading-relaxed">Best for account, trial and billing questions. Include the email address on your account.</p>
              <span className="mt-auto break-all pt-6 text-lg font-bold underline decoration-white/50 underline-offset-4 group-hover:decoration-white">{site.supportEmail}</span>
            </a>
            {site.telegram.map((t) => (
              <a key={t.href} href={t.href} target="_blank" rel="noopener noreferrer" className="group flex flex-col rounded-3xl border border-hairline-strong bg-white p-7 hover:border-text sm:p-8">
                <IconSend size={28} className="text-accent" />
                <h2 className="mt-7 text-2xl font-extrabold">Telegram: {t.label}</h2>
                <p className="mt-2 leading-relaxed text-text-2">Quick questions and feature requests, straight to the developer.</p>
                <span className="mt-auto pt-6 text-lg font-bold text-accent-ink underline decoration-accent/35 underline-offset-4 group-hover:decoration-accent">Open chat</span>
              </a>
            ))}
          </div>
          <div className="mt-12 grid gap-x-5 gap-y-9 md:grid-cols-2">
            {X_PROFILE_URL ? (
              <section className="border-t-[3px] border-accent pt-4">
                <h2 className="font-sans text-lg font-bold tracking-normal">GrowX on X</h2>
                <p className="mt-2 leading-relaxed text-text-2">
                  GrowX is on X too: follow{" "}
                  <a href={X_PROFILE_URL} target="_blank" rel="me noopener" className="text-link">
                    {site.profiles.x}
                  </a>
                  . For help with your account or a payment, please use email, so we can find your account.
                </p>
              </section>
            ) : null}
            <section className="border-t-[3px] border-accent pt-4">
              <h2 className="font-sans text-lg font-bold tracking-normal">Account deletion</h2>
              <p className="mt-2 leading-relaxed text-text-2">
                To delete your account and its data for good, email us from the address on your account. Payment records stay for accounting, without
                your email address.{" "}
                <a href="/privacy#delete-account" className="text-link">
                  What we delete and what we keep
                </a>
              </p>
            </section>
          </div>
        </Container>
      </Section>
    </>
  );
}
