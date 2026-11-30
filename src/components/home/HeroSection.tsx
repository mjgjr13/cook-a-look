import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import manAvif800 from "@/assets/home-hero-man-800.avif";
import manAvif1600 from "@/assets/home-hero-man-1600.avif";
import manAvif2400 from "@/assets/home-hero-man-2400.avif";
import manWebp800 from "@/assets/home-hero-man-800.webp";
import manWebp1600 from "@/assets/home-hero-man-1600.webp";
import womanAvif800 from "@/assets/home-hero-woman-800.avif";
import womanAvif1600 from "@/assets/home-hero-woman-1600.avif";
import womanAvif2400 from "@/assets/home-hero-woman-2400.avif";
import womanWebp800 from "@/assets/home-hero-woman-800.webp";
import womanWebp1600 from "@/assets/home-hero-woman-1600.webp";

// Stock photos (Pexels, free licence) until the owner's own campaign photos are ready.
// Crops are close to the desktop panel shape; position x frames the face in the narrow phone panels.
const panels = [
  {
    avif: `${manAvif800} 800w, ${manAvif1600} 1600w, ${manAvif2400} 2400w`,
    webp: `${manWebp800} 800w, ${manWebp1600} 1600w`,
    src: manWebp1600,
    alt: "A smiling man in a charcoal overcoat, waistcoat and tie at an old wooden door",
    position: "60% 0%",
  },
  {
    avif: `${womanAvif800} 800w, ${womanAvif1600} 1600w, ${womanAvif2400} 2400w`,
    webp: `${womanWebp800} 800w, ${womanWebp1600} 1600w`,
    src: womanWebp1600,
    alt: "A woman in a long camel coat leaning against a stone wall",
    position: "60% 0%",
  },
];

const rise = "motion-safe:animate-hero-rise";

// Full-bleed campaign diptych, in the manner of a fashion house's homepage.
const HeroSection = () => (
  <section className="relative isolate h-[calc(100svh-4rem)] min-h-[34rem] max-h-[58rem] overflow-hidden bg-foreground text-white lg:h-[calc(100svh-5rem)]">
    <div className="absolute inset-0 grid grid-cols-2">
      {panels.map((p, i) => (
        <div key={p.alt} className="overflow-hidden">
          <picture className="block h-full w-full">
            <source type="image/avif" srcSet={p.avif} sizes="50vw" />
            <img
              src={p.src}
              srcSet={p.webp}
              sizes="50vw"
              width={1600}
              height={1800}
              alt={p.alt}
              className="h-full w-full object-cover motion-safe:animate-hero-settle"
              style={{ objectPosition: p.position, animationDelay: `${i * 140}ms` }}
              decoding="async"
              {...{ fetchpriority: "high" }}
            />
          </picture>
        </div>
      ))}
    </div>
    {/* Shade the lower half so the white type reads over any photo */}
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

    <div className="relative flex h-full flex-col items-center justify-end px-5 pb-12 text-center sm:pb-16 lg:pb-20">
      <p className={`text-xs font-semibold uppercase tracking-[0.28em] text-white/85 ${rise} [animation-delay:350ms]`}>
        The Recipe to Dressing Well
      </p>
      <h1 className={`mt-5 max-w-4xl font-serif text-[2.9rem] font-light leading-[1.02] tracking-[-0.02em] text-white sm:text-7xl lg:text-[6.5rem] ${rise} [animation-delay:480ms]`}>
        Discover your personal style
      </h1>
      <p className={`mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg ${rise} [animation-delay:600ms]`}>
        Book a one-on-one session with a style advisor, by video or in person.
      </p>
      <div className={`mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row ${rise} [animation-delay:720ms]`}>
        <Link
          to="/advisors"
          className="inline-flex h-14 items-center justify-center gap-3 bg-white px-8 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-200 ease-out active:scale-[0.98] can-hover:hover:bg-white/90"
        >
          Find your advisor <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/ai-concierge"
          className="inline-flex h-14 items-center justify-center border border-white/70 px-8 text-[0.9375rem] font-semibold text-white transition-[background-color,color,transform] duration-200 ease-out active:scale-[0.98] can-hover:hover:bg-white can-hover:hover:text-foreground"
        >
          Ask the AI Concierge
        </Link>
      </div>
    </div>
  </section>
);

export default HeroSection;
