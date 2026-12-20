import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PersonalStudyHub } from "@/components/study/personal-study-hub";
import { fetchPersonalStudyHubData } from "@/lib/study/personal-hub";
import { safeNextPath } from "@/lib/supabase/auth-config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const instant = false;

export const metadata: Metadata = {
  title: "Meus estudos",
  description: "Normas favoritas, anotações por dispositivo e grifos salvos no Vade Mecum.",
};

export default async function AnotacoesPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect(`/entrar?next=${encodeURIComponent(safeNextPath("/anotacoes"))}`);
  }

  const data = await fetchPersonalStudyHubData();
  if (!data) {
    redirect(`/entrar?next=${encodeURIComponent(safeNextPath("/anotacoes"))}`);
  }

  return <PersonalStudyHub initialData={data} />;
}
