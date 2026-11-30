import { useMemo } from "react";
import { format } from "date-fns";
import { Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface ClientBooking {
  id: string;
  status: string;
  slot?: { start_time: string } | null;
  client?: { full_name?: string | null; user_id?: string | null; email?: string | null } | null;
}

const COUNTED = ["confirmed", "completed"];

// A simple client book built from the advisor's own bookings: who you've
// worked with, how often, and when you last / next see them.
const AdvisorClientsList = ({ bookings }: { bookings: ClientBooking[] }) => {
  const clients = useMemo(() => {
    const now = Date.now();
    const map = new Map<string, { name: string; sessions: number; last?: number; next?: number }>();
    for (const b of bookings) {
      if (!COUNTED.includes(b.status) || !b.client || !b.slot?.start_time) continue;
      const key = b.client.user_id || b.client.email || b.client.full_name || b.id;
      const t = new Date(b.slot.start_time).getTime();
      const c = map.get(key) ?? { name: b.client.full_name || "Client", sessions: 0 };
      c.sessions += 1;
      if (t <= now) c.last = Math.max(c.last ?? 0, t);
      else c.next = Math.min(c.next ?? Infinity, t);
      map.set(key, c);
    }
    return [...map.values()].sort((a, b) => (b.next ?? b.last ?? 0) - (a.next ?? a.last ?? 0));
  }, [bookings]);

  const returning = clients.filter((c) => c.sessions > 1).length;

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="font-serif text-2xl font-normal flex items-center gap-2">
          <Users className="w-5 h-5 text-gold" /> Your clients
        </CardTitle>
        <CardDescription>
          {clients.length === 0
            ? "Everyone you work with on Cook A Look shows up here, with their session history."
            : `${clients.length} client${clients.length === 1 ? "" : "s"}, ${returning} returning. Open a booking to message a client.`}
        </CardDescription>
      </CardHeader>
      {clients.length > 0 && (
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead>Last session</TableHead>
                <TableHead>Next session</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.slice(0, 50).map((c, i) => (
                <TableRow key={`${c.name}-${i}`}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.sessions}</TableCell>
                  <TableCell>{c.last ? format(c.last, "MMM d, yyyy") : "-"}</TableCell>
                  <TableCell>{c.next ? format(c.next, "MMM d, h:mm a") : "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      )}
    </Card>
  );
};

export default AdvisorClientsList;
