import { notFound } from "next/navigation";
import { ASPECTS, aspect } from "../../atlas/data";
import FieldView from "../../atlas/FieldView";

export function generateStaticParams() { return ASPECTS.map(a => ({ aspek: a.key })); }

export default async function Page({ params }: { params: Promise<{ aspek: string }> }) {
  const { aspek } = await params;
  if (!aspect(aspek)) notFound();
  return <FieldView k={aspek}/>;
}
