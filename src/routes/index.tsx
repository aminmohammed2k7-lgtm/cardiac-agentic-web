import { createFileRoute } from "@tanstack/react-router";
import { CareWorkspace } from "@/components/care-workspace";

export const Route = createFileRoute("/")({ component: CareWorkspace });
