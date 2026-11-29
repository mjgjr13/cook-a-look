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

const HowItWorks = () => (
  <section className="bg-primary text-primary-foreground section-y">
    <div className="container mx-auto px-5 sm:px-6 lg:px-8">
      <h2 className="font-serif font-light tracking-[-0.015em] text-4xl md:text-[3.5rem] md:leading-[1.05] max-w-xl">How it works</h2>
      <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
        {steps.map((step, index) => (
          <li key={step.title} className="border-t border-primary-foreground/40 pt-6">
            <span className="text-sm font-semibold text-primary-foreground/70">0{index + 1}</span>
            <h3 className="mt-3 font-serif font-light text-2xl md:text-[1.75rem]">{step.title}</h3>
            <p className="mt-3 leading-relaxed text-primary-foreground/75">{step.description}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default HowItWorks;
