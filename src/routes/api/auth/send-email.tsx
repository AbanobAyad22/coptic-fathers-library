import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/send-email")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/api/auth/send-email"!</div>;
}
