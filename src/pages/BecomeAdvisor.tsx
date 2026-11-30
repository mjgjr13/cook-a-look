import { useState, useRef, useEffect } from "react";
import TurnstileWidget, { type TurnstileHandle } from "@/components/auth/TurnstileWidget";
import { useNavigate, Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resizeImageFile, getImageDimensions, MIN_PROFILE_PHOTO_PX } from "@/lib/imageResize";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle, 
  Percent,
  DollarSign, 
  Clock, 
  Users, 
  ArrowRight, 
  ArrowLeft,
  Instagram,
  Link as LinkIcon,
  Camera,
  Shield,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Upload,
  Video,
  MessageSquare,
  Search
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PlanComparison from "@/components/advisor/PlanComparison";
import { MIN_HOURLY_RATE } from "@/lib/fees";
import { getBrowserTimezone } from "@/hooks/useTimezone";
import { useAuth } from "@/contexts/AuthContext";
import { 
  advisorApplicationSchema, 
  validateFile,
  nameSchema,
  emailSchema,
  bioSchema,
  instagramSchema,
  passwordSchema
} from "@/lib/validations";
import { z } from "zod";
import LivenessCamera from "@/components/LivenessCamera";
import { supabase } from "@/integrations/supabase/client";
import GooglePlacesAutocomplete from "@/components/ui/google-places-autocomplete";
import ExperienceSelect from "@/components/advisor/ExperienceSelect";
import PricingInput from "@/components/advisor/PricingInput";
import IDUploadWithCamera from "@/components/advisor/IDUploadWithCamera";
import BiometricConsentScreen from "@/components/advisor/BiometricConsentScreen";
import { InternationalPhoneInput } from "@/components/ui/international-phone-input";
import CategorySelect, { CLIENT_FOCUS_OPTIONS, USE_CASE_OPTIONS, STYLE_CATEGORY_OPTIONS } from "@/components/advisor/CategorySelect";
import CorporateServicesFields, { CorporateRatesFields, EMPTY_CORPORATE, corporateError, corporateFreeText, corporateToProfile } from "@/components/advisor/CorporateServicesFields";
import { containsProfanity, PROFANITY_MESSAGE } from "@/lib/profanity";
import LanguageSelect from "@/components/advisor/LanguageSelect";


// Only list what the advisor dashboard actually does today (see
// src/pages/AdvisorDashboard.tsx, AdvisorEarnings.tsx and the send-* functions).
const benefits = [
  {
    icon: LinkIcon,
    title: "Your own booking link",
    description: "Put it in your bio. Followers see your profile, pick a time and pay in a few taps.",
  },
  {
    icon: DollarSign,
    title: "Paid upfront, paid out automatically",
    description: "Clients pay when they book, so there's no chasing invoices. Your share goes to your bank through Stripe after each session.",
  },
  {
    icon: Video,
    title: "Video and reminders built in",
    description: "Each booking gets its own video room, and clients get confirmation and reminder emails 24 hours and 1 hour before.",
  },
  {
    icon: Shield,
    title: "Protection from no-shows",
    description: "Late cancellations are charged a fee, payment is held until the session is done, and our team reviews disputes.",
  },
  {
    icon: MessageSquare,
    title: "Your client book",
    description: "Private messaging for every booking, plus a client list with each person's session history, reviews and repeat bookings.",
  },
  {
    icon: Search,
    title: "Get discovered",
    description: "You're listed in our advisor directory, and our AI style concierge suggests advisors who match what a visitor is looking for.",
  },
  {
    icon: Clock,
    title: "Your rates, your schedule",
    description: "Set your own hourly rate and availability, by video or in person. Change either any time.",
  },
  {
    icon: Users,
    title: "Start free",
    description: "No monthly fee to start. Pay a fee only when you get booked, and switch to a monthly plan once you're busy.",
  },
];

const steps = [
  { number: 1, title: "Personal Info" },
  { number: 2, title: "Social & Portfolio" },
  { number: 3, title: "Verification" },
  { number: 4, title: "Review & Pricing" },
];

// Advisors must be adults. Age in whole years from a YYYY-MM-DD date of birth.
const MIN_ADVISOR_AGE = 18;
const ageFromDob = (dob: string): number | null => {
  const d = new Date(`${dob}T00:00:00`);
  if (!dob || Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
};
const dobError = (dob: string): string | undefined => {
  const age = ageFromDob(dob);
  if (age === null) return "Please enter your date of birth";
  if (age > 110) return "Please check your date of birth";
  if (age < MIN_ADVISOR_AGE) return "You must be 18 or older to become an advisor";
  return undefined;
};
const latestAllowedDob = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - MIN_ADVISOR_AGE);
  return d.toISOString().slice(0, 10);
};

interface FormErrors {
  corporate?: string;
  dateOfBirth?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  phone?: string;
  bio?: string;
  instagram?: string;
  portfolio?: string;
  profilePhotoFile?: string;
  selfieFile?: string;
  idFile?: string;
  agreeTerms?: string;
  consultationType?: string;
  experience?: string;
  location?: string;
  price?: string;
  languages?: string;
}

const BecomeAdvisor = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [biometricConsentGiven, setBiometricConsentGiven] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Set after an application is saved for an account that still needs email confirmation.
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(null);
  // Bot check for the account-creation step (only shown when not signed in).
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    dateOfBirth: "",
    experience: "",
    location: "",
    bio: "",
    virtual: false,
    inPerson: false,
    instagram: "",
    tiktok: "",
    linkedin: "",
    portfolio: "",
    price: "",
    // Languages (required - at least one)
    languages: [] as string[],
    // Category selections (optional)
    styleCategories: [] as string[],
    clientFocus: [] as string[],
    useCases: [] as string[],
    // Corporate / B2B (optional)
    corporate: EMPTY_CORPORATE,
    // Profile photo for step 2
    profilePhotoFile: null as File | null,
    profilePhotoPreview: "",
    // Verification photos for step 3
    selfieFile: null as File | null,
    selfiePreview: "",
    livenessVerified: false,
    idFile: null as File | null,
    idPreview: "",
    agreeTerms: false,
  });

  const validateField = (field: string, value: unknown): string | undefined => {
    try {
      switch (field) {
        case 'firstName':
        case 'lastName':
          nameSchema.parse(value);
          break;
        case 'email':
          emailSchema.parse(value);
          break;
        case 'password':
          passwordSchema.parse(value);
          break;
        case 'bio':
          bioSchema.parse(value);
          break;
        case 'instagram':
          instagramSchema.parse(value);
          break;
        case 'portfolio':
          if (value && typeof value === 'string' && value.trim()) {
            z.string().url().parse(value);
          }
          break;
      }
      return undefined;
    } catch (err) {
      if (err instanceof z.ZodError) {
        return err.errors[0]?.message;
      }
      return "Invalid input";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceed()) {
      // Shows the specific missing field (rate) or the terms reminder.
      const priceNum = parseFloat(formData.price);
      const corpError = corporateError(formData.corporate);
      if (corpError) setErrors((prev) => ({ ...prev, corporate: corpError }));
      toast({
        title: "Almost there",
        description: !formData.price || isNaN(priceNum) || priceNum < MIN_HOURLY_RATE
          ? `Please set an hourly rate (minimum $${MIN_HOURLY_RATE}/hour).`
          : corpError
            ? corpError
            : "Please agree to the Advisor Terms to submit your application.",
        variant: "destructive",
      });
      return;
    }
    
    // Password is only needed to create a new account - skip if already signed in
    if (!authUser) {
      const passwordError = validateField('password', formData.password);
      if (passwordError) {
        setErrors((prev) => ({ ...prev, password: passwordError }));
        toast({
          title: "Validation Error",
          description: passwordError,
          variant: "destructive",
        });
        return;
      }
    }

    // Validate all fields before submission
    try {
      advisorApplicationSchema.parse({
        ...formData,
        email: authUser?.email || formData.email,
        agreeTerms: formData.agreeTerms as true,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const newErrors: FormErrors = {};
        err.errors.forEach((error) => {
          const path = error.path[0] as keyof FormErrors;
          newErrors[path] = error.message;
        });
        setErrors(newErrors);
        toast({
          title: "Validation Error",
          description: "Please check the form for errors.",
          variant: "destructive",
        });
        return;
      }
    }

    // Require completed identity verification (no skip allowed)
    const verificationError = getVerificationError();
    if (verificationError) {
      toast({
        title: "Verification required",
        description: verificationError,
        variant: "destructive",
      });
      setCurrentStep(3);
      return;
    }


    setIsSubmitting(true);

    // When already signed in, the account's real email is the source of truth -
    // the Email field isn't shown/collected in that case (see !authUser check above),
    // and downstream calls (e.g. send-advisor-confirmation) require this to match
    // the authenticated caller's email exactly.
    const resolvedEmail = (authUser?.email || formData.email).trim().toLowerCase();

    try {
      // Not signed in yet: create the account, marked as an advisor sign-up.
      // Email confirmation is required, so there's no session yet; the
      // advisor-application function saves everything anyway, and the
      // confirmation link brings them straight to the advisor dashboard.
      let pendingUserId: string | null = null;
      if (!authUser) {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          options: {
            ...(captchaToken ? { captchaToken } : {}),
            emailRedirectTo: `${window.location.origin}/advisor`,
            data: {
              full_name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
              timezone: getBrowserTimezone(),
              signup_intent: "advisor",
            },
          },
        });

        if (signUpError) {
          console.error("Signup error:", signUpError);

          // Check for existing user error - offer to sign in and upgrade
          if (signUpError.message.includes("already registered") ||
              signUpError.message.includes("already exists") ||
              signUpError.message.includes("User already registered")) {
            toast({
              title: "Email Already Registered",
              description: "Please sign in first, then apply to become an advisor from your dashboard.",
              variant: "destructive",
            });
            navigate("/signin?redirect=/become-advisor");
          } else {
            toast({
              title: "Account Creation Failed",
              description: signUpError.message,
              variant: "destructive",
            });
          }
          return;
        }

        if (!signUpData.user) {
          toast({
            title: "Account Creation Failed",
            description: "Unable to create account. Please try again.",
            variant: "destructive",
          });
          return;
        }

        pendingUserId = signUpData.user.id;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const signedIn = !!sessionData.session;

      const callApplication = async (payload: Record<string, unknown>) => {
        const { data, error } = await supabase.functions.invoke("advisor-application", {
          body: { ...payload, email: resolvedEmail, pendingUserId: signedIn ? undefined : pendingUserId },
        });
        if (error) {
          let message = error.message || "Something went wrong saving your application.";
          const ctx = (error as unknown as { context?: Response }).context;
          if (ctx && typeof ctx.json === "function") {
            try {
              const parsed = await ctx.clone().json();
              if (parsed?.error) message = parsed.error;
            } catch {
              // keep the generic message
            }
          }
          throw new Error(message);
        }
        return data as Record<string, unknown>;
      };

      // Upload the photos straight to storage with one-time upload links.
      const extOf = (f: File) => (f.name.split(".").pop() || "jpg").toLowerCase();
      const files: { kind: "avatar" | "selfie" | "id"; file: File }[] = [
        ...(formData.profilePhotoFile ? [{ kind: "avatar" as const, file: formData.profilePhotoFile }] : []),
        ...(formData.selfieFile ? [{ kind: "selfie" as const, file: formData.selfieFile }] : []),
        ...(formData.idFile ? [{ kind: "id" as const, file: formData.idFile }] : []),
      ];
      const prepared = await callApplication({
        action: "prepare",
        files: files.map(({ kind, file }) => ({ kind, ext: extOf(file) })),
      });
      const uploads = (prepared.uploads ?? {}) as Record<string, { bucket: string; path: string; token: string }>;
      const paths: Record<string, string> = {};
      for (const { kind, file } of files) {
        const u = uploads[kind];
        if (!u) continue;
        const { error: upErr } = await supabase.storage
          .from(u.bucket)
          .uploadToSignedUrl(u.path, u.token, file, { contentType: file.type || "image/jpeg" });
        if (upErr) {
          if (kind === "avatar") continue; // profile photo can be added later in Settings
          throw new Error(`We couldn't upload your ${kind === "id" ? "ID" : "selfie"} photo. Please try again.`);
        }
        paths[kind] = u.path;
      }

      const instagramHandle = formData.instagram.startsWith("@")
        ? formData.instagram.slice(1)
        : formData.instagram;

      await callApplication({
        action: "submit",
        paths,
        dateOfBirth: formData.dateOfBirth || null,
        profile: {
          full_name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          bio: formData.bio.trim(),
          instagram_url: instagramHandle,
          virtual_available: formData.virtual,
          in_person_available: formData.inPerson,
          location: formData.location.trim(),
          experience_years: formData.experience === "10+" ? 10 : parseInt(formData.experience.split("-")[0]) || null,
          price_per_session: parseFloat(formData.price) || null,
          languages: formData.languages,
          style_tags: formData.styleCategories,
          target_demographics: formData.clientFocus,
          use_cases: formData.useCases,
          ...(formData.corporate.offersCorporate ? corporateToProfile(formData.corporate) : {}),
        },
        application: {
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          phone: formData.phone || null,
          specialty: formData.clientFocus.slice(0, 3).join(", ") || "Style Consultant",
          experience: formData.experience?.trim() || null,
          bio: formData.bio.trim(),
          virtual: formData.virtual,
          in_person: formData.inPerson,
          instagram: instagramHandle,
          tiktok: formData.tiktok?.trim() || null,
          linkedin: formData.linkedin?.trim() || null,
          portfolio: formData.portfolio?.trim() || null,
        },
      });

      if (!signedIn) {
        // Saved. They just need to confirm their email.
        setPendingConfirmEmail(resolvedEmail);
        window.scrollTo({ top: 0 });
        return;
      }

      // Already signed in: send the "application received" email and go to the dashboard.
      try {
        await supabase.functions.invoke("send-advisor-confirmation", {
          body: {
            email: resolvedEmail,
            firstName: formData.firstName.trim(),
            specialty: formData.clientFocus.slice(0, 3).join(", ") || "Style Consultant",
          },
        });
      } catch (emailErr) {
        console.error("Failed to send confirmation email:", emailErr);
      }

      toast({
        title: "Welcome, Advisor!",
        description: "Your application is in. Finish your profile while we review it.",
      });
      navigate("/advisor");

    } catch (err: unknown) {
      console.error("Error submitting application:", err);
      const message = err instanceof Error ? err.message : "An unexpected error occurred. Please try again.";
      toast({
        title: "Submission Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      turnstileRef.current?.reset();
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Clear error and validate on change
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'selfieFile' | 'idFile') => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file
      const fileError = validateFile(file);
      if (fileError) {
        setErrors((prev) => ({ ...prev, [field]: fileError }));
        toast({
          title: "Invalid File",
          description: fileError,
          variant: "destructive",
        });
        return;
      }

      const previewField = field === 'selfieFile' ? 'selfiePreview' : 'idPreview';
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ 
          ...formData, 
          [field]: file,
          [previewField]: reader.result as string
        });
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      };
      reader.readAsDataURL(file);
    }
  };

  const nextStep = () => {
    // Validate current step before proceeding
    const stepErrors: FormErrors = {};
    
    if (currentStep === 1) {
      stepErrors.firstName = validateField('firstName', formData.firstName);
      stepErrors.lastName = validateField('lastName', formData.lastName);
      if (!authUser) {
        stepErrors.email = validateField('email', formData.email);
        stepErrors.password = validateField('password', formData.password);
      }
      stepErrors.bio = validateField('bio', formData.bio);
      
      // Validate consultation type - at least one must be selected
      if (!formData.virtual && !formData.inPerson) {
        stepErrors.consultationType = "Please select at least one consultation type";
      }
      
      // Validate experience
      if (!formData.experience) {
        stepErrors.experience = "Please select your experience level";
      }
      
      // Validate location
      if (!formData.location || formData.location.trim().length < 2) {
        stepErrors.location = "Location is required";
      }
      
      // Validate phone number - required for advisors
      if (!formData.phone || formData.phone.trim().length < 5) {
        stepErrors.phone = "Phone number is required";
      }

      // Advisors must be 18 or older
      stepErrors.dateOfBirth = dobError(formData.dateOfBirth);
      
      // Validate languages - at least one required
      if (!formData.languages || formData.languages.length === 0) {
        stepErrors.languages = "Please select at least one language";
      }

      // No offensive language in anything shown on the profile
      if (containsProfanity(formData.firstName, formData.lastName, formData.bio, formData.location, corporateFreeText(formData.corporate))) {
        stepErrors.bio = PROFANITY_MESSAGE;
      }
    } else if (currentStep === 2) {
      stepErrors.instagram = validateField('instagram', formData.instagram);
      if (formData.portfolio) {
        stepErrors.portfolio = validateField('portfolio', formData.portfolio);
      }
      // Require profile photo
      if (!formData.profilePhotoPreview) {
        stepErrors.profilePhotoFile = "Profile photo is required";
      }
    } else if (currentStep === 3) {
      // Identity verification is required (no skip): consent, a live camera
      // selfie, and a government ID.
      const verificationError = getVerificationError();
      if (verificationError) {
        toast({ title: "Verification required", description: verificationError, variant: "destructive" });
        return;
      }
    } else if (currentStep === 4) {
      stepErrors.instagram = validateField('instagram', formData.instagram);
      if (formData.portfolio) {
        stepErrors.portfolio = validateField('portfolio', formData.portfolio);
      }
      // Require profile photo
      if (!formData.profilePhotoPreview) {
        stepErrors.profilePhotoFile = "Profile photo is required";
      }
      const priceNum = parseFloat(formData.price);
      if (!formData.price || isNaN(priceNum) || priceNum < MIN_HOURLY_RATE) {
        stepErrors.price = `Please set an hourly rate (minimum $${MIN_HOURLY_RATE}/hour)`;
      }
    }

    const hasErrors = Object.values(stepErrors).some(error => error !== undefined);
    if (hasErrors) {
      setErrors(stepErrors);
      toast({
        title: "Please complete all required fields",
        description: Object.values(stepErrors).filter(Boolean)[0],
        variant: "destructive",
      });
      return;
    }

    setCurrentStep((prev) => Math.min(prev + 1, 4));
  };
  
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  // Each step starts at the top of the form, not where the last one ended.
  const formTopRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = formTopRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const top = el.getBoundingClientRect().top + window.scrollY - 96; // clear the fixed header
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }, [currentStep]);

  // Returns a user-facing message for the first missing verification item, or null when complete.
  const getVerificationError = (): string | null => {
    if (!biometricConsentGiven) return "Please review and accept the identity verification consent to continue.";
    if (!formData.selfieFile) return "Please take your live photo with your camera.";
    if (!formData.livenessVerified)
      return "Please take your photo with the live camera check rather than uploading one. If your computer's camera isn't working, open this page on your phone to finish your application.";
    if (!formData.idFile) return "Please upload or photograph your government-issued ID.";
    return null;
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.firstName && formData.lastName &&
               (authUser || (formData.email && formData.password)) &&
               formData.bio && formData.experience && formData.location &&
               formData.phone && formData.phone.trim().length >= 5 &&
               !dobError(formData.dateOfBirth) &&
               formData.languages && formData.languages.length > 0 &&
               (formData.virtual || formData.inPerson) &&
               !errors.firstName && !errors.lastName && !errors.email && !errors.password &&
               !errors.bio && !errors.experience && !errors.location && !errors.phone && !errors.languages;
      case 2:
        // Require profile photo AND instagram
        return formData.instagram && formData.profilePhotoPreview && !errors.instagram && !errors.portfolio;
      case 3:
        return getVerificationError() === null;
      case 4: {
        const priceNum = parseFloat(formData.price);
        return formData.agreeTerms && formData.price && !isNaN(priceNum) && priceNum >= MIN_HOURLY_RATE && !corporateError(formData.corporate);
      }
      default:
        return false;
    }
  };

  if (isSubmitted) {
    return (
      <Layout>
        <section className="py-24 bg-background min-h-[80vh] flex items-center">
          <div className="container mx-auto px-6 lg:px-8 max-w-2xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gold/20 mb-8">
                <CheckCircle className="w-10 h-10 text-gold" />
              </div>
              <h1 className="font-serif text-4xl md:text-5xl mb-6">
                Application Submitted
              </h1>
              <p className="font-sans text-lg text-muted-foreground mb-4">
                Thank you for your interest in becoming a Cook A Look advisor.
              </p>
              <div className="bg-card border border-border p-6 mb-8">
                <p className="font-sans text-foreground">
                  Your application is now <span className="font-medium text-gold">under review</span>. 
                  Our team typically responds within <span className="font-medium">2–5 business days</span>.
                </p>
              </div>
              <p className="font-sans text-sm text-muted-foreground mb-8">
                A confirmation email has been sent to <span className="font-medium">{formData.email}</span>. 
                Please check your inbox (and spam folder) for next steps.
              </p>
              <Button variant="outline" asChild>
                <a href="/">Return to Home</a>
              </Button>
            </motion.div>
          </div>
        </section>
      </Layout>
    );
  }

  if (pendingConfirmEmail) {
    return (
      <Layout>
        <section className="py-16 sm:py-24 bg-background">
          <div className="container mx-auto max-w-lg px-5 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-gold" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-3xl sm:text-4xl">Application received</h1>
            <p className="mt-4 text-muted-foreground">
              One last step: confirm your email. We've sent a link to{" "}
              <strong className="text-foreground">{pendingConfirmEmail}</strong>.
            </p>
            <p className="mt-3 text-muted-foreground">
              Click it and you'll go straight to your advisor dashboard, where you can finish your profile while
              we review your application.
            </p>
            <p className="mt-6 text-sm text-muted-foreground">
              Can't find it? Check your spam folder, or email{" "}
              <a href="mailto:support@cookalook.com" className="underline">support@cookalook.com</a>.
            </p>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <Seo
        title="Become a Style Advisor | Cook A Look"
        description="Apply to join Cook A Look as a professional style advisor. Set your own rates, choose your hours, and grow your client base."
        path="/become-advisor"
      />
      {/* Hero Section */}
      <section className="section-y-sm bg-primary text-primary-foreground">
        <div className="container mx-auto px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="font-serif text-4xl md:text-5xl mb-6">
              Turn your audience into paid styling sessions
            </h1>
            <p className="font-sans text-primary-foreground/80 text-lg">
              We handle the booking, payments, reminders and video calls. You do the styling.
              Built for style creators and stylists, by video or in person.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-y-sm bg-card" aria-labelledby="advisor-benefits-heading">
        <div className="container mx-auto px-6 lg:px-8">
          <h2 id="advisor-benefits-heading" className="sr-only">Benefits of becoming a Cook A Look advisor</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-background border border-border mb-4">
                  <benefit.icon className="w-6 h-6 text-gold" />
                </div>
                <h3 className="font-serif text-lg font-normal mb-2">
                  {benefit.title}
                </h3>
                <p className="font-sans text-sm text-muted-foreground">
                  {benefit.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing plans */}
      <section className="section-y-sm bg-background" aria-labelledby="advisor-pricing-heading">
        <div className="container mx-auto px-6 lg:px-8 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 id="advisor-pricing-heading" className="font-serif text-3xl mb-4">Simple pricing. Start free.</h2>
            <p className="font-sans text-muted-foreground">
              Everyone starts on pay as you go. If you get busy, a monthly plan lowers your fee per booking.
              Type in what you expect to earn and we'll show the cheapest option.
            </p>
          </div>
          <PlanComparison initialRevenue={1000} />
          <p className="mt-4 text-sm text-center text-muted-foreground">
            Example: on a $100 session you keep $85 on pay as you go, or $90 to $93 on a monthly plan. Full details in the{" "}
            <Link to="/advisor-agreement" className="text-gold hover:underline">Advisor Agreement</Link>.
          </p>
        </div>
      </section>

      {/* Application Form */}
      <section className="section-y-sm bg-background">
        <div className="container mx-auto px-6 lg:px-8 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div ref={formTopRef} className="text-center mb-12">
              <h2 className="font-serif text-3xl mb-4">
                Apply to Join
              </h2>
              <p className="font-sans text-muted-foreground">
                Complete the application below. We review every submission carefully to maintain our high standards.
              </p>
            </div>

            {/* Progress Indicator */}
            <div className="mb-12">
              <div className="flex items-center justify-between mb-4">
                {steps.map((step, index) => (
                  <div key={step.number} className="flex items-center">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-sans text-sm font-medium transition-colors ${
                          currentStep >= step.number
                            ? "bg-gold text-white"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {currentStep > step.number ? (
                          <Check className="w-5 h-5" />
                        ) : (
                          step.number
                        )}
                      </div>
                      <span className="mt-2 text-xs font-sans text-muted-foreground hidden md:block">
                        {step.title}
                      </span>
                    </div>
                    {index < steps.length - 1 && (
                      <div
                        className={`h-0.5 w-12 md:w-24 mx-2 transition-colors ${
                          currentStep > step.number ? "bg-gold" : "bg-secondary"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <AnimatePresence mode="wait">
                {/* Step 1: Personal Info */}
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name *</Label>
                        <Input
                          id="firstName"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          className={errors.firstName ? "border-destructive" : ""}
                          required
                        />
                        {errors.firstName && (
                          <p className="text-xs text-destructive">{errors.firstName}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name *</Label>
                        <Input
                          id="lastName"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          className={errors.lastName ? "border-destructive" : ""}
                          required
                        />
                        {errors.lastName && (
                          <p className="text-xs text-destructive">{errors.lastName}</p>
                        )}
                      </div>
                    </div>

                    {!authUser && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label htmlFor="email">Email Address *</Label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            className={errors.email ? "border-destructive" : ""}
                            required
                          />
                          {errors.email && (
                            <p className="text-xs text-destructive">{errors.email}</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="password">Password *</Label>
                          <div className="relative">
                            <Input
                              id="password"
                              name="password"
                              type={showPassword ? "text" : "password"}
                              value={formData.password}
                              onChange={handleInputChange}
                              className={errors.password ? "border-destructive pr-10" : "pr-10"}
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>

                          </div>
                          {errors.password ? (
                            <p className="text-xs text-destructive">{errors.password}</p>
                          ) : (
                            <p className="text-xs text-muted-foreground">Minimum 8 characters</p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <InternationalPhoneInput
                        value={formData.phone}
                        onChange={(value) => setFormData({ ...formData, phone: value })}
                        error={errors.phone}
                        placeholder="Enter phone number"
                      />
                      {errors.phone && (
                        <p className="text-xs text-destructive">{errors.phone}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        autoComplete="bday"
                        max={latestAllowedDob()}
                        min="1910-01-01"
                        value={formData.dateOfBirth}
                        onChange={(e) => {
                          setFormData({ ...formData, dateOfBirth: e.target.value });
                          setErrors((prev) => ({ ...prev, dateOfBirth: undefined }));
                        }}
                        onBlur={() => setErrors((prev) => ({ ...prev, dateOfBirth: dobError(formData.dateOfBirth) }))}
                        aria-invalid={!!errors.dateOfBirth}
                        aria-describedby="dob-help"
                      />
                      <p id="dob-help" className="text-xs text-muted-foreground">
                        Advisors must be 18 or older. Your date of birth is kept private and checked against your ID.
                      </p>
                      {errors.dateOfBirth && (
                        <p className="text-xs text-destructive">{errors.dateOfBirth}</p>
                      )}
                    </div>

                    <ExperienceSelect
                      value={formData.experience}
                      onChange={(value) => {
                        setFormData({ ...formData, experience: value });
                        setErrors((prev) => ({ ...prev, experience: undefined }));
                      }}
                      error={errors.experience}
                    />

                    <div className="space-y-2">
                      <Label htmlFor="location">Location *</Label>
                      <GooglePlacesAutocomplete
                        id="location"
                        citiesOnly
                        value={formData.location}
                        onChange={(value) => {
                          setFormData((prev) => ({ ...prev, location: value }));
                          setErrors((prev) => ({ ...prev, location: undefined }));
                        }}
                        onSelect={() => {}}
                        placeholder="Enter your city"
                        error={!!errors.location}
                      />
                      {errors.location && (
                        <p className="text-xs text-destructive">{errors.location}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bio">Tell Us About Yourself *</Label>
                      <Textarea
                        id="bio"
                        name="bio"
                        placeholder="Describe your background, style philosophy, and what makes you unique..."
                        rows={5}
                        value={formData.bio}
                        onChange={handleInputChange}
                        className={errors.bio ? "border-destructive" : ""}
                        required
                      />
                      {errors.bio && (
                        <p className="text-xs text-destructive">{errors.bio}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{formData.bio.length}/2000 characters</p>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Consultation Types *</Label>
                        {errors.consultationType && (
                          <span className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {errors.consultationType}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="virtual"
                            checked={formData.virtual}
                            onCheckedChange={(checked) => {
                              setFormData({ ...formData, virtual: checked as boolean });
                              setErrors((prev) => ({ ...prev, consultationType: undefined }));
                            }}
                          />
                          <Label htmlFor="virtual" className="font-normal cursor-pointer">
                            Virtual Consultations
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="inPerson"
                            checked={formData.inPerson}
                            onCheckedChange={(checked) => {
                              setFormData({ ...formData, inPerson: checked as boolean });
                              setErrors((prev) => ({ ...prev, consultationType: undefined }));
                            }}
                          />
                          <Label htmlFor="inPerson" className="font-normal cursor-pointer">
                            In-Person Consultations
                          </Label>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Select at least one. You can adjust your consultation types later from your dashboard.
                      </p>
                    </div>

                    <LanguageSelect
                      selected={formData.languages}
                      onChange={(languages) => {
                        setFormData({ ...formData, languages });
                        setErrors((prev) => ({ ...prev, languages: undefined }));
                      }}
                      error={errors.languages}
                      required
                    />

                    {/* Corporate / B2B - Optional */}
                    <CorporateServicesFields
                      value={formData.corporate}
                      onChange={(corporate) => {
                        setFormData({ ...formData, corporate });
                        setErrors((prev) => ({ ...prev, corporate: undefined }));
                      }}
                      showRates={false}
                    />
                  </motion.div>
                )}

                {/* Step 2: Social & Portfolio */}
                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6"
                  >
                    {/* Profile Photo Upload - Required */}
                    <div className="space-y-4">
                      <div className="bg-gold/10 border border-gold/30 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <Camera className="w-5 h-5 text-gold mt-0.5" />
                          <div>
                            <p className="font-medium text-sm">Profile Photo Required *</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Upload a high-quality photo that best represents you — this is your first impression for clients.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border border-dashed border-border rounded-lg p-6">
                        {formData.profilePhotoPreview ? (
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <img 
                                src={formData.profilePhotoPreview} 
                                alt="Profile preview" 
                                className="w-24 h-24 object-cover rounded-full border-2 border-primary"
                              />
                              <div className="absolute -top-1 -right-1 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
                                <Check className="w-4 h-4" />
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <p className="text-sm font-medium text-primary">Photo uploaded</p>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setFormData({ ...formData, profilePhotoFile: null, profilePhotoPreview: "" })}
                              >
                                Change Photo
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center gap-3 cursor-pointer">
                            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                              <Upload className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <div className="text-center">
                              <p className="text-sm font-medium">Click to upload your profile photo</p>
                              <p className="text-xs text-muted-foreground mt-1">JPG or PNG, minimum 200×200 pixels, max 5MB</p>
                            </div>
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  // Validate file type
                                  if (!["image/jpeg", "image/png"].includes(file.type)) {
                                    toast({
                                      title: "Invalid file type",
                                      description: "Please upload a JPG or PNG image",
                                      variant: "destructive",
                                    });
                                    return;
                                  }
                                  // Large originals are fine: resized in the browser to a sharp
                                  // 2400px JPEG before upload (storage limit is 5MB).
                                  if (file.size > 25 * 1024 * 1024) {
                                    toast({
                                      title: "File too large",
                                      description: "Please upload an image smaller than 25MB",
                                      variant: "destructive",
                                    });
                                    return;
                                  }
                                  void getImageDimensions(file).then((dims) => {
                                    if (!dims || Math.min(dims.width, dims.height) < MIN_PROFILE_PHOTO_PX) {
                                      toast({
                                        title: "Photo resolution too low",
                                        description: `Please choose a sharper photo, at least ${MIN_PROFILE_PHOTO_PX} pixels on the shortest side.`,
                                        variant: "destructive",
                                      });
                                      return;
                                    }
                                    return resizeImageFile(file);
                                  }).then((resized) => {
                                    if (!resized) return;
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setFormData((prev) => ({
                                        ...prev,
                                        profilePhotoFile: resized,
                                        profilePhotoPreview: reader.result as string,
                                      }));
                                      setErrors((prev) => ({ ...prev, profilePhotoFile: undefined }));
                                    };
                                    reader.readAsDataURL(resized);
                                  });
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                      {errors.profilePhotoFile && (
                        <p className="text-xs text-destructive">{errors.profilePhotoFile}</p>
                      )}
                    </div>

                    <div className="bg-card border border-border p-4 mb-6">
                      <p className="font-sans text-sm text-muted-foreground">
                        <Instagram className="w-4 h-4 inline mr-2" />
                        We use your social profiles to verify your identity and review your body of work. 
                        This helps us maintain trust and quality on the platform.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="instagram">Instagram Handle *</Label>
                      <div className="relative">
                        <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="instagram"
                          name="instagram"
                          placeholder="@yourusername"
                          value={formData.instagram}
                          onChange={handleInputChange}
                          className={`pl-10 ${errors.instagram ? "border-destructive" : ""}`}
                          required
                        />
                      </div>
                      {errors.instagram ? (
                        <p className="text-xs text-destructive">{errors.instagram}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Required — your primary showcase of style work</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tiktok">TikTok Handle (Optional)</Label>
                      <Input
                        id="tiktok"
                        name="tiktok"
                        placeholder="@yourusername"
                        value={formData.tiktok}
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="linkedin">LinkedIn Profile (Optional)</Label>
                      <Input
                        id="linkedin"
                        name="linkedin"
                        placeholder="linkedin.com/in/yourprofile"
                        value={formData.linkedin}
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="portfolio">Portfolio or Website (Optional)</Label>
                      <div className="relative">
                        <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="portfolio"
                          name="portfolio"
                          placeholder="https://yourwebsite.com"
                          value={formData.portfolio}
                          onChange={handleInputChange}
                          className={`pl-10 ${errors.portfolio ? "border-destructive" : ""}`}
                        />
                      </div>
                      {errors.portfolio ? (
                        <p className="text-xs text-destructive">{errors.portfolio}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Share a link to your portfolio, Behance, or personal website</p>
                      )}
                    </div>

                    {/* Style Categories & Occasions (merged) - Optional */}
                    <CategorySelect
                      label="Styles & Occasions"
                      description="Select the styles and occasions you specialize in (Optional)"
                      options={STYLE_CATEGORY_OPTIONS}
                      selected={formData.styleCategories}
                      onChange={(selected) => {
                        setFormData({
                          ...formData,
                          styleCategories: selected,
                          useCases: selected,
                        });
                      }}
                    />

                    {/* Client Focus Selection - Optional */}
                    <CategorySelect
                      label="Who Do You Style?"
                      description="Select the client groups you specialize in (Optional)"
                      options={CLIENT_FOCUS_OPTIONS}
                      selected={formData.clientFocus}
                      onChange={(selected) => {
                        setFormData({ ...formData, clientFocus: selected });
                      }}
                    />
                  </motion.div>
                )}

                {/* Step 3: Verification */}
                {currentStep === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-8"
                  >
                    {!biometricConsentGiven ? (
                      <BiometricConsentScreen onConsent={() => setBiometricConsentGiven(true)} />
                    ) : (
                      <>
                    <div className="bg-card border border-border p-4 mb-6">
                      <p className="font-sans text-sm text-muted-foreground">
                        <Shield className="w-4 h-4 inline mr-2" />
                        Verification keeps our community safe and builds trust with clients.
                        Your documents are securely encrypted and never shared publicly.
                      </p>
                    </div>

                    {/* Selfie with Liveness Detection */}
                    <div className="space-y-4">
                      <Label>Profile Photo (Live Capture) *</Label>
                      <p className="text-sm text-muted-foreground">
                        Take a live photo using your camera. This verifies your identity and will be your public profile image.
                      </p>
                      {formData.selfiePreview ? (
                        <div className="border-2 border-green-500 rounded-lg p-6 text-center bg-green-500/5">
                          <div className="relative inline-block">
                            <img 
                              src={formData.selfiePreview} 
                              alt="Selfie preview" 
                              className="max-h-48 mx-auto rounded-lg"
                            />
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center">
                              <Check className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-sm text-green-600 mt-3 flex items-center justify-center gap-2">
                            <Shield className="w-4 h-4" />
                            Liveness verified
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-3"
                            onClick={() => setFormData({ ...formData, selfieFile: null, selfiePreview: "" })}
                          >
                            Retake Photo
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <LivenessCamera
                            onCapture={(blob, isVerified) => {
                              const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setFormData({ 
                                  ...formData, 
                                  selfieFile: file,
                                  selfiePreview: reader.result as string,
                                  livenessVerified: isVerified
                                });
                                if (isVerified) {
                                  toast({
                                    title: "Liveness verified!",
                                    description: "Your photo has been captured successfully.",
                                  });
                                }
                              };
                              reader.readAsDataURL(blob);
                            }}
                            onCancel={() => {}}
                          />
                        </div>
                      )}
                    </div>

                    {/* spacer */}
                    <div className="hidden" />



                    {/* ID Upload with Camera Option */}
                    <IDUploadWithCamera
                      idPreview={formData.idPreview}
                      onCapture={(file, preview) => {
                        setFormData({ ...formData, idFile: file, idPreview: preview });
                      }}
                      onRemove={() => {
                        setFormData({ ...formData, idFile: null, idPreview: "" });
                      }}
                    />
                      </>
                    )}
                  </motion.div>
                )}

                {/* Step 4: Review & Pricing */}
                {currentStep === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6"
                  >
                    {/* Pricing Section */}
                    <div className="bg-gold/5 border border-gold/20 rounded-lg p-6">
                      <h3 className="font-serif text-lg font-normal mb-4">Set Your Pricing</h3>
                      <PricingInput
                        value={formData.price}
                        onChange={(value) => {
                          setFormData({ ...formData, price: value });
                          setErrors((prev) => ({ ...prev, price: undefined }));
                        }}
                        error={errors.price}
                      />
                      {formData.corporate.offersCorporate && (
                        <div className="mt-6 border-t border-gold/20 pt-6">
                          <CorporateRatesFields
                            value={formData.corporate}
                            onChange={(corporate) => {
                              setFormData({ ...formData, corporate });
                              setErrors((prev) => ({ ...prev, corporate: undefined }));
                            }}
                            error={errors.corporate}
                          />
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-4">
                        You can adjust your pricing anytime from your dashboard settings.
                      </p>
                    </div>

                    <div className="bg-card border border-border p-6 space-y-4">
                      <h3 className="font-serif text-lg font-normal">Application Summary</h3>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Name:</span>
                          <p className="font-medium">{formData.firstName} {formData.lastName}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Email:</span>
                          <p className="font-medium">{authUser?.email || formData.email}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Client Focus:</span>
                          <p className="font-medium">{formData.clientFocus.length > 0 ? formData.clientFocus.slice(0, 3).join(", ") : "Not specified"}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Experience:</span>
                          <p className="font-medium">{formData.experience} years</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Corporate / B2B:</span>
                          <p className="font-medium">
                            {formData.corporate.offersCorporate
                              ? formData.corporate.services.join(", ") || "Yes"
                              : "No"}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Location:</span>
                          <p className="font-medium">{formData.location}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Instagram:</span>
                          <p className="font-medium">{formData.instagram}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Session Types:</span>
                          <p className="font-medium">
                            {[
                              formData.virtual && "Virtual",
                              formData.inPerson && "In-Person"
                            ].filter(Boolean).join(", ")}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-4 pt-4">
                        {formData.selfiePreview && (
                          <div>
                            <span className="text-xs text-muted-foreground block mb-2">Profile Photo</span>
                            <img 
                              src={formData.selfiePreview} 
                              alt="Profile" 
                              className="w-20 h-20 object-cover rounded-lg"
                            />
                          </div>
                        )}
                        {formData.idPreview && (
                          <div>
                            <span className="text-xs text-muted-foreground block mb-2">ID Uploaded</span>
                            <div className="w-20 h-20 bg-secondary rounded-lg flex items-center justify-center">
                              <Shield className="w-8 h-8 text-gold" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start space-x-3 p-4 bg-secondary rounded-lg">
                      <Checkbox
                        id="agreeTerms"
                        checked={formData.agreeTerms}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, agreeTerms: checked as boolean })
                        }
                      />
                      <div>
                        <Label htmlFor="agreeTerms" className="font-normal cursor-pointer leading-relaxed">
                          I agree to the{" "}
                          <Link to="/terms" target="_blank" className="text-gold hover:underline">
                            Terms of Service
                          </Link>
                          ,{" "}
                          <Link to="/advisor-agreement" target="_blank" className="text-gold hover:underline">
                            Advisor Agreement
                          </Link>{" "}
                          and{" "}
                          <Link to="/privacy" target="_blank" className="text-gold hover:underline">
                            Privacy Policy
                          </Link>
                          . I confirm that all information provided is accurate and that I am authorized to work as a style consultant.
                        </Label>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {currentStep === 4 && !authUser && (
                <TurnstileWidget ref={turnstileRef} onToken={setCaptchaToken} className="mt-8 flex justify-center" />
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-10 pt-6 border-t border-border">
                {currentStep > 1 ? (
                  <Button type="button" variant="outline" onClick={prevStep}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                ) : (
                  <div />
                )}

                {currentStep < 4 ? (
                  <Button
                    // Distinct keys stop React reusing this <button> as the Submit button:
                    // otherwise the click that moves to step 4 also submits the form.
                    key="continue"
                    type="button"
                    variant="hero"
                    onClick={nextStep}
                  >
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    key="submit"
                    type="submit" 
                    variant="hero" 
                    size="lg"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                  </Button>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default BecomeAdvisor;
