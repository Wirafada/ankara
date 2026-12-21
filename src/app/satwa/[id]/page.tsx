import { notFound } from "next/navigation";
import { ANIMALS, animalById } from "../../atlas/data";
import AnimalView from "../../atlas/AnimalView";

export function generateStaticParams() { return ANIMALS.map(a => ({ id: a.id })); }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!animalById(id)) notFound();
  return <AnimalView id={id}/>;
}
