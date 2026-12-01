import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Briefcase, Compass, Heart, Lock, RotateCcw, Shirt, ShoppingBag, Sparkles, Tag } from "lucide-react";
import Layout from "@/components/layout/Layout";
import Seo from "@/components/Seo";
import FAQSection from "@/components/home/FAQSection";
import { Button } from "@/components/ui/button";
import { MIN_HOURLY_RATE } from "@/lib/fees";

// Hidden preview page (/preview/homepage): candidate homepage sections for the
// owner to choose from. Not linked anywhere, noindex. Delete once chosen.

const occasions = [
  {
    key: "A job interview",
    title: "A job interview",
    icon: Briefcase,
    blurb: "Dress for the role and the company, mostly from what you already own.",
    leaveWith: "1 or 2 interview-ready outfits, and what to fix on fit, shoes and grooming.",
  },
  {
    key: "A wedding or event",
    title: "A wedding or event",
    icon: Sparkles,
    blurb: "Guest, wedding party or gala: get the dress code right without overthinking it.",
    leaveWith: "A complete look, and where to find any piece you're missing.",
  },
  {
    key: "A wardrobe refresh",
    title: "A wardrobe refresh",
    icon: Shirt,
    blurb: "Go through your closet together. Keep what works, retire what doesn't.",
    leaveWith: "New outfits from clothes you already have, plus a short list of real gaps.",
  },
  {
    key: "Shopping on a budget",
    title: "Shopping on a budget",
    icon: ShoppingBag,
    blurb: "Spend less and buy better, at the stores you already shop.",
    leaveWith: "A prioritised shopping list that fits your budget.",
  },
  {
    key: "A date night",
    title: "A date night",
    icon: Heart,
    blurb: "Look like yourself, just sharper.",
    leaveWith: "2 or 3 outfit options and what to wear them with.",
  },
  {
    key: "A new chapter",
    title: "A new chapter",
    icon: Compass,
    blurb: "New job, new city, a changing body, or just stuck in a rut.",
    leaveWith: "A clear style direction and a plan to get there.",
  },
];

const conciergeLink = (key: string) => `/ai-concierge?start=${encodeURIComponent(key)}`;

const OptionLabel = ({ id, name, note }: { id: string; name: string; note: string }) => (
  <div className="container mx-auto px-5 sm:px-6 lg:px-8 pt-10">
    <div className="inline-flex items-center gap-3 border border-dashed border-gold px-4 py-2 text-sm">
      <span className="font-semibold text-gold">Option {id}</span>
      <span className="font-medium">{name}</span>
      <span className="text-muted-foreground hidden sm:inline">· {note}</span>
    </div>
  </div>
);

const SectionHeading = () => (
  <div className="max-w-2xl">
    <h2 className="font-serif font-light tracking-[-0.015em] text-4xl md:text-[3.5rem] md:leading-[1.05]">
      What can a stylist help with?
    </h2>
    <p className="mt-3 text-muted-foreground">
      Pick what you're dressing for. Every session ends with specific advice you can wear tomorrow.
    </p>
  </div>
);

/* ---------- Option A: grid of occasion cards ---------- */
const OccasionsGrid = () => (
  <section className="section-y bg-background">
    <div className="container mx-auto px-5 sm:px-6 lg:px-8">
      <SectionHeading />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {occasions.map(({ key, title, icon: Icon, blurb, leaveWith }) => (
          <Link
            key={key}
            to={conciergeLink(key)}
            className="group flex flex-col border border-border bg-card p-6 transition-colors can-hover:hover:border-foreground"
          >
            <Icon className="h-6 w-6 text-gold" />
            <h3 className="mt-4 font-serif text-2xl">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{blurb}</p>
            <p className="mt-4 border-t border-border pt-4 text-sm">
              <span className="font-semibold">You leave with: </span>
              {leaveWith}
            </p>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 group-hover:underline">
              Get matched <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  </section>
);

/* ---------- Option B: editorial list ---------- */
const OccasionsList = () => (
  <section className="section-y bg-card">
    <div className="container mx-auto px-5 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h2 className="font-serif font-light tracking-[-0.015em] text-4xl md:text-5xl">
          Book a stylist for
        </h2>
        <p className="mt-4 text-muted-foreground">
          One-on-one, by video or in person. Tell them what's coming up, and leave with outfits you can wear.
        </p>
        <Button asChild className="mt-6">
          <Link to="/advisors">Browse advisors</Link>
        </Button>
      </div>
      <ul className="lg:col-span-8 divide-y divide-border border-y border-border">
        {occasions.map(({ key, title, leaveWith }) => (
          <li key={key}>
            <Link
              to={conciergeLink(key)}
              className="group grid gap-1 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
            >
              <span className="font-serif text-2xl md:text-3xl sm:col-span-6 group-hover:text-gold transition-colors">
                {title}
              </span>
              <span className="text-sm text-muted-foreground sm:col-span-5">{leaveWith}</span>
              <ArrowRight className="hidden sm:block h-5 w-5 sm:col-span-1 justify-self-end transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

/* ---------- Option C: pick an occasion, see the detail ---------- */
const OccasionsPicker = () => {
  const [active, setActive] = useState(0);
  const o = occasions[active];
  const Icon = o.icon;
  return (
    <section className="section-y bg-background">
      <div className="container mx-auto px-5 sm:px-6 lg:px-8">
        <SectionHeading />
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Occasions">
          {occasions.map((item, i) => (
            <button
              key={item.key}
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`border px-4 py-2 text-sm transition-colors ${
                i === active ? "border-foreground bg-foreground text-background" : "border-border can-hover:hover:border-foreground"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-8 border border-border bg-card p-6 md:p-10 md:grid-cols-2" role="tabpanel">
          <div>
            <Icon className="h-7 w-7 text-gold" />
            <h3 className="mt-4 font-serif text-3xl md:text-4xl">{o.title}</h3>
            <p className="mt-3 text-muted-foreground">{o.blurb}</p>
          </div>
          <div className="flex flex-col">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">You leave with</p>
            <p className="mt-2 text-lg">{o.leaveWith}</p>
            <p className="mt-4 text-sm text-muted-foreground">
              By video or in person · 1 to 3 hours · from ${MIN_HOURLY_RATE} an hour
            </p>
            <div className="mt-6 flex flex-wrap gap-3 md:mt-auto md:pt-6">
              <Button asChild>
                <Link to={conciergeLink(o.key)}>
                  Find my advisor <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/advisors">Browse all advisors</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ---------- Trust strip ---------- */
// Each line must stay true: Stripe checkout, cancellation rule (full refund
// until 1h before video / 2h in person, then 10% fee), ID check in the advisor
// application, MIN_HOURLY_RATE.
const trust = [
  { icon: Lock, text: "Pay securely with Stripe" },
  { icon: RotateCcw, text: "Full refund if you cancel more than 1 hour before" },
  { icon: BadgeCheck, text: "Every advisor is ID-verified" },
  { icon: Tag, text: `Sessions from $${MIN_HOURLY_RATE} an hour` },
];

const TrustIcons = () => (
  <section className="bg-card border-y border-border">
    <div className="container mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-2 gap-6 py-8 md:grid-cols-4">
      {trust.map(({ icon: Icon, text }) => (
        <div key={text} className="flex items-start gap-3 text-sm">
          <Icon className="h-5 w-5 shrink-0 text-gold" />
          <span>{text}</span>
        </div>
      ))}
    </div>
  </section>
);

const TrustBar = () => (
  <section className="bg-foreground text-background">
    <div className="container mx-auto px-5 sm:px-6 lg:px-8 py-4 text-center text-sm tracking-wide">
      {trust.map((t, i) => (
        <span key={t.text}>
          {i > 0 && <span className="mx-3 opacity-50">·</span>}
          {t.text}
        </span>
      ))}
    </div>
  </section>
);

const HomepageTest = () => (
  <Layout>
    <Seo title="Homepage options (preview)" description="Preview of homepage sections." path="/preview/homepage" noindex />
    <div className="bg-gold/10 border-b border-gold/30">
      <div className="container mx-auto px-5 sm:px-6 lg:px-8 py-6">
        <h1 className="font-serif text-3xl">Homepage options: preview</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Not linked anywhere and hidden from Google. Each option would sit on the homepage between Featured advisors
          and How it works. The trust strip would sit under How it works, and the FAQ before the "Grow your styling
          business" section. Tapping an occasion opens the AI Concierge already knowing what you're dressing for.
        </p>
      </div>
    </div>

    <OptionLabel id="A" name="Occasion cards" note="six cards, icon, what you leave with" />
    <OccasionsGrid />

    <OptionLabel id="B" name="Editorial list" note="big serif lines, quieter and more luxury" />
    <OccasionsList />

    <OptionLabel id="C" name="Pick an occasion" note="interactive; tap a chip to see the detail" />
    <OccasionsPicker />

    <OptionLabel id="1" name="Trust strip, light" note="icons on cream" />
    <div className="pt-4"><TrustIcons /></div>

    <OptionLabel id="2" name="Trust strip, black bar" note="one quiet line" />
    <div className="pt-4"><TrustBar /></div>

    <OptionLabel id="FAQ" name="Questions, answered" note="already built, not on the homepage yet" />
    <FAQSection />
  </Layout>
);

export default HomepageTest;
