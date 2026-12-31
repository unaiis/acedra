import type { Metadata } from "next";
import { ResetForm } from "./form";

export const metadata: Metadata = { title: "Reset your password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { expired } = await searchParams;
  return <ResetForm expired={expired === "1"} />;
}
