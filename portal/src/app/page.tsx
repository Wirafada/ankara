import { authed, configured } from "@/lib/auth";
import Lock from "./ui/Lock";
import Portal from "./ui/Portal";

export const dynamic = "force-dynamic";

export default async function Home() {
  return (await authed()) ? <Portal/> : <Lock ready={configured()}/>;
}
