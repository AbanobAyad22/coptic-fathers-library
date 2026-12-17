import { createFileRoute } from "@tanstack/react-router";
import { handleSendEmailHook } from "@/lib/auth-email.server";

// Called by Supabase Auth (Send Email hook). Not meant for browsers.
export const Route = createFileRoute("/api/auth/send-email")({
  server: {
    handlers: {
      POST: ({ request }) => handleSendEmailHook(request),
    },
  },
});
