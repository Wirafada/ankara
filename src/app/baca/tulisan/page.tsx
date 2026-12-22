import PostPage from "./PostPage";
export const metadata = { title: "Tulisan · Ruang baca ANKARA" };
/** /baca/tulisan?id=<uuid> — halaman statis; id dibaca di browser supaya tulisan baru langsung bisa dibuka tanpa build ulang. */
export default function Page() { return <PostPage/>; }
