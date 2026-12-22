import { notFound } from "next/navigation";
import OfficialView from "../../atlas/OfficialView";
import { OFFICIALS, officialById } from "../../atlas/gov";

export function generateStaticParams() { return OFFICIALS.map(o => ({ id: o.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const o = officialById((await params).id);
  return { title: o ? `${o.role} · ANKARA` : "ANKARA" };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!officialById(id)) notFound();
  return <OfficialView id={id}/>;
}
