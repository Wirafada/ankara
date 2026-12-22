import { notFound } from "next/navigation";
import KabView from "../../../atlas/KabView";
import { KABKOTA, kabBySlug, kabSlug } from "../../../atlas/gov";

export function generateStaticParams() { return Object.entries(KABKOTA).flatMap(([slug, list]) => list.map(k => ({ slug, kab: kabSlug(k) }))); }
export default async function Page({ params }: { params: Promise<{ slug: string; kab: string }> }) {
  const { slug, kab } = await params;
  if (!kabBySlug(slug, kab)) notFound();
  return <KabView prov={slug} kab={kab}/>;
}
