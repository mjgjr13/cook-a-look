import { useState, useEffect } from "react";
import GooglePlacesAutocomplete from "@/components/ui/google-places-autocomplete";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import type { Database } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Save, User, Bell, Shield, CreditCard, DollarSign, Loader2, Plus, Minus, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

import PortfolioUpload from "@/components/advisor/PortfolioUpload";
import ProfilePhotoUpload from "@/components/profile/ProfilePhotoUpload";
import MeetingLocationsManager from "@/components/advisor/MeetingLocationsManager";
import { useAdvisorProfile } from "@/hooks/useAdvisorProfile";
import VisibilityToggle from "@/components/advisor/VisibilityToggle";
import { useProfile } from "@/hooks/useProfile";

import CategorySelect, { CLIENT_FOCUS_OPTIONS, USE_CASE_OPTIONS, STYLE_CATEGORY_OPTIONS } from "@/components/advisor/CategorySelect";
import LanguageSelect from "@/components/advisor/LanguageSelect";
import ExperienceSelect, { experienceFromYears, yearsFromExperience } from "@/components/advisor/ExperienceSelect";
import ConciergeMemoryCard from "@/components/profile/ConciergeMemoryCard";
import { containsProfanity, PROFANITY_MESSAGE } from "@/lib/profanity";
import { MIN_HOURLY_RATE } from "@/lib/fees";
import CorporateServicesFields, { type CorporateServicesValue, corporateError, corporateFreeText, corporateFromProfile, corporateToProfile } from "@/components/advisor/CorporateServicesFields";
import { scrollBehavior, whenElement } from "@/lib/scroll";

// Separate component for Security Tab to manage delete account flow
interface SecurityTabProps {
  userId: string | null;
  navigate: ReturnType<typeof useNavigate>;
  toast: ReturnType<typeof useToast>["toast"];
}

const SecurityTab = ({ userId, navigate, toast }: SecurityTabProps) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (!userId) return;
    if (confirmText !== "DELETE") {
      toast({
        title: "Confirmation required",
        description: "Please type DELETE to confirm.",
        variant: "destructive",
      });
      return;
    }
    setIsDeleting(true);
    try {
      // Server-side deletion (supabase/functions/delete-account): removes files,
      // anonymizes the profile, and disables the login in one step.
      const { data, error } = await supabase.functions.invoke("delete-account", {
        body: { confirm: "DELETE" },
      });
      if (error) {
        const ctx = (error as unknown as { context?: Response }).context;
        const body = ctx && typeof ctx.json === "function" ? await ctx.clone().json().catch(() => null) : null;
        throw new Error(body?.error || "We couldn't delete your account. Please contact support@cookalook.com.");
      }
      if (!data?.ok) throw new Error("We couldn't delete your account. Please contact support@cookalook.com.");

      await supabase.auth.signOut();
      toast({
        title: "Account deleted",
        description: "Your personal information has been removed and you've been signed out.",
      });
      navigate("/");
    } catch (err) {
      console.error("Delete account error:", err);
      toast({
        title: "Couldn't delete your account",
        description: err instanceof Error ? err.message : "Please contact support@cookalook.com.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setConfirmText("");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-background border border-border p-6 space-y-6"
    >
      <h2 className="font-serif text-xl">Security Settings</h2>

      <div className="space-y-4">
        <div>
          <Label>Change Password</Label>
          <p className="text-sm text-muted-foreground mb-3">Update your password to keep your account secure</p>
          <Button variant="outline" onClick={() => navigate("/forgot-password")}>
            Reset Password
          </Button>
        </div>

        <Separator />

        <div>
          <Label className="text-destructive">Delete Account</Label>
          <p className="text-sm text-muted-foreground mb-3">
            Delete your account, personal information, and photos. This cannot be undone.
          </p>
          <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
            Delete Account
          </Button>
        </div>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              We'll remove your name, contact details, photos and uploaded documents, and disable your login. Records of past bookings and payments are kept without your personal details, because we need them for accounting and for the other party's records. Please cancel any upcoming sessions first. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4">
            <Label>Type DELETE to confirm</Label>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="mt-2"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={isDeleting || confirmText !== "DELETE"}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Delete Account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
};

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  bio: string;
  location: string;
  is_advisor: boolean;
  avatar_url: string;
  // Advisor-specific fields
  price_per_session: number;
  virtual_available: boolean;
  in_person_available: boolean;
  in_person_surcharge: number;
  personal_philosophy: string;
  instagram_url: string;
  portfolio_url: string;
  portfolio_images: string[];
  languages: string[];
  experience_years?: number | null;
  style_tags: string[];
  target_demographics: string[];
  use_cases: string[];
  // Corporate / B2B (present once migrations 20261006120000/180000 are applied)
  offers_corporate?: boolean;
  corporate_services?: string[];
  corporate_industries?: string | null;
  corporate_virtual_rate?: number | null;
  corporate_in_person_rate?: number | null;
}

const AccountSettings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  // /settings#concierge-memory (linked from the AI Concierge) opens the Security tab.
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== "undefined" && window.location.hash === "#concierge-memory" ? "security" : "profile"
  );
  const { 
    advisorProfile, 
    completionStatus, 
    pendingBookingsCount, 
    toggleVisibility 
  } = useAdvisorProfile();
  const { roles } = useProfile();

  // /settings#portfolio-photos (from the advisor setup checklist) lands on the
  // portfolio photos section once the page has loaded.
  useEffect(() => {
    if (isLoading || typeof window === "undefined" || window.location.hash !== "#portfolio-photos") return;
    setActiveTab("profile");
    return whenElement(
      () => document.getElementById("portfolio-photos"),
      (el) => el.scrollIntoView({ behavior: scrollBehavior(), block: "start" }),
    );
  }, [isLoading]);

  // Check if user is an advisor - advisors don't see rewards tab
  const isAdvisor = roles.isAdvisor;
  const isApprovedAdvisor = roles.isApprovedAdvisor;

  // Notification preferences (local state for now)
  const [notifications, setNotifications] = useState({
    emailBookings: true,
    emailReminders: true,
    emailPromotions: false,
    smsReminders: false,
  });

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        navigate("/signin?redirect=/settings");
        return;
      }

      setUserId(session.user.id);

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", session.user.id)
        .single();

      if (error || !profileData) {
        toast({
          title: "Error loading profile",
          description: "Please try again.",
          variant: "destructive",
        });
        return;
      }

      setProfile(profileData);
      setIsLoading(false);
    };

    loadProfile();
  }, [navigate, toast]);

  // Only show/save the B2B section once the database has the columns.
  const hasCorporateColumns = !!profile && "corporate_virtual_rate" in profile;
  // Raw form value kept separately so partially typed values aren't normalised away.
  const [corporateDraft, setCorporateDraft] = useState<CorporateServicesValue | null>(null);
  const corporateValue = corporateDraft ?? (profile ? corporateFromProfile(profile) : null);
  const corporateValidation = hasCorporateColumns && corporateValue ? corporateError(corporateValue) : null;

  const handleSave = async () => {
    if (!profile) return;
    if (corporateValidation) {
      toast({ title: "Corporate rates needed", description: corporateValidation, variant: "destructive" });
      return;
    }
    if (profile.is_advisor && profile.price_per_session && profile.price_per_session < MIN_HOURLY_RATE) {
      toast({ title: "Hourly rate too low", description: `The minimum hourly rate is $${MIN_HOURLY_RATE}.`, variant: "destructive" });
      return;
    }
    if (containsProfanity(profile.full_name, profile.bio, profile.personal_philosophy, profile.location, corporateValue ? corporateFreeText(corporateValue) : null)) {
      toast({ title: "Offensive language", description: PROFANITY_MESSAGE, variant: "destructive" });
      return;
    }

    setIsSaving(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        location: profile.location,
        price_per_session: profile.price_per_session,
        virtual_available: profile.virtual_available,
        in_person_available: profile.in_person_available,
        in_person_surcharge: profile.in_person_surcharge ?? 0,
        personal_philosophy: profile.personal_philosophy,
        instagram_url: profile.instagram_url,
        portfolio_url: profile.portfolio_url,
        portfolio_images: profile.portfolio_images,
        languages: profile.languages,
        ...(profile.is_advisor ? { experience_years: profile.experience_years ?? null } : {}),
        style_tags: profile.style_tags,
        target_demographics: profile.target_demographics,
        use_cases: profile.use_cases,
        ...(hasCorporateColumns && corporateValue ? corporateToProfile(corporateValue) : {}),
      })
      .eq("id", profile.id);

    setIsSaving(false);

    if (error) {
      toast({
        title: "Error saving changes",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Settings saved",
        description: "Your profile has been updated successfully.",
      });
    }
  };

  const updateProfile = (field: keyof Profile, value: unknown) => {
    if (profile) {
      setProfile({ ...profile, [field]: value });
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading settings...</div>
        </div>
      </Layout>
    );
  }

  // Tabs - rewards tab is removed entirely (clients use dashboard rewards card)
  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    ...(isAdvisor ? [{ id: "availability", label: "Availability", icon: Calendar }] : []),
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
  ];

  // Navigate back to the appropriate dashboard
  const handleBack = () => {
    if (isAdvisor) {
      navigate("/advisor");
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <Layout>
      <section className="py-16 bg-card min-h-screen">
        <div className="container mx-auto px-6 lg:px-8 max-w-4xl">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-serif text-3xl md:text-4xl">
                Account settings
              </h1>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "default" : "outline"}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </Button>
            ))}
          </div>

          {/* Profile Tab */}
          {activeTab === "profile" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
<div className="bg-background border border-border p-6 space-y-6">
                <h2 className="font-serif text-xl">Profile Photo</h2>
                
                {userId && profile && (
                  <ProfilePhotoUpload
                    currentPhotoUrl={profile.avatar_url}
                    userId={userId}
                    profileId={profile.id}
                    userName={profile.full_name}
                    isAdvisor={profile.is_advisor}
                    isListed={advisorProfile?.is_listed ?? false}
                    onPhotoUpdated={(newUrl) => {
                      updateProfile("avatar_url", newUrl);
                    }}
                    size="lg"
                    showGuidance={profile.is_advisor}
                  />
                )}
              </div>

              <div className="bg-background border border-border p-6 space-y-6">
                <h2 className="font-serif text-xl">Personal Information</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={profile?.full_name || ""}
                      onChange={(e) => updateProfile("full_name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      value={profile?.email || ""}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <GooglePlacesAutocomplete
                      id="location"
                      citiesOnly
                      value={profile?.location || ""}
                      onChange={(text) => updateProfile("location", text)}
                      onSelect={() => {}}
                      placeholder="City, Country"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    value={profile?.bio || ""}
                    onChange={(e) => updateProfile("bio", e.target.value)}
                    placeholder="Tell us about yourself..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Advisor-specific settings */}
              {profile?.is_advisor && (
                <div className="space-y-6">
                  {/* Visibility Toggle for approved advisors - always show in settings */}
                  {isApprovedAdvisor && (
                    <VisibilityToggle
                      isListed={advisorProfile?.is_listed ?? false}
                      isApproved={isApprovedAdvisor}
                      completionStatus={completionStatus}
                      pendingBookingsCount={pendingBookingsCount}
                      onToggle={toggleVisibility}
                    />
                  )}

                  <div className="bg-background border border-border p-6 space-y-6">
                    <h2 className="font-serif text-xl">Advisor Settings</h2>

                  {/* Payout Info Box - Hide percentage from advisors */}
                  <div className="bg-muted/50 border border-border rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <CreditCard className="w-5 h-5 text-gold mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">Your Earnings</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          The price you set is what clients pay. Your payout is calculated after platform fees are deducted.
                          Funds are released 48 hours after successful sessions.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="price">Hourly Rate ($)</Label>
                      <Input
                        id="price"
                        type="number"
                        min={MIN_HOURLY_RATE}
                        step={1}
                        value={profile?.price_per_session || ""}
                        // Whole dollars only (no cents).
                        onChange={(e) => updateProfile("price_per_session", parseInt(e.target.value, 10) || 0)}
                      />
                      {profile?.price_per_session && profile.price_per_session > 0 && (
                        <p className="text-sm text-muted-foreground">
                          Your payout: <span className="font-semibold text-green-600">${(profile.price_per_session * 0.85).toFixed(2)}</span> per hour on pay as you go (clients book 1–3 hours per session). Monthly plans lower the fee: see Earnings.
                        </p>
                      )}
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Virtual Sessions</Label>
                        <p className="text-sm text-muted-foreground">Offer online video consultations</p>
                      </div>
                      <Switch
                        checked={profile?.virtual_available ?? true}
                        onCheckedChange={(checked) => updateProfile("virtual_available", checked)}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>In-Person Sessions</Label>
                        <p className="text-sm text-muted-foreground">Offer face-to-face consultations</p>
                      </div>
                      <Switch
                        checked={profile?.in_person_available ?? false}
                        onCheckedChange={(checked) => {
                          updateProfile("in_person_available", checked);
                          // Default surcharge to $25 the first time in-person is enabled
                          if (checked && (profile?.in_person_surcharge ?? null) === null) {
                            updateProfile("in_person_surcharge", 25);
                          }
                        }}
                      />
                    </div>

                    {profile?.in_person_available && (() => {
                      const surcharge = profile?.in_person_surcharge ?? 25;
                      const setSurcharge = (v: number) => {
                        const clamped = Math.max(0, Math.min(100, Math.round(v / 5) * 5));
                        updateProfile("in_person_surcharge", clamped);
                      };
                      return (
                        <div className="space-y-4 pl-2 border-l-2 border-border">
                          <div className="space-y-2">
                            <Label>In-Person Surcharge</Label>
                            <div className="flex items-center gap-3">
                              <div className="flex-1 flex items-center justify-center h-11 px-4 rounded-md border border-input bg-background font-medium text-lg">
                                ${surcharge}
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-11 w-11 shrink-0"
                                onClick={() => setSurcharge(surcharge - 5)}
                                disabled={surcharge <= 0}
                                aria-label="Decrease surcharge"
                              >
                                <Minus className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-11 w-11 shrink-0"
                                onClick={() => setSurcharge(surcharge + 5)}
                                disabled={surcharge >= 100}
                                aria-label="Increase surcharge"
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Flat fee added to in-person bookings on top of your hourly rate. Adjust in $5 increments (max $100, or set to $0 for no surcharge).
                            </p>
                          </div>
                          <MeetingLocationsManager advisorProfileId={profile?.id ?? null} />
                        </div>
                      );
                    })()}
                  </div>

                  <Separator />

                  <ExperienceSelect
                    value={experienceFromYears(profile?.experience_years)}
                    onChange={(value) => updateProfile("experience_years", yearsFromExperience(value))}
                    required={false}
                  />

                  <Separator />

                  {/* Languages */}
                  <LanguageSelect
                    selected={profile?.languages || []}
                    onChange={(languages) => updateProfile("languages", languages)}
                    required={false}
                  />

                  <Separator />

                  {/* Merged Styles & Occasions + Client Focus */}
                  <div className="space-y-6">
                    <CategorySelect
                      label="Styles & Occasions"
                      description="Select the styles and occasions you specialize in"
                      options={STYLE_CATEGORY_OPTIONS}
                      selected={profile?.style_tags || []}
                      onChange={(selected) => {
                        updateProfile("style_tags", selected);
                        updateProfile("use_cases", selected);
                      }}
                    />

                    <CategorySelect
                      label="Who Do You Style?"
                      description="Select the client groups you specialize in"
                      options={CLIENT_FOCUS_OPTIONS}
                      selected={profile?.target_demographics || []}
                      onChange={(selected) => updateProfile("target_demographics", selected)}
                    />

                    {hasCorporateColumns && corporateValue && (
                      <CorporateServicesFields
                        value={corporateValue}
                        onChange={setCorporateDraft}
                        error={corporateValidation}
                      />
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="philosophy">Personal Philosophy</Label>
                    <Textarea
                      id="philosophy"
                      value={profile?.personal_philosophy || ""}
                      onChange={(e) => updateProfile("personal_philosophy", e.target.value)}
                      placeholder="Share your styling philosophy..."
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="instagram">Instagram URL</Label>
                      <Input
                        id="instagram"
                        value={profile?.instagram_url || ""}
                        onChange={(e) => updateProfile("instagram_url", e.target.value)}
                        placeholder="https://instagram.com/..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="portfolio">Portfolio URL</Label>
                      <Input
                        id="portfolio"
                        value={profile?.portfolio_url || ""}
                        onChange={(e) => updateProfile("portfolio_url", e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Portfolio Photos (linked as /settings#portfolio-photos) */}
                  {userId && (
                    <div id="portfolio-photos" className="scroll-mt-24">
                    <PortfolioUpload
                      userId={userId}
                      currentImages={profile?.portfolio_images || []}
                      onImagesChange={(images) => {
                        updateProfile("portfolio_images", images);
                        // Save photos and their order straight away (uploads and
                        // deletes already happen immediately in storage).
                        if (profile?.id) {
                          supabase
                            .from("profiles")
                            .update({ portfolio_images: images })
                            .eq("id", profile.id)
                            .then(({ error }) => {
                              if (error) {
                                toast({ title: "Couldn't save your portfolio", description: error.message, variant: "destructive" });
                              }
                            });
                        }
                      }}
                    />
                    </div>
                  )}

                  <Separator />

                  {/* Earnings Link */}
                  <div className="bg-muted/50 border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-start gap-3">
                        <DollarSign className="w-5 h-5 text-gold mt-0.5" />
                        <div>
                          <p className="font-medium text-sm">Earnings & Payouts</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            View your earnings, set up payouts, and track payment history.
                          </p>
                        </div>
                      </div>
                      <Button variant="outline" onClick={() => navigate("/advisor/earnings")}>
                        View Earnings
                      </Button>
                    </div>
                    </div>
                  </div>
                </div>
              )}

              <Button onClick={handleSave} disabled={isSaving} className="w-full md:w-auto">
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </motion.div>
          )}

          {/* Availability Tab (advisors only) */}
          {activeTab === "availability" && isAdvisor && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-background border border-border p-6 space-y-6"
            >
              <div className="flex items-start gap-3">
                <Calendar className="w-6 h-6 text-gold mt-1" />
                <div>
                  <h2 className="font-serif text-xl">Availability</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Set your weekly working hours, breaks, and date-specific overrides.
                    Clients can only book within the windows you define.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-4 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p className="font-medium text-sm">
                    {completionStatus.hasAvailability
                      ? "Your weekly hours are set."
                      : "You haven't set any weekly hours yet."}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Open the availability editor to add hours, breaks, and date overrides.
                  </p>
                </div>
                <Button onClick={() => navigate("/advisor-availability")}>
                  <Calendar className="w-4 h-4 mr-2" />
                  Manage Availability
                </Button>
              </div>
            </motion.div>
          )}



          {/* Notifications Tab */}
          {activeTab === "notifications" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-background border border-border p-6 space-y-6"
            >
              <h2 className="font-serif text-xl">Notification Preferences</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Booking Confirmations</Label>
                    <p className="text-sm text-muted-foreground">Receive emails when sessions are booked</p>
                  </div>
                  <Switch
                    checked={notifications.emailBookings}
                    onCheckedChange={(checked) => setNotifications({ ...notifications, emailBookings: checked })}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Session Reminders</Label>
                    <p className="text-sm text-muted-foreground">Get reminded before your sessions</p>
                  </div>
                  <Switch
                    checked={notifications.emailReminders}
                    onCheckedChange={(checked) => setNotifications({ ...notifications, emailReminders: checked })}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Promotional Emails</Label>
                    <p className="text-sm text-muted-foreground">Receive updates about new features and offers</p>
                  </div>
                  <Switch
                    checked={notifications.emailPromotions}
                    onCheckedChange={(checked) => setNotifications({ ...notifications, emailPromotions: checked })}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>SMS Reminders</Label>
                    <p className="text-sm text-muted-foreground">Get text message reminders for sessions</p>
                  </div>
                  <Switch
                    checked={notifications.smsReminders}
                    onCheckedChange={(checked) => setNotifications({ ...notifications, smsReminders: checked })}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Security Tab */}
          {activeTab === "security" && (
            <>
              <ConciergeMemoryCard userId={userId} />
              <SecurityTab userId={userId} navigate={navigate} toast={toast} />
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default AccountSettings;
