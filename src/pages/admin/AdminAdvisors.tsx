import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { isSampleAdvisor } from "@/lib/sampleAdvisors";
import { Button } from "@/components/ui/button";
import { safeExternalUrl } from "@/lib/safeUrl";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Instagram,
  ExternalLink,
  User,
  Shield,
  RefreshCw,
  UserX,
  Trash2,
  MessageSquare,
  Ban,
  UserCheck,
  Mail,
  Image as ImageIcon,
  AlertTriangle,
} from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import AdvisorDetailModal from "@/components/admin/AdvisorDetailModal";
import CorporateServicesSummary from "@/components/admin/CorporateServicesSummary";

interface AdvisorApplication {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth?: string | null;
  specialty: string;
  experience: string | null;
  bio: string;
  virtual: boolean;
  in_person: boolean;
  instagram: string;
  tiktok: string | null;
  linkedin: string | null;
  portfolio: string | null;
  selfie_url: string | null;
  id_document_url: string | null;
  selfie_storage_path?: string | null;
  id_document_storage_path?: string | null;
  liveness_verified: boolean;
  status: "pending" | "approved" | "denied";
  admin_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  // From profile
  profile_avatar_url?: string | null;
  offers_corporate?: boolean | null;
  corporate_services?: string[] | null;
  corporate_industries?: string | null;
  corporate_starting_price?: number | null;
}

interface ActiveAdvisor {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  specialty: string | null;
  avatar_url: string | null;
  is_demo: boolean;
  advisor_approved: boolean;
  advisor_status: string | null;
  is_suspended?: boolean;
  created_at: string;
  // From advisor_profiles
  is_listed?: boolean;
  application_status?: string;
}

const AdminAdvisors = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("applications");
  const [applications, setApplications] = useState<AdvisorApplication[]>([]);
  const [activeAdvisors, setActiveAdvisors] = useState<ActiveAdvisor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [selectedApplication, setSelectedApplication] = useState<AdvisorApplication | null>(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"approve" | "deny" | null>(null);
  // Fresh, short-lived links to the private selfie / ID images, made when an
  // application is opened (admins can read the private verifications bucket).
  const [verificationImages, setVerificationImages] = useState<{ selfie: string | null; id: string | null; loading: boolean }>({
    selfie: null,
    id: null,
    loading: false,
  });
  // Approval requires a human comparison of the live selfie against the ID photo.
  const [identityConfirmed, setIdentityConfirmed] = useState(false);

  // Advisor detail modal
  const [selectedAdvisorDetail, setSelectedAdvisorDetail] = useState<ActiveAdvisor | null>(null);

  // Message dialog state
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [messageRecipient, setMessageRecipient] = useState<{ userId: string; email: string; name: string } | null>(null);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Delete/suspend confirm state
  const [advisorToDelete, setAdvisorToDelete] = useState<ActiveAdvisor | null>(null);
  const [advisorToSuspend, setAdvisorToSuspend] = useState<ActiveAdvisor | null>(null);
  // Sample advisors to remove from the site (one, or all when bulk-removing)
  const [samplesToRemove, setSamplesToRemove] = useState<ActiveAdvisor[] | null>(null);

  // Load applications and advisors together so every tab count is right on arrival.
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      {
        // Fetch applications with profile data for avatar
        const { data, error } = await supabase
          .from("advisor_applications")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;
        
        // Fetch profile avatars for applications
        const userIds = (data || []).map(app => app.user_id);
        // select("*") so this keeps working whether or not the B2B columns exist yet
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("*")
          .in("user_id", userIds);

        const profileMap = new Map(
          (profilesData || []).map(p => [p.user_id, p as typeof p & Partial<AdvisorApplication>])
        );

        // Filter to only show pending/denied (not in Active Advisors)
        const enrichedApplications = (data as AdvisorApplication[])?.map(app => ({
          ...app,
          profile_avatar_url: profileMap.get(app.user_id)?.avatar_url || null,
          offers_corporate: profileMap.get(app.user_id)?.offers_corporate ?? false,
          corporate_services: profileMap.get(app.user_id)?.corporate_services ?? [],
          corporate_industries: profileMap.get(app.user_id)?.corporate_industries ?? null,
          corporate_starting_price: profileMap.get(app.user_id)?.corporate_starting_price ?? null,
        })).filter(app => 
          app.status === "pending" || app.status === "denied"
        ) || [];
        
        setApplications(enrichedApplications);
      }
      {
        // Fetch ALL advisors (approved, not approved, etc.)
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, user_id, full_name, email, specialty, avatar_url, is_demo, advisor_approved, advisor_status, created_at")
          .eq("is_advisor", true)
          .order("created_at", { ascending: false });

        if (profilesError) throw profilesError;

        // Fetch advisor_profiles for is_listed status
        const { data: advisorProfiles } = await supabase
          .from("advisor_profiles")
          .select("user_id, is_listed, application_status");

        const advisorProfileMap = new Map(
          (advisorProfiles || []).map(ap => [ap.user_id, ap])
        );

        const enrichedAdvisors: ActiveAdvisor[] = (profiles || []).map(p => {
          const ap = advisorProfileMap.get(p.user_id);
          return {
            ...p,
            is_listed: ap?.is_listed ?? (p.advisor_approved === true),
            application_status: ap?.application_status ?? 
              (p.advisor_approved ? "approved" : "pending"),
            is_suspended: p.advisor_status === "suspended",
            is_demo: isSampleAdvisor(p),
          };
        });

        // Show ALL advisors, not just approved ones
        setActiveAdvisors(enrichedAdvisors);
      }
    } catch (err) {
      console.error("Error loading data:", err);
      toast.error("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  // Storage path for a verification image: the saved path, else a bare path
  // stored in the URL column, else the path inside an (expired) signed URL.
  const verificationPath = (path?: string | null, url?: string | null): string | null => {
    if (path) return path;
    if (!url) return null;
    if (!/^https?:\/\//.test(url)) return url;
    const m = url.match(/\/object\/sign\/verifications\/([^?]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  };

  const loadVerificationImages = async (app: AdvisorApplication) => {
    setVerificationImages({ selfie: null, id: null, loading: true });
    const sign = async (path: string | null, fallbackUrl: string | null) => {
      if (!path) return fallbackUrl;
      const { data } = await supabase.storage.from("verifications").createSignedUrl(path, 60 * 30);
      return data?.signedUrl ?? fallbackUrl;
    };
    const [selfie, id] = await Promise.all([
      sign(verificationPath(app.selfie_storage_path, app.selfie_url), app.selfie_url),
      sign(verificationPath(app.id_document_storage_path, app.id_document_url), app.id_document_url),
    ]);
    setVerificationImages({ selfie, id, loading: false });
  };

  const handleReviewApplication = (app: AdvisorApplication) => {
    setSelectedApplication(app);
    setAdminNotes(app.admin_notes || "");
    setIdentityConfirmed(false);
    setIsReviewDialogOpen(true);
    loadVerificationImages(app);
  };

  const handleApprove = async () => {
    if (!selectedApplication) return;
    setIsProcessing(true);

    try {
      // Update application status
      const { error: appError } = await supabase
        .from("advisor_applications")
        .update({
          status: "approved",
          admin_notes: adminNotes,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", selectedApplication.id);

      if (appError) throw appError;

      // Get the user profile by user_id
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("id, user_id")
        .eq("user_id", selectedApplication.user_id)
        .single();

      if (userProfile) {
        // Update profiles table - set advisor_approved to true for verified badge
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            is_advisor: true,
            advisor_approved: true,
            advisor_status: "approved",
            specialty: selectedApplication.specialty,
            bio: selectedApplication.bio,
            instagram_url: selectedApplication.instagram,
            portfolio_url: selectedApplication.portfolio,
            full_name: `${selectedApplication.first_name} ${selectedApplication.last_name}`,
            verified: true,
            verification_status: "approved",
          })
          .eq("id", userProfile.id);

        if (profileError) throw profileError;

        // Upsert advisor_profiles table - initially hidden until advisor toggles on
        const { error: advisorProfileError } = await supabase
          .from("advisor_profiles")
          .upsert({
            user_id: userProfile.user_id,
            application_status: "approved",
            onboarding_status: "complete",
            is_listed: false,
            is_published: false,
            bio: selectedApplication.bio,
          }, {
            onConflict: "user_id",
          });

        if (advisorProfileError) {
          console.error("Error updating advisor_profiles:", advisorProfileError);
        }

        // Update user role to advisor_active
        const { error: roleError } = await supabase
          .from("user_roles")
          .upsert({
            user_id: userProfile.user_id,
            role: "advisor_active",
          }, {
            onConflict: "user_id,role",
          });

        if (roleError) {
          console.error("Error updating user role:", roleError);
        }
      }

      toast.success("Application approved!");
      setIsReviewDialogOpen(false);
      setConfirmAction(null);
      loadData();
    } catch (err) {
      console.error("Error approving application:", err);
      toast.error("Failed to approve application");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeny = async () => {
    if (!selectedApplication) return;
    setIsProcessing(true);

    try {
      const { error: appError } = await supabase
        .from("advisor_applications")
        .update({
          status: "denied",
          admin_notes: adminNotes,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", selectedApplication.id);

      if (appError) throw appError;

      const { data: userProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", selectedApplication.user_id)
        .single();

      if (userProfile) {
        await supabase
          .from("profiles")
          .update({
            advisor_approved: false,
            advisor_status: "rejected",
          })
          .eq("id", userProfile.id);
      }

      toast.success("Application denied");
      setIsReviewDialogOpen(false);
      setConfirmAction(null);
      loadData();
    } catch (err) {
      console.error("Error denying application:", err);
      toast.error("Failed to deny application");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSuspendAdvisor = async () => {
    if (!advisorToSuspend) return;
    setIsProcessing(true);

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          advisor_approved: false,
          advisor_status: "suspended",
        })
        .eq("id", advisorToSuspend.id);

      if (profileError) throw profileError;

      if (advisorToSuspend.user_id) {
        await supabase
          .from("advisor_profiles")
          .update({
            is_listed: false,
          })
          .eq("user_id", advisorToSuspend.user_id);
      }

      toast.success("Advisor suspended.");
      setAdvisorToSuspend(null);
      loadData();
    } catch (err) {
      console.error("Error suspending advisor:", err);
      toast.error("Failed to suspend advisor");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnsuspendAdvisor = async (advisor: ActiveAdvisor) => {
    setIsProcessing(true);

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          advisor_status: "approved",
        })
        .eq("id", advisor.id);

      if (profileError) throw profileError;

      toast.success("Advisor unsuspended.");
      loadData();
    } catch (err) {
      console.error("Error unsuspending advisor:", err);
      toast.error("Failed to unsuspend advisor");
    } finally {
      setIsProcessing(false);
    }
  };

  // Removes sample advisors from the public site by turning off their advisor
  // listing. Nothing is deleted, so this can be undone from the database.
  const handleRemoveSamples = async () => {
    if (!samplesToRemove?.length) return;
    setIsProcessing(true);
    try {
      const ids = samplesToRemove.map((a) => a.id);
      const userIds = samplesToRemove.map((a) => a.user_id).filter(Boolean) as string[];
      const { error } = await supabase
        .from("profiles")
        .update({ is_advisor: false, advisor_approved: false })
        .in("id", ids);
      if (error) throw error;
      if (userIds.length) {
        await supabase.from("advisor_profiles").update({ is_listed: false }).in("user_id", userIds);
      }
      toast.success(
        ids.length === 1 ? "Sample advisor removed from the site." : `${ids.length} sample advisors removed from the site.`
      );
      setSamplesToRemove(null);
      loadData();
    } catch (err) {
      console.error("Error removing sample advisors:", err);
      toast.error("Failed to remove sample advisors");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteAdvisor = async () => {
    if (!advisorToDelete) return;
    setIsProcessing(true);

    try {
      if (advisorToDelete.user_id) {
        await supabase
          .from("advisor_profiles")
          .delete()
          .eq("user_id", advisorToDelete.user_id);
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          is_advisor: false,
          advisor_approved: false,
          advisor_status: null,
          specialty: null,
        })
        .eq("id", advisorToDelete.id);

      if (profileError) throw profileError;

      toast.success("Advisor account deleted.");
      setAdvisorToDelete(null);
      loadData();
    } catch (err) {
      console.error("Error deleting advisor:", err);
      toast.error("Failed to delete advisor account");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenMessageDialog = (advisor: ActiveAdvisor) => {
    setMessageRecipient({
      userId: advisor.user_id,
      email: advisor.email || "",
      name: advisor.full_name || "Advisor",
    });
    setMessageSubject("");
    setMessageContent("");
    setMessageDialogOpen(true);
  };

  const handleSendMessage = async () => {
    if (!messageRecipient || !messageContent.trim()) return;
    setIsSendingMessage(true);

    try {
      // Get current admin user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Insert message into admin_messages table
      const { error } = await supabase.from("admin_messages").insert({
        sender_id: user.id,
        recipient_id: messageRecipient.userId,
        subject: messageSubject || "Message from Admin",
        message: messageContent.trim(),
      });

      if (error) throw error;

      toast.success(`Message sent to ${messageRecipient.name}`);
      setMessageDialogOpen(false);
      setMessageContent("");
      setMessageSubject("");
      setMessageRecipient(null);
    } catch (err) {
      console.error("Error sending message:", err);
      toast.error("Failed to send message");
    } finally {
      setIsSendingMessage(false);
    }
  };

  const filteredApplications = applications.filter((app) => {
    const matchesSearch =
      `${app.first_name} ${app.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = app.status === (activeTab === "denied" ? "denied" : "pending");
    return matchesSearch && matchesStatus;
  });

  const filteredAdvisors = activeAdvisors.filter((advisor) =>
    (advisor.full_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (advisor.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Separate active (visible) from inactive (approved but hidden or not yet approved)
  const visibleAdvisors = filteredAdvisors.filter(a => 
    a.application_status === "approved" && a.is_listed && !a.is_suspended
  );
  const hiddenAdvisors = filteredAdvisors.filter(a => 
    a.application_status === "approved" && (!a.is_listed || a.is_suspended)
  );
  const pendingAdvisors = filteredAdvisors.filter(a => 
    a.application_status !== "approved" && !a.is_demo
  );
  const demoAdvisors = filteredAdvisors.filter(a => a.is_demo);

  if (isLoading) {
    return (
      <Layout>
        <section className="py-16 bg-background">
          <div className="container mx-auto px-6 lg:px-8">
            <Skeleton className="h-12 w-64 mb-8" />
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  const renderAdvisorRow = (advisor: ActiveAdvisor, statusBadge: React.ReactNode) => (
    <motion.div
      key={advisor.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border p-4 rounded-lg hover:border-primary/30 transition-colors"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div 
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
          onClick={() => setSelectedAdvisorDetail(advisor)}
        >
          <Avatar className="w-10 h-10 shrink-0">
            <AvatarImage src={advisor.avatar_url || undefined} />
            <AvatarFallback>
              {(advisor.full_name || "A").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
              <h3 className="font-sans font-medium">{advisor.full_name || "Unnamed"}</h3>
              {advisor.is_demo && <Badge variant="outline">Demo</Badge>}
              {statusBadge}
            </div>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
              {advisor.email} • {advisor.specialty || "No specialty"}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-1 border-t border-border pt-2 sm:shrink-0 sm:gap-2 sm:border-0 sm:pt-0 [&>button]:h-10 [&>button]:min-w-10 sm:[&>button]:h-9 sm:[&>button]:min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenMessageDialog(advisor)}
            title="Message advisor"
          >
            <MessageSquare className="w-4 h-4" />
          </Button>
          {advisor.is_suspended ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleUnsuspendAdvisor(advisor)}
              className="gap-1"
            >
              <UserCheck className="w-4 h-4" />
              Unsuspend
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAdvisorToSuspend(advisor)}
              className="text-orange-500 hover:text-orange-600 hover:bg-orange-50"
              title="Suspend advisor"
            >
              <Ban className="w-4 h-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAdvisorToDelete(advisor)}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            title="Delete advisor"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );

  return (
    <Layout>
      <section className="py-16 bg-background">
        <div className="container mx-auto px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="font-serif text-3xl md:text-4xl">Advisor Management</h1>
                <p className="text-muted-foreground font-sans text-sm">
                  Review applications and manage advisor profiles
                </p>
              </div>
            </div>
            <Button onClick={loadData} variant="outline" size="sm" className="gap-2 self-start sm:self-auto">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 grid h-11 w-full grid-cols-3 sm:inline-flex sm:h-10 sm:w-auto">
              <TabsTrigger value="applications" className="h-full gap-2 px-2 sm:px-3">
                <Clock className="hidden w-4 h-4 sm:block" />
                Pending
                {applications.filter((a) => a.status === "pending").length > 0 && (
                  <Badge variant="destructive" className="ml-1">
                    {applications.filter((a) => a.status === "pending").length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="denied" className="h-full gap-2 px-2 sm:px-3">
                <XCircle className="hidden w-4 h-4 sm:block" />
                Denied
              </TabsTrigger>
              <TabsTrigger value="active" className="h-full gap-2 px-2 sm:px-3">
                <UserCheck className="hidden w-4 h-4 sm:block" />
                All<span className="sr-only sm:not-sr-only"> Advisors</span>
                <Badge variant="secondary" className="ml-1">
                  {activeAdvisors.length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            {/* Search and filters */}
            <div className="flex gap-4 mb-6">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

            </div>

            <TabsContent value={activeTab === "denied" ? "denied" : "applications"}>
              {filteredApplications.length === 0 ? (
                <div className="text-center py-16 border border-dashed border-border rounded-lg">
                  <p className="text-muted-foreground">
                    {activeTab === "denied" ? "No denied applications" : "No pending applications"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredApplications.map((app, index) => (
                    <motion.div
                      key={app.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-card border border-border p-4 hover:border-primary/30 transition-colors"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <Avatar className="w-12 h-12 shrink-0">
                            <AvatarImage src={app.profile_avatar_url || undefined} />
                            <AvatarFallback>
                              {app.first_name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-2">
                              <h3 className="font-sans font-medium">
                                {app.first_name} {app.last_name}
                              </h3>
                              <Badge
                                variant={
                                  app.status === "approved"
                                    ? "default"
                                    : app.status === "denied"
                                    ? "destructive"
                                    : "secondary"
                                }
                              >
                                {app.status}
                              </Badge>
                              {app.liveness_verified && (
                                <Badge variant="outline" className="gap-1">
                                  <Shield className="w-3 h-3" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mb-1 [overflow-wrap:anywhere]">
                              {app.email} • {app.specialty}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Applied {format(new Date(app.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:shrink-0">
                          {app.instagram && (
                            <a
                              href={`https://instagram.com/${app.instagram.replace("@", "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${app.first_name} on Instagram`}
                              className="grid h-11 w-11 place-items-center border border-border hover:bg-secondary sm:h-9 sm:w-9 sm:border-0"
                            >
                              <Instagram className="w-4 h-4" />
                            </a>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReviewApplication(app)}
                            className="h-11 flex-1 gap-2 sm:h-9 sm:flex-none"
                          >
                            <Eye className="w-4 h-4" />
                            Review
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="active">
              {/* Active (Visible) Advisors */}
              <div className="mb-8">
                <h3 className="font-sans font-medium text-lg mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-primary" />
                  Active & Visible ({visibleAdvisors.length})
                </h3>
                {visibleAdvisors.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-border rounded-lg">
                    <p className="text-muted-foreground">No advisors currently visible</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visibleAdvisors.map((advisor) => 
                      renderAdvisorRow(advisor, (
                        <Badge variant="default" className="bg-primary gap-1">
                          <Eye className="w-3 h-3" />
                          Active
                        </Badge>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Inactive (Hidden/Suspended) Advisors */}
              <div className="mb-8">
                <h3 className="font-sans font-medium text-lg mb-4 flex items-center gap-2">
                  <UserX className="w-5 h-5 text-muted-foreground" />
                  Approved but Hidden / Suspended ({hiddenAdvisors.length})
                </h3>
                {hiddenAdvisors.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-border rounded-lg">
                    <p className="text-muted-foreground">No hidden or suspended advisors</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {hiddenAdvisors.map((advisor) => 
                      renderAdvisorRow(advisor, advisor.is_suspended ? (
                        <Badge variant="destructive" className="bg-orange-500 gap-1">
                          <Ban className="w-3 h-3" />
                          Suspended
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Pending / Not Yet Approved */}
              {pendingAdvisors.length > 0 && (
                <div className="mb-8">
                  <h3 className="font-sans font-medium text-lg mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-yellow-500" />
                    Pending Approval ({pendingAdvisors.length})
                  </h3>
                  <div className="space-y-3">
                    {pendingAdvisors.map((advisor) => 
                      renderAdvisorRow(advisor, (
                        <Badge variant="outline" className="border-yellow-500 text-yellow-600">
                          Pending
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Demo Advisors */}
              {demoAdvisors.length > 0 && (
                <div>
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="font-sans font-medium text-lg flex items-center gap-2">
                      <User className="w-5 h-5 text-blue-500" />
                      Sample Advisors ({demoAdvisors.length})
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive/40 hover:bg-destructive/10"
                      onClick={() => setSamplesToRemove(demoAdvisors)}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Remove all sample advisors
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Sample profiles are labeled "Sample profile" on the site, show no ratings, and send visitors to the
                    waitlist instead of checkout. Remove them once real advisors are live.
                  </p>
                  <div className="space-y-3">
                    {demoAdvisors.map((advisor) => (
                      <div key={advisor.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="flex-1 min-w-0">
                          {renderAdvisorRow(advisor, <Badge variant="outline">Sample</Badge>)}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSamplesToRemove([advisor])}
                          title="Remove this sample advisor from the site"
                          className="h-10 self-end sm:h-9 sm:self-auto"
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Advisor Detail Modal */}
      <AdvisorDetailModal
        isOpen={!!selectedAdvisorDetail}
        onClose={() => setSelectedAdvisorDetail(null)}
        advisorId={selectedAdvisorDetail?.id || ""}
        userId={selectedAdvisorDetail?.user_id || ""}
      />

      {/* Review Application Dialog */}
      <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90svh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle>Review Application</DialogTitle>
            <DialogDescription>
              Review the applicant's information and verification documents
            </DialogDescription>
          </DialogHeader>

          {selectedApplication && (
            <div className="space-y-6">
              {/* Profile Photo */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex-shrink-0">
                  <Label className="text-muted-foreground text-xs mb-2 block">Profile Photo</Label>
                  {selectedApplication.profile_avatar_url ? (
                    <Avatar className="w-20 h-20">
                      <AvatarImage src={selectedApplication.profile_avatar_url} />
                      <AvatarFallback className="text-2xl">
                        {selectedApplication.first_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center">
                      <User className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {/* Basic Info */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div className="col-span-2 sm:col-span-1">
                      <Label className="text-muted-foreground text-xs">Name</Label>
                      <p className="font-medium">
                        {selectedApplication.first_name} {selectedApplication.last_name}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <Label className="text-muted-foreground text-xs">Email</Label>
                      <p>{selectedApplication.email}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">Phone</Label>
                      <p>{selectedApplication.phone || "Not provided"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">Date of birth</Label>
                      <p>
                        {selectedApplication.date_of_birth
                          ? `${new Date(`${selectedApplication.date_of_birth}T00:00:00`).toLocaleDateString()} (age ${Math.floor(
                              (Date.now() - new Date(`${selectedApplication.date_of_birth}T00:00:00`).getTime()) / 31557600000,
                            )})`
                          : "Not provided"}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <Label className="text-muted-foreground text-xs">Specialty</Label>
                      <p>{selectedApplication.specialty}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div>
                <Label className="text-muted-foreground text-xs">Bio</Label>
                <p className="text-sm mt-1">{selectedApplication.bio}</p>
              </div>

              <CorporateServicesSummary
                offersCorporate={selectedApplication.offers_corporate}
                services={selectedApplication.corporate_services}
                industries={selectedApplication.corporate_industries}
                startingPrice={selectedApplication.corporate_starting_price}
              />

              {/* Social Links */}
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {selectedApplication.instagram && (
                  <a
                    href={`https://instagram.com/${selectedApplication.instagram.replace("@", "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <Instagram className="w-4 h-4" />
                    {selectedApplication.instagram}
                  </a>
                )}
                {safeExternalUrl(selectedApplication.portfolio) && (
                  <a
                    href={safeExternalUrl(selectedApplication.portfolio)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Portfolio
                  </a>
                )}
              </div>

              {/* Identity check: live selfie vs government ID, compared by eye */}
              <div>
                <Label className="text-muted-foreground text-xs mb-2 block">
                  Identity check: is the person in the live selfie the same as on the ID?
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {([
                    ["Live selfie", verificationImages.selfie, "aspect-[3/4]"],
                    ["Government ID", verificationImages.id, "aspect-[3/4]"],
                  ] as const).map(([label, src, aspect]) => (
                    <div key={label} className="border border-border rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-2">{label}</p>
                      {verificationImages.loading ? (
                        <div className={`${aspect} bg-muted animate-pulse rounded`} />
                      ) : src ? (
                        <a href={src} target="_blank" rel="noopener noreferrer" title="Open full size">
                          <img src={src} alt={label} className={`w-full ${aspect} object-contain bg-muted rounded`} />
                        </a>
                      ) : (
                        <div className={`${aspect} bg-muted flex flex-col items-center justify-center rounded`}>
                          <AlertTriangle className="w-8 h-8 text-yellow-500 mb-2" />
                          <span className="text-muted-foreground text-sm text-center px-2">
                            Not available (not uploaded, or already deleted after review)
                          </span>
                        </div>
                      )}
                      {label === "Live selfie" && selectedApplication.liveness_verified && (
                        <Badge variant="outline" className="mt-2 gap-1">
                          <Shield className="w-3 h-3" />
                          Live camera capture
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
                {selectedApplication.status === "pending" && (
                  <label className="mt-3 flex items-start gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 shrink-0"
                      checked={identityConfirmed}
                      disabled={!verificationImages.selfie || !verificationImages.id}
                      onChange={(e) => setIdentityConfirmed(e.target.checked)}
                    />
                    <span>
                      I compared the live selfie with the ID photo and they show the same person, and the ID looks genuine.
                      {(!verificationImages.selfie || !verificationImages.id) && !verificationImages.loading && (
                        <span className="block text-xs text-destructive mt-0.5">Both images are needed to approve.</span>
                      )}
                    </span>
                  </label>
                )}
              </div>

              {/* Admin Notes */}
              <div>
                <Label htmlFor="adminNotes">Admin Notes</Label>
                <Textarea
                  id="adminNotes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this application..."
                  className="mt-1"
                  rows={3}
                />
              </div>

              {/* Actions */}
              {selectedApplication.status === "pending" && (
                <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row">
                  <Button
                    variant="destructive"
                    onClick={() => setConfirmAction("deny")}
                    disabled={isProcessing}
                    className="h-11 flex-1 gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Deny Application
                  </Button>
                  <Button
                    onClick={() => setConfirmAction("approve")}
                    disabled={isProcessing || !identityConfirmed}
                    title={identityConfirmed ? undefined : "Confirm the identity check first"}
                    className="h-11 flex-1 gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve Application
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Approve/Deny Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction === "approve" ? "Approve Application?" : "Deny Application?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction === "approve"
                ? "This approves the advisor and moves them to All Advisors. They go live once they finish setup (including portfolio photos) and turn visibility on."
                : "This will deny the application. The applicant will be notified via email."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction === "approve" ? handleApprove : handleDeny}
              disabled={isProcessing}
              className={confirmAction === "deny" ? "bg-destructive hover:bg-destructive/90" : ""}
            >
              {isProcessing ? "Processing..." : confirmAction === "approve" ? "Approve" : "Deny"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend Advisor Dialog */}
      <AlertDialog open={!!advisorToSuspend} onOpenChange={() => setAdvisorToSuspend(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend Advisor?</AlertDialogTitle>
            <AlertDialogDescription>
              This will temporarily suspend {advisorToSuspend?.full_name}'s account. They will not appear publicly and cannot receive new bookings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSuspendAdvisor}
              disabled={isProcessing}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {isProcessing ? "Processing..." : "Suspend Advisor"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Sample Advisors Dialog */}
      <AlertDialog open={!!samplesToRemove} onOpenChange={(open) => !open && setSamplesToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {samplesToRemove && samplesToRemove.length > 1
                ? `Remove all ${samplesToRemove.length} sample advisors?`
                : `Remove ${samplesToRemove?.[0]?.full_name ?? "this sample advisor"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {samplesToRemove && samplesToRemove.length > 1
                ? "They will disappear from the advisors page, homepage, and search."
                : "This profile will disappear from the advisors page, homepage, and search."}{" "}
              No accounts or data are deleted, so this can be undone later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleRemoveSamples();
              }}
              disabled={isProcessing}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isProcessing ? "Removing..." : "Yes, remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Advisor Dialog */}
      <AlertDialog open={!!advisorToDelete} onOpenChange={() => setAdvisorToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete Advisor Account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove {advisorToDelete?.full_name}'s advisor status. Their account will be converted to a client.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAdvisor}
              disabled={isProcessing}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isProcessing ? "Deleting..." : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Message Dialog */}
      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Message {messageRecipient?.name}
            </DialogTitle>
            <DialogDescription>
              Send a message to this advisor (they will receive it in their dashboard)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                placeholder="Message subject..."
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                placeholder="Type your message here..."
                rows={5}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMessageDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendMessage}
              disabled={isSendingMessage || !messageContent.trim()}
            >
              {isSendingMessage ? "Sending..." : "Send Message"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default AdminAdvisors;
