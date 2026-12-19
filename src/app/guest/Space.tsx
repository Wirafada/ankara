"use client";
import {useGuest} from "./session";
import Menu from "./Menu";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import styles from "./space.module.css";

export default function Space({children}:{children:React.ReactNode}) {
  const {state} = useGuest();
  return <main className={base.page} data-mode={state.theme}>
    <Menu/><div className={styles.space}>{children}</div>
  </main>;
}
