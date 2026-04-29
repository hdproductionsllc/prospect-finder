import type { OutreachTone } from "./types";

export interface Banks {
  subjects: string[];
  openings: string[];
  bridges: string[];
  consequences: string[];
  body_cores: string[];
  benefits_lists: string[];
  ctas: string[];
  soft_closes: string[];
}

const SHARED_BENEFIT_BLOCKS = [
  `That typically improves:
- internal brand cohesion
- leadership credibility across platforms
- recruitment perception
- external trust signals (especially LinkedIn and bios)`,
  `Where this usually matters:
- LinkedIn consistency across the org
- recruitment perception, especially for senior hires
- internal brand cohesion across locations
- enterprise trust signals on bios and press`,
  `What typically gets better:
- leadership credibility across departments
- recruitment perception (the highest-impact one)
- LinkedIn and bio consistency
- the felt sense of "one company" across locations`,
];

const SHARED_BODY_CORES = [
  "Most organizations at your scale eventually standardize this into a unified headshot system so every employee-level touchpoint feels like a single, cohesive brand.",
  "Most {industry_short} firms at your size eventually standardize headshots so every employee-level touchpoint reflects a unified brand, rather than a patchwork of sessions across years.",
  "At your scale, most enterprise teams eventually consolidate to a single headshot standard so the visual layer matches the consistency you already have in your services.",
];

const SHARED_CTAS = [
  "Worth sharing a breakdown of how teams like yours usually standardize this?",
  "Open to a quick visual consistency audit?",
  "I can outline what standardization would look like specifically for {company} if useful.",
  "Happy to send a short breakdown if it would be helpful.",
  "If it's helpful, I can share a simple breakdown of how multi-location teams usually standardize this without disrupting operations.",
];

const SHARED_SOFT_CLOSES = [
  "No pressure, just thought it might be relevant given your scale.",
  "If it's already on the roadmap, please ignore.",
  "Either way, the observation stands on its own.",
  "If the timing is off, no problem.",
];

export const BANKS: Record<OutreachTone, Banks> = {
  diagnostic: {
    subjects: [
      "Quick observation on visual consistency",
      "Team imagery consistency across {company}",
      "Small visual alignment opportunity at {company}",
      "Noticed something on {company}'s team pages",
      "{company}'s leadership imagery, quick note",
      "Visual consistency across the {company} team",
    ],
    openings: [
      "I work with enterprise teams on visual consistency across employee and leadership headshots.",
      "I work with multi-location {industry_short} firms on standardizing employee and leadership headshot systems.",
      "Quick observation from reviewing your team and leadership pages this morning.",
      "I help {industry_short} organizations at your scale standardize headshots across locations and departments.",
    ],
    bridges: [
      "While reviewing your public-facing team and leadership pages, I noticed something I see often in multi-location organizations: {finding}.",
      "Across your team and leadership pages, {finding}, which is a common pattern in firms that have grown across locations or departments without a unified headshot standard.",
      "Looking through {company}'s leadership and team imagery, {finding}. That's typical of organizations that have layered in headshots over multiple sessions and years.",
      "On {company}'s team pages, {finding}. In multi-location {industry_short} firms, this is one of the most common visual signals we see.",
    ],
    consequences: [
      "This creates a subtle but important issue: your brand feels slightly fragmented at the people level, even if your services are highly consistent.",
      "The effect is small per photo, but in aggregate it makes the people layer of your brand read less unified than the rest of your firm.",
      "It's the kind of thing that doesn't show up in any one image, but compounds across your full team page and LinkedIn presence.",
    ],
    body_cores: SHARED_BODY_CORES,
    benefits_lists: SHARED_BENEFIT_BLOCKS,
    ctas: SHARED_CTAS,
    soft_closes: SHARED_SOFT_CLOSES,
  },
  direct: {
    subjects: [
      "Enterprise headshot standardization for {company}",
      "Headshot consistency across {company}'s offices",
      "{company} team imagery, quick intro",
      "Standardized headshots for {company}",
    ],
    openings: [
      "I work with enterprise {industry_short} teams on standardizing employee and leadership headshots across multi-location organizations.",
      "Quick intro: I help {industry_short} firms at your scale build a single, unified headshot standard across departments and offices.",
      "I run a corporate headshot studio focused on multi-location {industry_short} firms. {company} is the kind of organization I work with most.",
    ],
    bridges: [
      "Reason I'm reaching out: {finding}.",
      "What caught my attention on {company}'s team pages: {finding}.",
      "Looked through your leadership and team sections and {finding}.",
    ],
    consequences: [
      "It's a common pattern at your scale, and the kind of thing that's easier to fix in one consolidated pass than incrementally over years.",
      "It's not a dealbreaker, but at your size it tends to be the first signal of a brand that hasn't been reset in a while.",
    ],
    body_cores: SHARED_BODY_CORES,
    benefits_lists: SHARED_BENEFIT_BLOCKS,
    ctas: SHARED_CTAS,
    soft_closes: SHARED_SOFT_CLOSES,
  },
  specialist: {
    subjects: [
      "Enterprise headshot standardization question",
      "{industry_short} headshot consistency across locations",
      "Visual consistency pattern at {company}",
      "Multi-location {industry_short} headshot systems",
      "Specialist note for {company}",
    ],
    openings: [
      "I specialize in headshot standardization for multi-location {industry_short} firms, which is why {company} caught my attention.",
      "Most of my work is with {industry_short} organizations at your scale, so I notice patterns on team pages a generalist wouldn't.",
      "I work almost exclusively with multi-location {industry_short} firms on visual consistency systems for employee and leadership imagery.",
    ],
    bridges: [
      "On {company}'s team and leadership pages, {finding}. That's a pattern I see almost only in {industry_short} firms that have grown across locations or through hiring waves.",
      "{finding}. In your category, this usually traces back to two or three different photo sessions over a five to seven year stretch, with no unifying standard.",
      "{finding}. At your scale this almost always reflects organic growth across offices rather than any single decision, which makes it easier to address than it looks.",
    ],
    consequences: [
      "It's a structural issue more than a creative one, which is good news. It means a one-pass refresh plus a documented standard solves it cleanly.",
      "The fix isn't a redesign, it's a single unified session plus a written standard your future hires can be matched to.",
    ],
    body_cores: SHARED_BODY_CORES,
    benefits_lists: SHARED_BENEFIT_BLOCKS,
    ctas: SHARED_CTAS,
    soft_closes: SHARED_SOFT_CLOSES,
  },
};

export const TONE_DESCRIPTIONS: Record<OutreachTone, string> = {
  diagnostic: "Lead with observation. Includes the benefits list. Closest match to the gold-standard example.",
  direct: "Quick intro, what I do, brief observation, action. Shorter than the others.",
  specialist: "Industry pattern recognition. 'I see this in multi-location {industry} firms.' Positioning-led.",
};
