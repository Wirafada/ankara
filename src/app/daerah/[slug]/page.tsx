import { notFound } from "next/navigation";
import { bySlug, provinces } from "../../atlas/data";
import ProvinceView from "../../atlas/ProvinceView";

export function generateStaticParams() { return provinces.map(p => ({ slug: p.slug })); }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!bySlug(slug)) notFound();
  return <ProvinceView slug={slug}/>;
}
