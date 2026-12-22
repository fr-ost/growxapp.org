/**
 * The 52 post templates from the GrowX extension (shared/templates.js, version 2.6.4), shown on /tools/tweet-templates.
 * The extension also has them in 21 more languages (i18n/templates/*.json); the website shows the English ones.
 * {placeholders} are filled in by the user; a line with just "---" starts the next post of a thread.
 */
export const TEMPLATE_CATEGORIES = [
  {
    id: "hooks",
    name: "Hooks",
    hint: "First lines that stop the scroll",
  },
  {
    id: "threads",
    name: "Threads",
    hint: "Multi-post formats",
  },
  {
    id: "lists",
    name: "Lists",
    hint: "Easy to read, easy to save",
  },
  {
    id: "stories",
    name: "Stories",
    hint: "Personal and relatable",
  },
  {
    id: "lessons",
    name: "Lessons",
    hint: "What you learned",
  },
  {
    id: "questions",
    name: "Questions",
    hint: "Start a conversation",
  },
  {
    id: "bip",
    name: "Build in public",
    hint: "Progress, numbers, wins",
  },
  {
    id: "tips",
    name: "Tips",
    hint: "Quick value",
  },
  {
    id: "launch",
    name: "Announcements",
    hint: "Launches and news",
  },
  {
    id: "plugs",
    name: "Plugs",
    hint: "A call to action under a post that took off",
  },
  {
    id: "replies",
    name: "Replies",
    hint: "Thoughtful reply starters",
  },
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]["id"];

export interface TweetTemplate {
  id: string;
  cat: TemplateCategory;
  title: string;
  text: string;
}

export const TWEET_TEMPLATES: TweetTemplate[] = [
  { id: "t1", cat: "hooks", title: "The unpopular opinion", text: "Probably not a popular view: {opinion}.\n\n{reason}" },
  { id: "t2", cat: "hooks", title: "I wish I knew", text: "Nobody told me this when I started with {topic}:\n\n{insight}" },
  { id: "t3", cat: "hooks", title: "Stop doing this", text: "If you still {mistake}, try {better} instead.\n\n{what_changes}" },
  { id: "t4", cat: "hooks", title: "The boring part", text: "The boring part of {topic} that decides everything:\n\n{truth}" },
  { id: "t5", cat: "hooks", title: "From X to Y", text: "{timeframe} ago: {before}\nToday: {after}\n\nWhat made the difference: {change}" },
  { id: "t6", cat: "hooks", title: "Beginners vs. pros", text: "Beginners {common}.\n\nPeople who've done {topic} for years {different}." },
  { id: "t7", cat: "hooks", title: "Steal this", text: "My exact {thing} for {result}. Copy it:\n\n{content}" },
  { id: "t8", cat: "hooks", title: "Hard truth", text: "It took me far too long to accept this about {topic}: {truth}" },
  {
    id: "t9",
    cat: "threads",
    title: "How I did it (step by step)",
    text: "How I {result} in {timeframe}, step by step:\n---\nStep 1: {step1}\n---\nStep 2: {step2}\n---\nStep 3: {step3}\n---\nStep 4: {step4}\n---\nIf I had to start over, I'd begin with {first_step}.",
  },
  {
    id: "t10",
    cat: "threads",
    title: "Mistakes I made",
    text: "{number} mistakes I made with {topic}, so you can skip them:\n---\n1. {mistake1}\n\nWhat I do now: {fix1}\n---\n2. {mistake2}\n\nWhat I do now: {fix2}\n---\n3. {mistake3}\n\nWhat I do now: {fix3}\n---\nThe most expensive one was {worst}.",
  },
  {
    id: "t11",
    cat: "threads",
    title: "Tools I use",
    text: "The {number} tools I really use for {topic}, and what for:\n---\n{tool1}: {why1}\n---\n{tool2}: {why2}\n---\n{tool3}: {why3}\n---\nWhat I stopped paying for: {tool4}",
  },
  {
    id: "t12",
    cat: "threads",
    title: "Breakdown of a success",
    text: "How {name} went from {before} to {after}, as far as I can tell:\n---\n{point1}\n---\n{point2}\n---\n{point3}\n---\nWhat I'm taking from it: {lesson}",
  },
  {
    id: "t13",
    cat: "threads",
    title: "Beginner's guide",
    text: "{topic} for complete beginners, in plain words:\n---\nWhat it is: {what}\n---\nWhy you'd bother: {why}\n---\nWhere to start today: {start}\n---\nThe mistake almost everyone makes first: {mistake}",
  },
  {
    id: "t14",
    cat: "threads",
    title: "Myths vs. facts",
    text: "{number} things people get wrong about {topic}:\n---\n\"{myth1}\"\n\nActually: {fact1}\n---\n\"{myth2}\"\n\nActually: {fact2}\n---\n\"{myth3}\"\n\nActually: {fact3}",
  },
  {
    id: "t15",
    cat: "lists",
    title: "Numbered list",
    text: "{number} {things} that {benefit}:\n\n1. {item1}\n2. {item2}\n3. {item3}\n4. {item4}\n5. {item5}",
  },
  { id: "t16", cat: "lists", title: "Do / don't", text: "{topic}:\n\n✅ {do1}\n✅ {do2}\n✅ {do3}\n\n❌ {dont1}\n❌ {dont2}\n❌ {dont3}" },
  { id: "t17", cat: "lists", title: "Before you start", text: "Before you {action}, ask yourself:\n\n- {question1}\n- {question2}\n- {question3}" },
  {
    id: "t18",
    cat: "lists",
    title: "Rules I follow",
    text: "My rules for {topic}:\n\n1. {rule1}\n2. {rule2}\n3. {rule3}\n\nI break number {which} about once a week.",
  },
  {
    id: "t19",
    cat: "lists",
    title: "Free resources",
    text: "Free, and better than most paid courses on {topic}:\n\n1. {resource1}\n2. {resource2}\n3. {resource3}",
  },
  { id: "t20", cat: "stories", title: "The turning point", text: "{timeframe} ago {low_point}.\n\nThen {turning_point}.\n\nToday {result}." },
  { id: "t21", cat: "stories", title: "A small win", text: "Small win today: {win}.\n\nDoesn't look like much, but {why_it_matters}." },
  {
    id: "t22",
    cat: "stories",
    title: "What I'd tell my younger self",
    text: "If I could text myself {timeframe} ago about {topic}, I'd only write: {advice}",
  },
  { id: "t23", cat: "stories", title: "Honest moment", text: "Honest moment: {confession}.\n\nIs it just me?" },
  {
    id: "t24",
    cat: "lessons",
    title: "Lessons from years of it",
    text: "{number} years of {topic} in four lines:\n\n- {line1}\n- {line2}\n- {line3}\n- {line4}",
  },
  { id: "t25", cat: "lessons", title: "One sentence", text: "{topic} in one sentence:\n\n{sentence}" },
  { id: "t26", cat: "lessons", title: "The one thing", text: "If you only do one thing for {topic}, do this: {answer}" },
  { id: "t27", cat: "lessons", title: "I was wrong", text: "I used to think {old_belief}.\n\nThen {what_happened}. Now I think {new_belief}." },
  { id: "t28", cat: "questions", title: "This or that", text: "{option_a} or {option_b}?\n\nOne word. No \"it depends\"." },
  { id: "t29", cat: "questions", title: "The best advice", text: "Best advice you ever got about {topic}?\n\nMine: {your_answer}" },
  { id: "t30", cat: "questions", title: "Finish the sentence", text: "Finish the sentence:\n\nThe most annoying thing about {topic} is ___" },
  { id: "t31", cat: "questions", title: "What are you working on", text: "What are you working on this week?\n\nI'm on {project}." },
  { id: "t32", cat: "questions", title: "What people get wrong", text: "What do most people get wrong about {topic}?\n\nI'll start: {your_take}" },
  {
    id: "t33",
    cat: "bip",
    title: "Weekly update",
    text: "Week {week} of building {project}:\n\n- {number1}\n- {number2}\n- Shipped: {shipped}\n- Stuck on: {struggle}\n\nNext week: {next}",
  },
  { id: "t34", cat: "bip", title: "Milestone", text: "{project} just hit {milestone}.\n\n{timeframe} ago it was {before}. Thank you, {people}." },
  {
    id: "t35",
    cat: "bip",
    title: "The real numbers",
    text: "{project}, the real numbers for {period}:\n\n- Users: {users}\n- Revenue: {revenue}\n- Hours: {hours}\n\nWhat I'd do differently: {lesson}",
  },
  { id: "t36", cat: "bip", title: "Feature shipped", text: "New in {project}: {feature}.\n\nPeople kept asking for it because {reason}.\n\n{link}" },
  { id: "t37", cat: "tips", title: "Quick tip", text: "Quick one for {topic}: {tip}\n\nTakes two minutes." },
  { id: "t38", cat: "tips", title: "How to (3 steps)", text: "How to {result}:\n\n1. {step1}\n2. {step2}\n3. {step3}" },
  { id: "t39", cat: "tips", title: "Underrated", text: "Underrated for {topic}: {answer}.\n\n{why}" },
  { id: "t40", cat: "tips", title: "Shortcut", text: "{task} used to take me {old_time}. Now it's {new_time}.\n\nThe trick: {trick}" },
  { id: "t41", cat: "launch", title: "Launch", text: "{product} is live today.\n\nIt's for {audience} who want to {benefit}.\n\n{link}" },
  {
    id: "t42",
    cat: "launch",
    title: "Coming soon",
    text: "I've spent {timeframe} on something for {audience}. It's almost ready.\n\nWant to try it first? Reply \"me\".",
  },
  {
    id: "t43",
    cat: "launch",
    title: "Giveaway",
    text: "Giving away {prize} to {number} people.\n\nTo enter:\n1. Follow me\n2. Repost this\n3. Reply with {answer}\n\nI'll pick the winners on {date}.",
  },
  { id: "t44", cat: "plugs", title: "Follow for more", text: "I write about {topic} most days. Follow along if that's useful." },
  { id: "t45", cat: "plugs", title: "Newsletter", text: "I go deeper on {topic} in my free newsletter: {link}" },
  { id: "t46", cat: "plugs", title: "Product", text: "I built {product} because {reason}. It's here if you need it: {link}" },
  { id: "t47", cat: "plugs", title: "Repost", text: "If this helped, repost the first post so someone else finds it." },
  { id: "t48", cat: "replies", title: "Add a point", text: "The part that usually gets skipped: {addition}" },
  { id: "t49", cat: "replies", title: "Share an experience", text: "Same here with {experience}. {what_happened}" },
  { id: "t50", cat: "replies", title: "Ask a follow-up", text: "How did you {question}? That's where I always get stuck" },
  { id: "t51", cat: "replies", title: "The other way around", text: "I've seen it go the other way with {case}. {what_happened}" },
  { id: "t52", cat: "replies", title: "What stuck with me", text: "Taking this one with me: {key_point}" },
];

/** Placeholder names in a template, in order, once each. */
export function templateFields(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\{([a-z0-9_]+)\}/gi)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

/** Fill what is given; leave the rest as {name} so it is easy to spot. */
export function fillTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{([a-z0-9_]+)\}/gi, (all, k: string) => (vars[k]?.trim() ? vars[k] : all));
}

/** "low_point" -> "Low point", "step1" -> "Step 1". */
export const fieldLabel = (name: string) =>
  name
    .replace(/_/g, " ")
    .replace(/(\D)(\d)$/, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
