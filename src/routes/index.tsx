import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/social/AuthForm";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/")({ head: () => pageHead("Acceso"), component: AuthForm });
