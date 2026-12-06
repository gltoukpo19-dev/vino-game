import { ScreenApp } from "@/components/game/ScreenApp";

export const dynamic = "force-dynamic";

/** Mode écran géant (projection) : affichage public, sans données confidentielles. */
export default async function ScreenPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ScreenApp code={code} />;
}
