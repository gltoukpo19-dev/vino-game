import { PlayerApp } from "@/components/game/PlayerApp";

export const dynamic = "force-dynamic";

/** Espace participant : aucune authentification administrative n'est requise ni chargée ici. */
export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayerApp code={code} />;
}
