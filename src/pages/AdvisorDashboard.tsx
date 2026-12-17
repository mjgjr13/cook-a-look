import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Video, 
  Clock, 
  Settings, 
  DollarSign, 
  Image as ImageIcon,
  TrendingUp,
  Users,
  ArrowRight,
  ChevronRight,
  CheckCircle,
  Mail,
  MapPin,
  MessageCircle
} from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { isVirtualBooking } from "@/lib/bookingUtils";
import JoinCallButton from "@/components/booking/JoinCallButton";
import { useToast } from "@/hooks/use-toast";
import VideoCall from "@/components/VideoCall";
import AdvisorOnboardingModal from "@/components/advisor/AdvisorOnboardingModal";
import FinishSetupPromptModal from "@/components/advisor/FinishSetupPromptModal";
import ProfileCompletionCard from "@/components/advisor/ProfileCompletionCard";
import NewAdvisorSetupCard from "@/components/advisor/NewAdvisorSetupCard";
import PlanCheckoutPrompt from "@/components/advisor/PlanCheckoutPrompt";
import type { AdvisorPlanId } from "@/lib/fees";
import PayoutSetupCard from "@/components/advisor/PayoutSetupCard";
import PendingLocationApprovals from "@/components/advisor/PendingLocationApprovals";
import PendingBookingRequests from "@/components/advisor/PendingBookingRequests";
import VisibilityToggle from "@/components/advisor/VisibilityToggle";
import { AlertCircle } from "lucide-react";

import BookingDetailsModal from "@/components/booking/BookingDetailsModal";
import AdminMessagesInbox from "@/components/advisor/AdminMessagesInbox";
import CancelBookingDialog from "@/components/booking/CancelBookingDialog";
import { useProfile } from "@/hooks/useProfile";
import { advisorShare } from "@/lib/fees";
import BookingLinkCard from "@/components/advisor/BookingLinkCard";
import AdvisorClientsList from "@/components/advisor/AdvisorClientsList";
import { useAdvisorProfile } from "@/hooks/useAdvisorProfile";

interface Booking {
  id: string;
  status: string;
  created_at: string;
  meeting_type?: string | null;
  slot: {
    start_time: string;
    end_time: string;
    is_virtual: boolean;
  };
  client?: {
    full_name: string;
    email: string;
    avatar_url: string;
    user_id: string;
  };
}

const AdvisorDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, roles, isLoading: profileLoading, refetch } = useProfile();
  const { 
    advisorProfile, 
    completionStatus, 
    pendingBookingsCount, 
    toggleVisibility,
    isLoading: advisorProfileLoading,
    refetch: refetchAdvisorProfile 
  } = useAdvisorProfile();
  
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeVideoBooking, setActiveVideoBooking] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [modalTab, setModalTab] = useState<"details" | "chat">("details");
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showFinishSetupModal, setShowFinishSetupModal] = useState(false);
  const [payoutsReady, setPayoutsReady] = useState(false);
  const [earnings, setEarnings] = useState({ available: 0, pending: 0, total: 0 });
  const [cancelTarget, setCancelTarget] = useState<{ id: string; start: string } | null>(null);

  useEffect(() => {
    if (!profileLoading && profile) {
      loadDashboard();

      // Subscribe to realtime booking updates
      const channel = supabase
        .channel("advisor-bookings")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "bookings",
            filter: `advisor_id=eq.${profile.id}`,
          },
          () => {
            loadDashboard();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else if (!profileLoading && !profile) {
      navigate("/become-advisor");
    }
  }, [profileLoading, profile]);

  // Prompt advisors to finish setting up their account (shown once per user).
  // Wait for the setup checklist to finish loading, or it briefly looks
  // incomplete and the prompt opens with every step already ticked.
  useEffect(() => {
    if (profileLoading || advisorProfileLoading || !profile || !advisorProfile) return;
    if (showOnboardingModal) return; // wait until onboarding ack flow is finished
    if (!profile.onboarding_acknowledged_at) return;
    if (completionStatus.isComplete) return;

    const storageKey = `cal_finish_setup_prompted_${profile.id}`;
    if (typeof window !== "undefined" && window.localStorage.getItem(storageKey)) return;

    setShowFinishSetupModal(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, "1");
    }
  }, [profileLoading, advisorProfileLoading, profile, advisorProfile, completionStatus.isComplete, showOnboardingModal]);

  // Never leave the prompt open once everything on it is done.
  useEffect(() => {
    if (completionStatus.isComplete) setShowFinishSetupModal(false);
  }, [completionStatus.isComplete]);

  const loadDashboard = async () => {
    if (!profile) return;

    try {
      // Check if advisor needs onboarding
      if (!profile.onboarding_acknowledged_at) {
        setShowOnboardingModal(true);
      }

      // Fetch bookings, earnings, and platform fee in parallel
      const [bookingsResult, paymentsResult] = await Promise.all([
        supabase
          .from("bookings")
          .select(`
            *,
            slot:availability_slots(*),
            client:profiles!bookings_client_id_fkey(full_name, email, avatar_url, user_id)
          `)
          .eq("advisor_id", profile.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("payments")
          .select("*, booking:bookings(slot:availability_slots(start_time))")
          .eq("advisor_id", profile.id),
      ]);

      setBookings(bookingsResult.data || []);

      // Paid out = transferred to the advisor's Stripe account (release-advisor-payouts);
      // everything else that isn't refunded is in escrow or about to be sent.
      if (paymentsResult.data) {
        let paidOut = 0;
        let onTheWay = 0;
        paymentsResult.data
          .filter(p => p.status === "completed" && p.escrow_status !== "refunded")
          .forEach(p => {
            const payout = Number(p.advisor_payout || advisorShare(Number(p.amount)));
            if (p.stripe_transfer_id) paidOut += payout;
            else onTheWay += payout;
          });
        setEarnings({ total: paidOut + onTheWay, pending: onTheWay, available: paidOut });
      }

    } catch (error) {
      console.error("Dashboard error:", error);
      toast({
        title: "Error loading dashboard",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (profileLoading || isLoading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading advisor dashboard...</div>
        </div>
      </Layout>
    );
  }

  if (!profile || !roles.isAdvisor) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
          <h2 className="font-serif text-2xl">Access Denied</h2>
          <p className="text-muted-foreground">You need to be an advisor to view this page.</p>
          <Button asChild>
            <Link to="/become-advisor">Become an Advisor</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  // A session stays "upcoming" (and joinable) until its end time — otherwise
  // the Start Call button would vanish the moment the session starts.
  const upcomingBookings = bookings.filter(
    (b) => b.status === "confirmed" && new Date(b.slot.end_time) > new Date()
  );
  const todayBookings = upcomingBookings.filter(b => {
    const bookingDate = new Date(b.slot.start_time).toDateString();
    const today = new Date().toDateString();
    return bookingDate === today;
  });

  const isPending = roles.isPendingAdvisor;
  const isApproved = roles.isApprovedAdvisor;

  // ?plan=growth|pro: they picked a paid plan at sign-up (before they could pay).
  const planParam = searchParams.get("plan");
  const signupPlan: AdvisorPlanId | null = planParam === "growth" || planParam === "pro" ? planParam : null;
  const clearSignupPlan = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("plan");
    setSearchParams(next, { replace: true });
  };

  return (
    <Layout>
      {activeVideoBooking && (
        <VideoCall
          bookingId={typeof activeVideoBooking === 'string' ? activeVideoBooking : activeVideoBooking}
          advisorId={profile?.id}
          clientId={(() => {
            const b = bookings.find(b => b.id === activeVideoBooking);
            return b?.client?.user_id;
          })()}
          advisorName={profile?.full_name || undefined}
          onClose={() => setActiveVideoBooking(null)}
        />
      )}

      <BookingDetailsModal
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        booking={selectedBooking}
        userRole="advisor"
        currentUserId={profile?.user_id || undefined}
        onJoinCall={(id) => setActiveVideoBooking(id)}
        initialTab={modalTab}
      />

      {showOnboardingModal && (
        <AdvisorOnboardingModal
          profileId={profile.id}
          isOpen={showOnboardingModal}
          onComplete={() => setShowOnboardingModal(false)}
        />
      )}

      <PlanCheckoutPrompt plan={signupPlan} onClose={clearSignupPlan} />

      <FinishSetupPromptModal
        isOpen={showFinishSetupModal && !signupPlan}
        onClose={() => setShowFinishSetupModal(false)}
        completionStatus={completionStatus}
        isPending={roles.isPendingAdvisor}
      />

      <section className="py-16 bg-card min-h-screen">
        <div className="container mx-auto px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <p className="text-sm text-muted-foreground">Advisor dashboard</p>
                {isPending && (
                  <Badge variant="outline" className="text-gold border-gold/50">
                    Pending Approval
                  </Badge>
                )}
                {isApproved && (
                  <Badge variant="default" className="bg-primary">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Approved
                  </Badge>
                )}
              </div>
              <h1 className="font-serif text-3xl md:text-4xl">
                Welcome, {profile.full_name?.split(" ")[0] || "Advisor"}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" asChild>
                <Link to="/settings">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Link>
              </Button>
            </div>
          </div>

          {/* Pending Approval Notice */}
          {isPending && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-accent/50 border border-accent rounded-lg p-4 mb-8"
            >
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gold mt-0.5" />
                <div>
                  <h3 className="font-sans font-medium text-foreground mb-1">
                    Application Under Review
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Your advisor application is being reviewed by our team. You'll receive an email once approved.
                    In the meantime, you can set up your availability and complete your profile.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Persistent Finish Setup Banner - always visible while profile is incomplete */}
          {!completionStatus.isComplete && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gold/10 border border-gold/40 rounded-lg p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-gold mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-sans font-medium text-foreground mb-1">
                    Finish setting up your profile ({completionStatus.completedSteps}/{completionStatus.totalSteps} complete)
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {[
                      !completionStatus.hasAvatar && "profile photo",
                      !completionStatus.hasPrice && "session price",
                      !completionStatus.hasDetails && "advisor details (bio, location, languages)",
                      !completionStatus.hasAvailability && "availability",
                      !completionStatus.hasPortfolio && "portfolio photos",
                    ].filter(Boolean).join(", ")} still needed before you can go live.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setShowFinishSetupModal(true)}>
                  View checklist
                </Button>
                <Button size="sm" asChild>
                  <Link
                    to={
                      !completionStatus.hasAvailability &&
                      completionStatus.hasAvatar &&
                      completionStatus.hasPrice &&
                      completionStatus.hasDetails
                        ? "/advisor-availability"
                        : "/settings"
                    }
                  >
                    {!completionStatus.hasAvailability &&
                    completionStatus.hasAvatar &&
                    completionStatus.hasPrice &&
                    completionStatus.hasDetails
                      ? "Set Availability"
                      : "Finish Setup"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </motion.div>
          )}

          {/* Profile Visibility Toggle - always shown so advisors can see status */}
          <div className="mb-8">
            <VisibilityToggle
              isListed={advisorProfile?.is_listed ?? false}
              isApproved={isApproved}
              completionStatus={completionStatus}
              pendingBookingsCount={pendingBookingsCount}
              onToggle={async (newValue) => {
                const result = await toggleVisibility(newValue);
                if (result.success) refetchAdvisorProfile();
                return result;
              }}
            />
          </div>


          {/* New Advisor Setup Card - prominent setup prompt when not visible (shown to pending + approved) */}
          {(isPending || isApproved) && !advisorProfile?.is_listed && !advisorProfile?.has_been_visible_before && (
            <div className="mb-8">
              <NewAdvisorSetupCard
                completionStatus={completionStatus}
                isListed={advisorProfile?.is_listed ?? false}
                hasBeenVisibleBefore={advisorProfile?.has_been_visible_before ?? false}
                hasAvailability={completionStatus.hasAvailability}
                portfolioCount={advisorProfile?.portfolio_images?.length || 0}
                isPending={isPending}
                payoutsReady={payoutsReady}
                onToggleVisibility={async () => {
                  const result = await toggleVisibility(true);
                  if (!result.success) {
                    toast({
                      title: "Cannot go live",
                      description: result.error,
                      variant: "destructive",
                    });
                  } else {
                    toast({
                      title: "You're live",
                      description: "Your profile is now visible on the Style Advisors page.",
                    });
                    refetchAdvisorProfile();
                  }
                }}
              />
            </div>
          )}

          {/* Profile Completion Card - only show when visible but profile incomplete */}
          {isApproved && advisorProfile?.is_listed && !completionStatus.isComplete && (
            <div className="mb-8">
              <ProfileCompletionCard 
                completionStatus={completionStatus} 
                isApproved={isApproved} 
              />
            </div>
          )}

          {/* Stripe Connect: required before taking paid bookings */}
          {(isApproved || isPending) && profile && <PayoutSetupCard onStatus={(s) => setPayoutsReady(!!s.transfers_active && !!s.payouts_enabled)} />}

          {isApproved && profile && (
            <div className="mb-8">
              <PendingBookingRequests advisorProfileId={profile.id} onChanged={loadDashboard} />
              <PendingLocationApprovals advisorProfileId={profile.id} />
            </div>
          )}



          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Today's Sessions
                  </CardTitle>
                  <Calendar className="w-4 h-4 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{todayBookings.length}</div>
                  <p className="text-xs text-muted-foreground">
                    {upcomingBookings.length} total upcoming
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Paid Out
                  </CardTitle>
                  <DollarSign className="w-4 h-4 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">
                    ${earnings.available.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    ${earnings.pending.toFixed(2)} on the way
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Earnings
                  </CardTitle>
                  <TrendingUp className="w-4 h-4 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${earnings.total.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">Lifetime earnings</p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Clients
                  </CardTitle>
                  <Users className="w-4 h-4 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{bookings.length}</div>
                  <p className="text-xs text-muted-foreground">Sessions booked</p>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card className="hover:border-gold/50 transition-colors cursor-pointer" onClick={() => navigate("/advisor-availability")}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Calendar className="w-8 h-8 text-gold" />
                    <ArrowRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <CardTitle className="text-lg">Manage Availability</CardTitle>
                  <CardDescription>Set your available time slots for bookings</CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Card className="hover:border-gold/50 transition-colors cursor-pointer" onClick={() => navigate("/advisor/earnings")}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <DollarSign className="w-8 h-8 text-gold" />
                    <ArrowRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <CardTitle className="text-lg">Earnings & Payouts</CardTitle>
                  <CardDescription>See your earnings and payout setup</CardDescription>
                </CardHeader>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card className="hover:border-gold/50 transition-colors cursor-pointer" onClick={() => navigate("/settings")}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <ImageIcon className="w-8 h-8 text-gold" />
                    <ArrowRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <CardTitle className="text-lg">Edit Profile & Portfolio</CardTitle>
                  <CardDescription>Update your bio, photos, and rates</CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          </div>

          {/* Booking link for bio / stories */}
          {(isPending || isApproved) && profile && (
            <BookingLinkCard
              advisorId={profile.id}
              live={isApproved && !!advisorProfile?.is_listed && payoutsReady}
            />
          )}

          {/* Client book (simple CRM) */}
          <AdvisorClientsList bookings={bookings} />

          {/* Admin Messages Inbox */}
          <div className="mb-8">
            <AdminMessagesInbox />
          </div>

          <div className="mb-8">
            <h2 className="font-serif text-2xl mb-6">Upcoming Sessions</h2>
            {upcomingBookings.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No upcoming sessions</p>
                  <p className="text-sm text-muted-foreground mb-6">
                    {isApproved 
                      ? "Make sure you have availability set so clients can book you"
                      : "Once approved, clients will be able to book sessions with you"}
                  </p>
                  <Button variant="outline" asChild>
                    <Link to="/advisor-availability">
                      <Calendar className="w-4 h-4 mr-2" />
                      Set Availability
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {upcomingBookings.slice(0, 5).map((booking) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-background border border-border p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                        {isVirtualBooking(booking) ? (
                          <Video className="w-6 h-6 text-primary" />
                        ) : (
                          <MapPin className="w-6 h-6 text-primary" />
                        )}
                      </div>
                      <div>
                        <p className="font-serif font-normal">
                          {isVirtualBooking(booking) ? "Virtual" : "In-Person"} Session with {booking.client?.full_name || "Client"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(booking.slot.start_time).toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                          })}{" "}
                          at{" "}
                          {new Date(booking.slot.start_time).toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:gap-3 w-full md:w-auto">
                      {isVirtualBooking(booking) ? (
                        <JoinCallButton
                          variant="hero"
                          size="sm"
                          label="Start Call"
                          startTime={booking.slot.start_time}
                          advisorId={profile?.id}
                          onJoin={() => setActiveVideoBooking(booking.id)}
                        />
                      ) : (
                        <Button
                          variant="hero"
                          size="sm"
                          onClick={() => {
                            setModalTab("chat");
                            setSelectedBooking(booking);
                          }}
                        >
                          <MessageCircle className="w-4 h-4 mr-1" />
                          Open Chat
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalTab("details");
                          setSelectedBooking(booking);
                        }}
                      >
                        View Details
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setCancelTarget({ id: booking.id, start: booking.slot.start_time })}
                      >
                        Cancel
                      </Button>

                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <CancelBookingDialog
        bookingId={cancelTarget?.id ?? null}
        appointmentAt={cancelTarget?.start ?? null}
        role="advisor"
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        onCancelled={loadDashboard}
      />
    </Layout>
  );
};

export default AdvisorDashboard;
