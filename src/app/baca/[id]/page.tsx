import ArticleView from "../ArticleView";
import { ARTICLES, articleById } from "../articles";

export function generateStaticParams() { return ARTICLES.map(a => ({ id: a.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const a = articleById((await params).id);
  return { title: (a?.title ?? "Bacaan") + " · Ruang baca ANKARA" };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ArticleView id={(await params).id}/>;
}
