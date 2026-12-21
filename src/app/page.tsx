import { getImageProps } from "next/image";
import Landing from "./ui/Landing";
import css from "./ui/landing.module.css";

const animals = ["harimau", "orangutan", "cendrawasih", "badak", "komodo"];

export default function Page() {
  return <>
    <link rel="preload" as="image" crossOrigin="anonymous" href="/aset/logo/ar/ankara-ikon-garis.svg" fetchPriority="high"/>
    <Landing>{animals.map((animal, i) =>
      <span key={animal} className={css.animal} style={{ "--i": i } as React.CSSProperties}>
        {["terang", "gelap"].map(mode => {
          const { props } = getImageProps({
            src: `/aset/satwa/${animal}-${mode}.png`, width: 720, height: 480,
            sizes: "(max-width: 640px) 102px, (max-width: 980px) 130px, 177px",
            alt: "", loading: "lazy", decoding: "async",
          });
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={mode} {...props} alt="" className={mode === "terang" ? css.light : css.dark}/>;
        })}
      </span>
    )}</Landing>
  </>;
}
