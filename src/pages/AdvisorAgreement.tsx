import Layout from "@/components/layout/Layout";
import Seo from "@/components/Seo";
import { Link } from "react-router-dom";
import { ADVISOR_PLANS } from "@/lib/fees";

// Plain-language agreement for advisors. Works alongside the Terms of Use
// (which win if the two ever conflict). Plan figures come from src/lib/fees.ts
// so this page can't drift from what the platform charges.
// DRAFT: have a lawyer review before relying on it.

const Section = ({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="scroll-mt-24">
    <h2 className="font-serif text-2xl mb-4">{title}</h2>
    <div className="space-y-3 text-muted-foreground leading-relaxed">{children}</div>
  </section>
);

const AdvisorAgreement = () => {
  const lastUpdated = "November 30, 2026";

  return (
    <Layout>
      <Seo
        title="Advisor Agreement | Cook A Look"
        description="The agreement between Cook A Look and its style advisors: plans and fees, payouts, cancellations, conduct and keeping bookings on the platform."
        path="/advisor-agreement"
      />
      <section className="py-16 bg-card">
        <div className="container mx-auto px-6 lg:px-8 max-w-4xl">
          <p className="text-gold font-sans text-sm tracking-[0.18em] uppercase mb-4 text-center">Legal</p>
          <h1 className="font-serif text-4xl md:text-5xl mb-8 text-center">Advisor Agreement</h1>
          <p className="text-muted-foreground text-center mb-12">Last updated: {lastUpdated}</p>

          <div className="space-y-10">
            <Section title="1. About this agreement">
              <p>
                This agreement applies to everyone who offers sessions on Cook A Look as an advisor. It sits alongside
                our <Link to="/terms" className="text-gold hover:underline">Terms of Use</Link> and{" "}
                <Link to="/privacy" className="text-gold hover:underline">Privacy Policy</Link>. If anything here
                conflicts with the Terms of Use, the Terms of Use apply. By applying to become an advisor or taking a
                booking, you agree to it.
              </p>
            </Section>

            <Section title="2. You run your own business">
              <p>
                You're an independent professional, not an employee or agent of Cook A Look. You decide your rates,
                your availability and how you style your clients. You're responsible for any licences, insurance and
                taxes that apply to your work.
              </p>
            </Section>

            <Section title="3. Your profile">
              <p>
                Your profile, photos and credentials must be accurate and yours to use. We verify identity before your
                profile goes live, and we may decline or remove a profile that's misleading or breaks these rules.
              </p>
            </Section>

            <Section id="plans" title="4. Plans and fees">
              <p>
                Cook A Look charges a fee on each booking, as a percentage of the session price (not counting tax or
                any client booking fee). Everyone starts on Pay as you go. You can choose a monthly plan instead, which
                lowers your fee per booking. Card processing is included: there's nothing else taken from your share.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border">
                  <thead className="bg-background">
                    <tr>
                      <th className="text-left p-3 border-b border-border">Plan</th>
                      <th className="text-left p-3 border-b border-border">Monthly charge (USD)</th>
                      <th className="text-left p-3 border-b border-border">Fee per booking</th>
                      <th className="text-left p-3 border-b border-border">You keep from a $100 session</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ADVISOR_PLANS.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 border-b border-border text-foreground">{p.name}</td>
                        <td className="p-3 border-b border-border">{p.monthlyUsd ? `$${p.monthlyUsd}` : "None"}</td>
                        <td className="p-3 border-b border-border">{p.feePercent}%</td>
                        <td className="p-3 border-b border-border">${100 - p.feePercent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="list-disc pl-5 space-y-2">
                <li>The fee for a booking is set by the plan you're on when the client pays.</li>
                <li>Monthly charges are billed in advance through Stripe and renew each month until you cancel.</li>
                <li>Moving to a higher plan takes effect straight away; Stripe adjusts the charge for the rest of the month.</li>
                <li>Moving back to Pay as you go takes effect at the end of the month you've paid for. We don't refund part-months unless the law requires it.</li>
                <li>If a monthly charge fails, your plan's fee holds for 7 days while it's retried. After that, new bookings use the Pay as you go fee until it's paid.</li>
                <li>Growth includes priority email support. Pro includes priority email and phone support, and Pro advisors may be featured on the homepage: some "Featured advisors" spots rotate among Pro advisors, and the rest go to our most-booked advisors. A featured spot is not guaranteed. Featured placement depends on having an approved, published profile; we may remove it from any profile that breaks this agreement.</li>
                <li>We may suggest a cheaper plan based on your last two months, but we never change your plan for you.</li>
                <li>Sales taxes may be added to monthly charges and fees where the law requires.</li>
                <li>We'll give you at least 30 days' notice before changing plan prices or fees.</li>
              </ul>
            </Section>

            <Section title="5. Payments and payouts">
              <p>
                Clients pay in full when they book. We hold the payment until the client marks the session complete,
                or 48 hours after it ends if they don't report a problem. Your share is then sent to your Stripe
                account, and Stripe pays it into your bank on its schedule. You need to finish Stripe's account setup
                before you can take paid bookings, and you agree to Stripe's Connected Account Agreement.
              </p>
              <p>
                If a booking is refunded, disputed or charged back, the matching payout may be held or reversed.
              </p>
              <p>
                Questions about a payout can be raised from your Earnings page within 90 days of the booking. We reply
                within 5 business days.
              </p>
            </Section>

            <Section title="6. Cancellations and no-shows">
              <p>
                Client cancellations and refunds follow the cancellation policy shown at booking. If you cancel, your
                client gets a full refund. If you don't show up, the client can report it and will be refunded.
                Repeated late cancellations or no-shows can lead to your profile being paused.
              </p>
            </Section>

            <Section id="on-platform" title="7. Keeping bookings on Cook A Look">
              <p>
                Bookings, payments, reminders, the video room, reviews and protection from no-shows only work for
                sessions booked through Cook A Look. For a session booked here, don't take payment another way, and
                don't use Cook A Look messages to move a client off the platform. Clients you already worked with
                before Cook A Look stay yours.
              </p>
            </Section>

            <Section title="8. Conduct and safety">
              <p>
                Treat clients professionally and respectfully, and follow the{" "}
                <Link to="/terms" className="text-gold hover:underline">Terms of Use</Link>, including the rules on
                in-person meetings and session recording. Don't ask clients for personal contact details or payment
                information you don't need for the session.
              </p>
            </Section>

            <Section title="9. Reviews">
              <p>
                Reviews come only from clients who booked you. Don't post, buy or swap reviews, or offer anything in
                return for a good one.
              </p>
            </Section>

            <Section title="10. Your content">
              <p>
                You keep ownership of your photos, bio and other content. You let Cook A Look show it on the platform
                and use it to promote your profile and Cook A Look, until you remove it or close your account.
              </p>
            </Section>

            <Section title="11. Leaving or being removed">
              <p>
                You can stop taking bookings or close your advisor account at any time. Sessions already booked should
                be honoured or cancelled with a full refund. Payouts you've earned are still paid, subject to any
                open disputes. We may pause or remove an advisor who breaks this agreement or the Terms of Use.
              </p>
            </Section>

            <Section title="12. Contact">
              <p>
                Questions? Email{" "}
                <a href="mailto:info@cookalook.com" className="text-gold hover:underline">info@cookalook.com</a>.
              </p>
            </Section>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default AdvisorAgreement;
