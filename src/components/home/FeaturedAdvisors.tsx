import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Star, Video, MapPin, Loader2, Sparkles, CheckCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { publicSupabase } from "@/integrations/supabase/publicClient";
import { supabase } from "@/integrations/supabase/client";
import { optimizedImageUrl, fallbackToOriginal } from "@/lib/imageUrl";
import { withSampleContent } from "@/lib/sampleAdvisors";
import { compareTopAdvisors, dailyRotationKey, fetchPopularityRanks, fetchProAdvisorIds } from "@/lib/advisorRanking";

interface FeaturedAdvisor {
  id: string;
  full_name: string | null;
  rating: number | null;
  review_count: number | null;
  price_per_session: number | null;
  avatar_url: string | null;
  virtual_available: boolean | null;
  in_person_available: boolean | null;
  location: string | null;
  target_demographics: string[] | null;
  is_demo?: boolean | null;
  verified?: boolean | null;
  advisor_approved?: boolean | null;
}

/** Homepage spots set aside for Pro plan advisors (the other spots go by popularity). */
const PRO_SPOTS = 2;
/** On phones, roughly how long one card takes to glide past. */
const MOBILE_SECONDS_PER_CARD = 8;
/** On phones, how long after a swipe the row starts gliding again. */
const MOBILE_RESUME_MS = 3000;

/**
 * Phone-only carousel: the swipe row glides slowly to the left forever. The
 * cards are rendered twice in a row (the second copy is phone-only and hidden
 * from screen readers), so when the glide reaches the copy it jumps back by
 * exactly one set — invisible, because the copy looks identical — and card 1
 * always follows the last card. Snap-to-card is off while gliding and back on
 * while the visitor swipes; gliding resumes a few seconds after they stop.
 * Does nothing at sm+ (where the cards are a grid) or for reduced-motion visitors.
 */
const useMobileAutoScroll = (ref: React.RefObject<HTMLDivElement>, itemCount: number) => {
  useEffect(() => {
    const row = ref.current;
    if (!row || itemCount < 2) return;

    const isPhone = window.matchMedia("(max-width: 639px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let paused = false;
    let resumeTimer: number | undefined;
    let pos = row.scrollLeft; // kept as a float so the slow glide isn't lost to pixel rounding
    let last = 0;
    let frame = 0;

    const cards = () => Array.from(row.children) as HTMLElement[];
    // Width of one full set of cards = distance from card 1 to its copy.
    const setWidth = () => {
      const c = cards();
      return c.length > itemCount ? c[itemCount].offsetLeft - c[0].offsetLeft : 0;
    };
    // Distance from one card to the next (card width + gap).
    const cardStep = () => {
      const c = cards();
      return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 0;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(now - last, 50) : 0;
      last = now;
      if (paused || !isPhone.matches || reducedMotion.matches) return;
      const width = setWidth();
      if (!width) return;
      row.style.scrollSnapType = "none";
      pos += (cardStep() / (MOBILE_SECONDS_PER_CARD * 1000)) * dt;
      if (pos >= width) pos -= width;
      row.scrollLeft = pos;
    };
    frame = requestAnimationFrame(tick);

    const pause = () => {
      paused = true;
      window.clearTimeout(resumeTimer);
      row.style.scrollSnapType = ""; // let the visitor's swipe snap to a card
    };
    const resumeSoon = () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        const width = setWidth();
        pos = row.scrollLeft;
        if (width && pos >= width) pos -= width;
        paused = false;
      }, MOBILE_RESUME_MS);
    };
    // While paused, any scrolling (e.g. a swipe's momentum) pushes the restart back.
    const onScroll = () => { if (paused) resumeSoon(); };
    const onFocusOut = (e: FocusEvent) => {
      if (!row.contains(e.relatedTarget as Node | null)) resumeSoon();
    };

    row.addEventListener("touchstart", pause, { passive: true });
    row.addEventListener("touchend", resumeSoon);
    row.addEventListener("touchcancel", resumeSoon);
    row.addEventListener("scroll", onScroll, { passive: true });
    row.addEventListener("focusin", pause);
    row.addEventListener("focusout", onFocusOut);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resumeTimer);
      row.style.scrollSnapType = "";
      row.removeEventListener("touchstart", pause);
      row.removeEventListener("touchend", resumeSoon);
      row.removeEventListener("touchcancel", resumeSoon);
      row.removeEventListener("scroll", onScroll);
      row.removeEventListener("focusin", pause);
      row.removeEventListener("focusout", onFocusOut);
    };
  }, [ref, itemCount]);
};

const useFeaturedAdvisors = () => {
  return useQuery({
    queryKey: ['featured-advisors'],
    queryFn: async () => {
      const [{ data: advisorsData, error }, ranks, proIds] = await Promise.all([
        publicSupabase.rpc('get_public_advisor_profiles'),
        fetchPopularityRanks(),
        fetchProAdvisorIds(),
      ]);

      if (error) throw error;
      if (!advisorsData || advisorsData.length === 0) return [];

      // Four homepage spots. Up to PRO_SPOTS go to Pro plan advisors (a Pro
      // perk: eligible, not guaranteed), taking turns daily; the rest always go
      // to the most popular advisors (see lib/advisorRanking), Pro or not.
      // Sample profiles never count as Pro.
      const all = (advisorsData as FeaturedAdvisor[])
        .map((a) => ({ ...withSampleContent(a), popularityRank: ranks.get(a.id) ?? null }));
      const pro = all
        .filter((a) => proIds.has(a.id) && !a.isSample)
        .sort((a, b) => dailyRotationKey(a.id) - dailyRotationKey(b.id))
        .slice(0, PRO_SPOTS);
      const rest = all.filter((a) => !pro.includes(a)).sort(compareTopAdvisors);
      return [...pro, ...rest].slice(0, 4);
    }
  });
};
const FeaturedAdvisors = () => {
  const { data: advisors, isLoading, isError, refetch, isFetching } = useFeaturedAdvisors();
  const navigate = useNavigate();
  const rowRef = useRef<HTMLDivElement>(null);
  useMobileAutoScroll(rowRef, advisors?.length ?? 0);

  const handleCardClick = (advisorId: string) => {
    navigate(`/advisors/${advisorId}`);
  };

  return (
    <section className="section-y bg-card overflow-hidden">
      <div className="container mx-auto px-5 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif font-light tracking-[-0.015em] text-4xl md:text-[3.5rem] md:leading-[1.05]">Featured advisors</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Book a one-on-one session by video or in person, at a time that suits you.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Featured spots go to our Pro advisors and most-booked advisors.</p>
          </div>
          <Link to="/advisors" className="text-sm font-semibold text-foreground underline underline-offset-4 hover:text-gold">
            See all advisors
          </Link>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-gold" />
          </div>
        ) : advisors && advisors.length > 0 ? (
          // On phones the cards sit in a swipeable, slowly gliding row (see useMobileAutoScroll); the next card peeks in so it reads as scrollable.
          <div ref={rowRef} className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {/* Phones get a second, identical copy of the cards right after the first
                so the glide can circle around (see useMobileAutoScroll). The copy is
                hidden at sm+ and from screen readers/keyboard. */}
            {[...advisors.map((advisor) => ({ advisor, copy: false })),
              ...(advisors.length > 1 ? advisors.map((advisor) => ({ advisor, copy: true })) : []),
            ].map(({ advisor, copy }) => (
              <article
                key={`${advisor.id}${copy ? "-copy" : ""}`}
                aria-hidden={copy || undefined}
                className={`${copy ? "sm:hidden " : ""}group flex w-[82%] shrink-0 snap-start flex-col sm:w-auto bg-background border border-border overflow-hidden transition-colors can-hover:hover:border-foreground cursor-pointer`}
                onClick={() => handleCardClick(advisor.id)}
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                  {advisor.avatar_url ? (
                    <img
                      src={optimizedImageUrl(advisor.avatar_url, 560, 700)}
                      onError={fallbackToOriginal(advisor.avatar_url)}
                      alt={`${advisor.full_name || 'Style Advisor'}, style advisor`}
                      className="w-full h-full object-cover transition-transform duration-500 can-hover:group-hover:scale-105 motion-reduce:transition-none"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-serif text-6xl text-muted-foreground" aria-hidden="true">
                      {(advisor.full_name || "A").charAt(0)}
                    </div>
                  )}
                  {advisor.isSample && (
                    <div className="absolute top-3 left-3 px-2 py-0.5 text-xs font-sans uppercase tracking-wider flex items-center gap-1 bg-background/90 text-foreground border border-border">
                      <Sparkles className="w-3 h-3 text-gold" aria-hidden="true" />
                      Sample profile
                    </div>
                  )}
                  {!advisor.isSample && (advisor.verified || advisor.advisor_approved) && (
                    <div className="absolute top-3 left-3 px-2 py-0.5 text-xs font-sans uppercase tracking-wider flex items-center gap-1 bg-background/90 text-foreground border border-border">
                      <CheckCircle className="w-3 h-3 text-gold" aria-hidden="true" />
                      Verified
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  {advisor.isSample ? (
                    <p className="font-sans text-xs uppercase tracking-wider text-muted-foreground mb-2">Sample profile</p>
                  ) : advisor.review_count && advisor.review_count > 0 ? (
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-4 h-4 fill-gold text-gold" aria-hidden="true" />
                      <span className="font-sans text-sm font-medium">
                        {(advisor.rating ?? 0).toFixed(1)}
                      </span>
                      <span className="font-sans text-sm text-muted-foreground">
                        ({advisor.review_count} {advisor.review_count === 1 ? "review" : "reviews"})
                      </span>
                    </div>
                  ) : (
                    <p className="font-sans text-xs uppercase tracking-wider text-gold mb-2">New advisor</p>
                  )}

                  <h3 className="font-serif text-xl font-normal mb-1">
                    {advisor.full_name}
                  </h3>
                  <p className="font-sans text-sm text-gold mb-4">
                    {advisor.target_demographics && advisor.target_demographics.length > 0 
                      ? advisor.target_demographics.slice(0, 3).join(" · ") 
                      : "Style Consultant"}
                  </p>

                  <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground font-sans">
                    <div className="flex flex-col gap-0.5 min-w-fit">
                      {advisor.virtual_available && (
                        <span className="flex items-center gap-1.5">
                          <Video className="w-4 h-4 flex-shrink-0" /> Virtual
                        </span>
                      )}
                      {advisor.in_person_available && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 flex-shrink-0" /> In-Person
                        </span>
                      )}
                    </div>
                    {advisor.location && (
                      <span className="text-right text-xs whitespace-nowrap">{advisor.location}</span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-4 border-t border-border">
                    {advisor.price_per_session ? (
                      <span className="font-sans">
                        <span className="text-lg font-medium">${advisor.price_per_session}</span>
                        <span className="text-sm text-muted-foreground">/hour</span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={(e) => e.stopPropagation()}
                      asChild
                    >
                      <Link to={`/advisors/${advisor.id}`} tabIndex={copy ? -1 : undefined}>View profile</Link>
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground">
              {isError ? "We couldn't load our advisors just now." : "No featured advisors available at this time."}
            </p>
            {isError && (
              <Button variant="outline" className="mt-4" onClick={() => refetch()} disabled={isFetching}>
                {isFetching ? "Trying again…" : "Try again"}
              </Button>
            )}
          </div>
        )}

      </div>
    </section>
  );
};

export default FeaturedAdvisors;