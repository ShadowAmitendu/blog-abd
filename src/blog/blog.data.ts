export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  tag: string;
  tagClass: string;
  excerpt: string;
  body: string[];
  readTime?: string;
  authorName?: string;
  authorAvatar?: string;
  coverImage?: string;
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'designing-calm-interfaces',
    title: 'Designing calm interfaces',
    date: 'May 09, 2026',
    tag: 'UX',
    tagClass: 'border-amber-400/40 text-amber-200 bg-amber-500/10',
    excerpt: 'Notes on quiet UI, pacing, and attention.',
    readTime: '4 min read',
    authorName: 'Amitendu',
    authorAvatar: 'https://i.pravatar.cc/150?u=amitendu',
    coverImage: 'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop',
    body: [
      'Calm interfaces reduce cognitive load by removing unnecessary motion and noise.',
      'I focus on spacing, predictable layout, and restrained color so attention lands where it should.',
      'When the interface is quiet, the content does the talking and the reader stays longer.',
    ],
  },
  {
    slug: 'notes-on-typography-systems',
    title: 'Notes on typography systems',
    date: 'Apr 21, 2026',
    tag: 'Design',
    tagClass: 'border-sky-400/40 text-sky-200 bg-sky-500/10',
    excerpt: 'Building a type scale that stays readable across contexts.',
    body: [
      'A typography system is a set of decisions that keeps visual rhythm consistent.',
      'I start with a base size and line height, then map the hierarchy to the real content.',
      'Small, intentional adjustments beat large jumps in scale.',
    ],
  },
  {
    slug: 'the-ritual-of-shipping-weekly',
    title: 'The ritual of shipping weekly',
    date: 'Apr 02, 2026',
    tag: 'Process',
    tagClass: 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10',
    excerpt: 'A lightweight cadence for progress without burnout.',
    body: [
      'Weekly shipping forces clarity and helps me choose what really matters.',
      'I keep a small scope, measure the outcome, and record the lesson.',
      'Over time, the ritual becomes a quiet engine for momentum.',
    ],
  },
  {
    slug: 'building-ui-with-restraint',
    title: 'Building UI with restraint',
    date: 'Mar 18, 2026',
    tag: 'Craft',
    tagClass: 'border-rose-400/40 text-rose-200 bg-rose-500/10',
    excerpt: 'Why fewer decisions often create stronger interfaces.',
    body: [
      'Restraint keeps a design system coherent and helps new features fit naturally.',
      'I prefer to reuse patterns before inventing new ones.',
      'When everything is special, nothing is special.',
    ],
  },
  {
    slug: 'making-space-for-thinking',
    title: 'Making space for thinking',
    date: 'Feb 27, 2026',
    tag: 'Mindset',
    tagClass: 'border-violet-400/40 text-violet-200 bg-violet-500/10',
    excerpt: 'A small routine for clarity when the work piles up.',
    body: [
      'I keep a short list of priorities and revisit it each morning.',
      'Clarity is not a one-time decision, it is a daily habit.',
      'Space for thinking is a competitive advantage in noisy weeks.',
    ],
  },
];
