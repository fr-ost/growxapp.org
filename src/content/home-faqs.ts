import { BROWSERS, GROWX_SAFE_ANSWER, PRICES } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import { byCard } from "@/config/payment-copy";

/** The home page FAQ: shown by HomeView and marked up as FAQPage JSON-LD by the page (src/app/page.tsx). */
export const faqs = [
  { q: "What is GrowX?", a: `GrowX is an extension for ${BROWSERS} that brings the main X (Twitter) growth jobs into one place: smart auto follow, a post and thread scheduler, the GrowX AI writer, post analytics, an unfollower tracker, an AI Reply Assistant and cleanup tools. Still comparing? See the [best Chrome extensions for Twitter](/blog/best-chrome-extensions-for-twitter), sorted by job.` },
  { q: "Is GrowX free?", a: `Yes. The free plan includes auto follow at the Slow pace (about 100 a day, free forever), core filters, scheduling (up to 10 posts waiting), analytics for your latest 30 posts, who followed back, your Growth Score, 7 days of follower history, fresh posts to reply to and the cleanup scan. You can try every Premium feature free for ${TRIAL_DAYS} days, with no credit card.` },
  { q: "Do I need to give GrowX my X password?", a: "No. GrowX works through the x.com session that is already signed in to your Chrome browser. It never asks for or stores your X password and does not use X OAuth." },
  { q: "Is it safe for my X account?", a: GROWX_SAFE_ANSWER },
  { q: "How does the post scheduler work?", a: "Write a post or thread, add images, then post now, pick a time or add it to your queue slots. On the free plan GrowX posts from your own Chrome, so Chrome needs to be running at the scheduled time. With Premium, X's own scheduler sends single posts, even when your computer is off. A simple [Twitter content calendar](/blog/twitter-content-calendar) helps you decide what goes in the queue." },
  { q: "Where does GrowX AI run?", a: "On your own computer by default, using the AI model built into Chrome, with no API key. You can pick OpenAI with your own API key instead; then your request goes to OpenAI. Nothing is sent to GrowX either way. When no AI is available, the AI buttons fall back to templates." },
  { q: "Can I see who unfollowed me on Twitter?", a: "Yes. GrowX compares your full follower list once a day and shows who followed and who unfollowed you. The free plan keeps 7 days of history; Premium keeps the full history and adds one-click unfollow back. You can also see your [top fans](/features/twitter-top-fans), the people who like and reply to you most." },
  { q: "How much is Premium?", a: `${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days (${PRICES.yearlySavingPct} less than 12 monthly payments) or ${PRICES.lifetime} lifetime. ${byCard("Plans are prepaid and never renew automatically.", "Pay by card (monthly and yearly renew until you cancel) or prepay in crypto (never renews).")} Start with the free ${TRIAL_DAYS}-day trial first.` },
];
