import { createFileRoute } from "@tanstack/react-router";
import { ReferenceDesk } from "@/components/reference-desk";

export const Route = createFileRoute("/reference")({ component: ReferenceDesk });
