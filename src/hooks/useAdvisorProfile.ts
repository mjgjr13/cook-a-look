import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface AdvisorProfile {
  id: string;
  user_id: string;
  application_status: string;
  onboarding_status: string;
  is_listed: boolean;
  is_published: boolean;
  has_been_visible_before: boolean;
  price: number | null;
  bio: string | null;
  portfolio_images: string[] | null;
  specialties: string[] | null;
  years_experience: number | null;
  availability_set: boolean | null;
  onboarding_completed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ProfileCompletionStatus {
  hasAvatar: boolean;
  hasPrice: boolean;
  hasBio: boolean;
  hasDetails: boolean;
  hasAvailability: boolean;
  hasPortfolio: boolean;
  isComplete: boolean;
  completedSteps: number;
  totalSteps: number;
}

interface UseAdvisorProfileResult {
  advisorProfile: AdvisorProfile | null;
  userProfile: {
    avatar_url: string | null;
    full_name: string | null;
    price_per_session: number | null;
    bio: string | null;
    portfolio_images?: string[] | null;
  } | null;
  completionStatus: ProfileCompletionStatus;
  pendingBookingsCount: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  toggleVisibility: (newValue: boolean) => Promise<{ success: boolean; error?: string }>;
}

/**
 * Hook to manage advisor profile, completion status, and visibility toggle
 */
export const useAdvisorProfile = (): UseAdvisorProfileResult => {
  const { user, isLoading: authLoading } = useAuth();
  const [advisorProfile, setAdvisorProfile] = useState<AdvisorProfile | null>(null);
  const [userProfile, setUserProfile] = useState<{
    avatar_url: string | null;
    full_name: string | null;
    price_per_session: number | null;
    bio: string | null;
    location?: string | null;
    languages?: string[] | null;
    portfolio_images?: string[] | null;
  } | null>(null);
  const [pendingBookingsCount, setPendingBookingsCount] = useState(0);
  const [availabilityWindowCount, setAvailabilityWindowCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) {
      setAdvisorProfile(null);
      setUserProfile(null);
      setPendingBookingsCount(0);
      setIsLoading(false);
      return;
    }

    try {
      setError(null);

      // Fetch advisor_profile, user profile, and pending bookings in parallel
      const [advisorResult, profileResult] = await Promise.all([
        supabase
          .from("advisor_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("id, avatar_url, full_name, price_per_session, bio, location, languages, portfolio_images")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (advisorResult.error && advisorResult.error.code !== "PGRST116") {
        throw advisorResult.error;
      }

      if (profileResult.error && profileResult.error.code !== "PGRST116") {
        throw profileResult.error;
      }

      setAdvisorProfile(advisorResult.data as AdvisorProfile | null);
      setUserProfile(profileResult.data);

      // Fetch pending bookings count and availability windows if we have a profile
      if (profileResult.data?.id) {
        const [bookingsRes, windowsRes] = await Promise.all([
          supabase
            .from("bookings")
            .select("id, slot:availability_slots(start_time)")
            .eq("advisor_id", profileResult.data.id)
            .in("status", ["confirmed", "pending"]),
          supabase
            .from("advisor_availability_windows")
            .select("id", { count: "exact", head: true })
            .eq("advisor_id", profileResult.data.id),
        ]);

        if (!bookingsRes.error && bookingsRes.data) {
          const futureBookings = bookingsRes.data.filter(
            (b) => b.slot && new Date(b.slot.start_time) > new Date()
          );
          setPendingBookingsCount(futureBookings.length);
        }

        if (!windowsRes.error) {
          setAvailabilityWindowCount(windowsRes.count ?? 0);
        }
      }
    } catch (err) {
      console.error("Error fetching advisor profile:", err);
      setError(err instanceof Error ? err.message : "Failed to load advisor profile");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [user, authLoading, fetchData]);

  // Calculate completion status
  // hasAvatar is critical for advisor visibility
  const completionStatus: ProfileCompletionStatus = {
    hasAvatar: Boolean(userProfile?.avatar_url && userProfile.avatar_url.trim() !== ""),
    hasPrice: Boolean(userProfile?.price_per_session && userProfile.price_per_session > 0),
    hasBio: Boolean(userProfile?.bio && userProfile.bio.trim().length > 0),
    // Filled in after sign-up, in Settings: bio, location and at least one language.
    hasDetails:
      Boolean(userProfile?.bio && userProfile.bio.trim().length > 0) &&
      Boolean(userProfile?.location && userProfile.location.trim().length > 0) &&
      (userProfile?.languages?.length ?? 0) > 0,
    hasAvailability: Boolean(advisorProfile?.availability_set) || availabilityWindowCount > 0,
    hasPortfolio: (userProfile?.portfolio_images?.length ?? 0) > 0,
    isComplete: false,
    completedSteps: 0,
    totalSteps: 5,
  };

  completionStatus.completedSteps = [
    completionStatus.hasAvatar,
    completionStatus.hasPrice,
    completionStatus.hasDetails,
    completionStatus.hasAvailability,
    completionStatus.hasPortfolio,
  ].filter(Boolean).length;

  completionStatus.isComplete = completionStatus.completedSteps === completionStatus.totalSteps;

  // Toggle visibility function
  const toggleVisibility = async (newValue: boolean): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: "Not signed in" };
    }
    // Self-heal: if the advisor was approved before they had an advisor_profiles
    // row, create one on demand so the visibility toggle works.
    let profile = advisorProfile;
    if (!profile) {
      const { data: created, error: createErr } = await supabase
        .from("advisor_profiles")
        .insert({
          user_id: user.id,
          application_status: "approved",
          onboarding_status: "complete",
          is_listed: false,
          is_published: false,
        })
        .select("*")
        .single();
      if (createErr || !created) {
        return { success: false, error: createErr?.message || "No advisor profile found" };
      }
      profile = created as AdvisorProfile;
      setAdvisorProfile(profile);
    }

    // Block hiding if there are pending bookings
    if (!newValue && pendingBookingsCount > 0) {
      return {
        success: false,
        error: `You have ${pendingBookingsCount} upcoming booking(s). Please complete or cancel them before hiding your profile.`,
      };
    }

    // Block showing if no profile photo
    if (newValue && !completionStatus.hasAvatar) {
      return {
        success: false,
        error: "A profile photo is required to list your profile publicly.",
      };
    }

    // Block showing without portfolio photos (also enforced in the database)
    if (newValue && !completionStatus.hasPortfolio) {
      return {
        success: false,
        error: "Add at least one portfolio photo before going live.",
      };
    }

    // Block showing if profile is not complete
    if (newValue && !completionStatus.isComplete) {
      return {
        success: false,
        error: "Please complete your profile setup before listing.",
      };
    }

    try {
      // Build update payload - set has_been_visible_before on first publish
      const updatePayload: { is_listed: boolean; has_been_visible_before?: boolean } = {
        is_listed: newValue,
      };
      
      // If going visible for the first time, mark as having been visible
      if (newValue && !profile.has_been_visible_before) {
        updatePayload.has_been_visible_before = true;
      }

      const { error: updateError } = await supabase
        .from("advisor_profiles")
        .update(updatePayload)
        .eq("id", profile.id);

      if (updateError) {
        if (/portfolio_required/.test(updateError.message)) {
          return { success: false, error: "Add at least one portfolio photo before going live." };
        }
        throw updateError;
      }

      // Update local state
      setAdvisorProfile((prev) =>
        prev ? { 
          ...prev, 
          is_listed: newValue,
          has_been_visible_before: prev.has_been_visible_before || newValue,
        } : null
      );

      return { success: true };
    } catch (err) {
      console.error("Error toggling visibility:", err);
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to update visibility",
      };
    }
  };

  return {
    advisorProfile,
    userProfile,
    completionStatus,
    pendingBookingsCount,
    isLoading: authLoading || isLoading,
    error,
    refetch: fetchData,
    toggleVisibility,
  };
};

export default useAdvisorProfile;
