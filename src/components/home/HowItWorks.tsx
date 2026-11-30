import { useRef, useState } from "react";

const steps = [
  {
    title: "Tell us what you need",
    description:
      "Browse advisors by specialty, price, and session type, or let the AI Concierge suggest a few who fit.",
  },
  {
    title: "Book a session",
    description:
      "Pick a time and a length of one to three hours, by video or in person. You see the full price before you pay.",
  },
  {
    title: "Leave with a plan",
    description:
      "Get specific advice on outfits, fit, and what to buy, from a stylist who has listened to what you actually need.",
  },
];

const HowItWorks = () => {
  const railRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  // Track which step is in view so the dots below the phone rail follow the swipe.
  const handleScroll = () => {
    const rail = railRef.current;
    if (!rail) return;
    const items = Array.from(rail.children) as HTMLElement[];
    const atEnd = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
    if (atEnd) return setActive(items.length - 1);
    const start = rail.scrollLeft + items[0].offsetLeft;
    let nearest = 0;
    items.forEach((item, i) => {
      if (Math.abs(item.offsetLeft - start) < Math.abs(items[nearest].offsetLeft - start)) nearest = i;
    });
    setActive(nearest);
  };

  const goTo = (index: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const items = Array.from(rail.children) as HTMLElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left: items[index].offsetLeft - items[0].offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section className="bg-primary text-primary-foreground section-y">
      <div className="container mx-auto px-5 sm:px-6 lg:px-8">
        <h2 className="font-serif font-light tracking-[-0.015em] text-4xl md:text-[3.5rem] md:leading-[1.05] max-w-xl">How it works</h2>
        {/* On phones the steps sit in a swipeable row, one step per swipe, with the next peeking in. */}
        <ol
          ref={railRef}
          onScroll={handleScroll}
          tabIndex={0}
          aria-label="How it works, three steps"
          className="-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-6 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-12 md:overflow-visible md:px-0 md:pb-0"
        >
          {steps.map((step, index) => (
            <li key={step.title} className="w-[82%] shrink-0 snap-start border-t border-primary-foreground/40 pt-6 md:w-auto">
              <span className="text-sm font-semibold text-primary-foreground/70">0{index + 1}</span>
              <h3 className="mt-3 font-serif font-light text-2xl md:text-[1.75rem]">{step.title}</h3>
              <p className="mt-3 leading-relaxed text-primary-foreground/75">{step.description}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex justify-center gap-1 md:hidden">
          {steps.map((step, index) => (
            <button
              key={step.title}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show step ${index + 1}: ${step.title}`}
              aria-current={active === index ? "step" : undefined}
              className="flex h-6 w-8 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  active === index ? "w-5 bg-primary-foreground" : "w-1.5 bg-primary-foreground/35"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
