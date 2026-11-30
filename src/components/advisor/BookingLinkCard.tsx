import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const SITE = "https://www.cookalook.com";

// The advisor's own booking link, ready for a link-in-bio or a story.
const BookingLinkCard = ({ advisorId, live }: { advisorId: string; live: boolean }) => {
  const [copied, setCopied] = useState(false);
  const url = `${SITE}/advisors/${advisorId}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your booking link:", url);
    }
  };

  return (
    <Card className="mb-8">
      <CardContent className="pt-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Link2 className="w-5 h-5 text-gold mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-sans font-medium">Your booking link</h3>
            <p className="text-sm text-muted-foreground">
              Put it in your bio or stories. Followers pick a time, pay and get reminders, and you get paid automatically.
            </p>
            <p className="mt-1 text-sm font-mono truncate">{url}</p>
            {!live && (
              <p className="mt-1 text-xs text-muted-foreground">
                Clients can book once your profile is approved, published and payouts are set up.
              </p>
            )}
          </div>
        </div>
        <Button variant="outline" onClick={copy} className="shrink-0">
          {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default BookingLinkCard;
