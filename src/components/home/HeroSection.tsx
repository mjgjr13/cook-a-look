import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroSmall from "@/assets/home-hero-560.webp";
import heroLarge from "@/assets/home-hero-960.webp";

const HeroSection = () => (
  <section className="bg-background border-b border-border flex items-center lg:min-h-[calc(100svh-9.5rem)]">
    <div className="container mx-auto w-full px-5 sm:px-6 lg:px-8 py-10 sm:py-12 lg:pt-8 lg:pb-14">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16 items-center">
        <div className="lg:col-span-7">
          <h1 className="font-serif font-light text-[2.75rem] leading-[1.05] tracking-[-0.02em] sm:text-6xl lg:text-[5.5rem] lg:leading-[1.02] text-foreground">
            Discover your personal style
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Book a one-on-one session with a style advisor, by video or in person. See every
            advisor's price and availability before you book.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3">
            <Button variant="hero" size="xl" asChild>
              <Link to="/advisors">
                Find your advisor <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="heroOutline" size="xl" asChild>
              <Link to="/ai-concierge">Ask the AI Concierge</Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          {/* Stand-in photo until the owner's own is ready. First thing on the page, so it loads eagerly. */}
          <div className="aspect-[4/5] overflow-hidden bg-beige">
            <img
              src={heroLarge}
              srcSet={`${heroSmall} 560w, ${heroLarge} 960w`}
              sizes="(min-width: 1024px) 40vw, 100vw"
              width={960}
              height={1200}
              alt="A woman in a tailored camel suit standing on stone steps"
              className="h-full w-full object-cover"
              {...{ fetchpriority: "high" }}
              decoding="async"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default HeroSection;
