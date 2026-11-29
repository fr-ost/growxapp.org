import Link from "next/link";
import { ToolPage } from "@/components/tools/tool-page";
import { UsernameGenerator } from "@/components/tools/username-generator";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tools/twitter-username-generator";

export const metadata = pageMetadata({
  title: "Twitter Username Generator: X Handle Ideas",
  description: "Free Twitter username generator: get X handle ideas from your name and niche, checked for length and characters in your browser. Then look them up on X.",
  path: PATH,
  defaultImage: false,
  keywords: ["Twitter username generator", "X username ideas", "Twitter handle generator", "X handle ideas", "username ideas for Twitter", "good Twitter usernames"],
});

const faqs = [
  { q: "Does this tool check if a username is available?", a: "No. It only checks length and characters on your computer. Whether a username is free, only X can tell, so look each idea up on X before you decide." },
  { q: "What does the tool check?", a: "That an idea has 4 to 15 characters and uses only letters, numbers and underscores. Accents, spaces, dots and dashes are removed from your name before ideas are built." },
  { q: "What makes a good X username?", a: "Short, easy to say and spell, and close to your name or brand. It should still make sense if your topic changes, so a name-based handle often ages better than a niche word." },
  { q: "Can I change my username later?", a: "X lets you change it in your account settings. Mentions and links that use the old name may stop pointing to you, so it is best to pick a name you can keep." },
  { q: "Is anything I type saved?", a: "No. The generator runs in your browser. Nothing you type is stored or sent anywhere." },
];

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Twitter username generator"
      title={
        <>
          Twitter username <span className="text-gradient">generator</span>
        </>
      }
      lead="This free Twitter username generator builds X handle ideas from your name and a few niche words, and checks each one for length (4 to 15 characters) and characters (letters, numbers and underscores) in your browser. It cannot see whether a name is taken: look up your favorites on X before you decide."
      tool={<UsernameGenerator />}
      faqs={faqs}
      cta={{
        title: "A good name deserves a growing account.",
        body: "GrowX brings the right people to your new profile with auto follow, and helps you post steadily with a scheduler and an on-device AI writer. Free to start, with a 14-day Premium trial and no card.",
      }}
    >
      <h2 className="h-rule">What makes a good X username</h2>
      <ul>
        <li>
          <strong>Short and easy to say.</strong> People type it when they mention you, so fewer characters and no tricky spelling help.
        </li>
        <li>
          <strong>Close to your name or brand.</strong> Your display name and username should clearly belong together.
        </li>
        <li>
          <strong>Few numbers and underscores.</strong> One underscore can help readability; strings of digits make a handle look random.
        </li>
        <li>
          <strong>Room to grow.</strong> A niche word is clear today but can feel narrow later. Name-based handles age well.
        </li>
      </ul>
      <h2 className="h-rule">What this tool checks, and what it cannot</h2>
      <p>
        Every idea has 4 to 15 characters and uses only letters, numbers and underscores. That is all the tool checks. It cannot see which names are already taken, and X
        has the final word on its own rules, so open an idea on X before you settle on it.
      </p>
      <h2 className="h-rule">After you pick a name</h2>
      <p>
        Write a bio that says what you do with the free <Link href="/tools/twitter-bio-generator">bio generator</Link>, then score your whole profile with the{" "}
        <Link href="/tools/x-profile-checker">X profile checker</Link>. Read <Link href="/blog/personal-branding-on-twitter">personal branding on Twitter</Link> for
        how the name, photo and bio work together. If you will use GrowX, note that an X username linked to your GrowX account is permanent, so link your final name;
        see <Link href="/features/manage-multiple-x-accounts">managing multiple X accounts</Link>.
      </p>
    </ToolPage>
  );
}
