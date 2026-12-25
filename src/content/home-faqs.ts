import { BROWSERS, PRICES } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import { byCard } from "@/config/payment-copy";

/** The home page FAQ: shown by HomeView and marked up as FAQPage JSON-LD by the page (src/app/page.tsx). */
export const faqs = [
  { q: "What is GrowX?", a: `GrowX is an extension for ${BROWSERS} that brings the main X (Twitter) growth jobs into one place: smart auto follow, a post and thread scheduler, the GrowX AI writer, post analytics, an unfollower tracker, an AI Reply Assistant and cleanup tools.` },
  { q: "Is GrowX free?", a: `Yes. The free plan includes auto follow at the Slow pace (about 100 a day, free forever), core filters, scheduling (up to 10 posts waiting), analytics for your latest 30 posts, who followed back, your Growth Score, 7 days of follower history, fresh posts to reply to and the cleanup scan. You can try every Premium feature free for ${TRIAL_DAYS} days, with no credit card.` },
  { q: "Do I need to give GrowX my X password?", a: "No. GrowX works through the x.com session that is already signed in to your Chrome browser. It never asks for or stores your X password and does not use X OAuth." },
  { q: "Is it safe for my X account?", a: "No tool can promise zero risk; X makes its own decisions. GrowX is built to behave like a careful person: random delays, breaks, hourly and daily caps, optional active hours and warm-up, a posting cap, and an automatic slow-down or stop whenever X shows a warning." },
  { q: "How does the post scheduler work?", a: "Write a post or thread, add images, then post now, pick a time or add it to your queue slots. GrowX posts through your signed-in x.com tab in Chrome, so Chrome needs to be running at the scheduled time." },
  { q: "Where does GrowX AI run?", a: "On your own computer by default, using the AI model built into Chrome, with no API key. You can pick OpenAI with your own API key instead; then your request goes to OpenAI. Nothing is sent to GrowX either way. When no AI is available, the AI buttons fall back to templates." },
  { q: "Can I see who unfollowed me on Twitter?", a: "Yes. GrowX compares your full follower list once a day and shows who followed and who unfollowed you. The free plan keeps 7 days of history; Premium keeps the full history and adds one-click unfollow back." },
  { q: "How much is Premium?", a: `${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days (${PRICES.yearlySavingPct} less than 12 monthly payments) or ${PRICES.lifetime} lifetime (${PRICES.earlyBird} for the first ${PRICES.earlyBirdLimit} lifetime buyers). ${byCard("Plans are prepaid and never renew automatically.", "Pay by card (monthly and yearly renew until you cancel) or prepay in crypto (never renews).")} Start with the free ${TRIAL_DAYS}-day trial first.` },
];
