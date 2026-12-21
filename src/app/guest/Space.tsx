"use client";
import {usePrefs} from "../ui/prefs";
import Menu from "./Menu";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import styles from "./space.module.css";

export default function Space({children}:{children:React.ReactNode}) {
  const {mode} = usePrefs();
  return <main className={base.page} data-mode={mode}>
    <Menu/><div className={styles.space}>{children}</div>
  </main>;
}
