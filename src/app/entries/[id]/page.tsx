import {notFound} from "next/navigation";
import Reader from "./Reader";
export function generateStaticParams() {
  return ["karhutla","udara","air"].map(id=>({id}));
}
export default async function Entry({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(id!=="karhutla" && id!=="udara" && id!=="air") notFound();
  return <Reader slug={id}/>;
}
