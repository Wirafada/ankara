import { record } from "../guest/session";
import { useState } from "react";
import { createTranslator } from "next-intl";
import messages from "../../../messages/id.json";
import air from "../../../docs/validasi/iku.json";

const t = createTranslator({ locale: "id", messages, namespace: "regional" });
const provinces = Object.keys(air.values).filter(name => name !== "Nasional");
type Region = Exclude<keyof typeof air.values, "Nasional">;
const number = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero"
});

const csv = [
  [t("iku.field"), ...air.years, t("iku.reference")],
  ...Object.entries(air.values).map(([name, values]) => [name, ...values, air.source])
].map(row => row.join(",")).join("\r\n");

export default function AirHistory({ initial }: { initial: Region }) {
  const [selected, select] = useState<Region>(initial);
  const series = air.values[selected];
  return (
    <section aria-labelledby="iku-title">
      <small>{t("iku.scope")}</small>
      <h2 id="iku-title">{t("iku.title")}</h2>
      {initial!==selected&&<p role="status">{t("iku.comparing",{initial,selected})}</p>}
      <label>{t("iku.province")}{" "}
        <select value={selected} style={{ maxWidth: "100%" }}
          onChange={event => {select(event.target.value as Region); record("air",{region:event.target.value});}}>
          {provinces.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <div style={{ overflowX: "auto" }} aria-live="polite">
        <table>
          <thead><tr>
            <th scope="col">{t("year")}</th>
            <th scope="col">{selected}</th>
            <th scope="col">{t("iku.national")}</th>
            <th scope="col">{t("iku.gap")}</th>
          </tr></thead>
          <tbody>{air.years.map((year, i) => {
            const value = series[i];
            const reference = air.values.Nasional[i];
            return <tr key={year}>
              <th scope="row">{year}</th>
              <td>{value == null ? "—" : number.format(value)}</td>
              <td>{number.format(reference)}</td>
              <td>{value == null ? "—" : signed.format(value - reference)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p>{t("iku.caption")}</p>
      <p>{t("iku.note")}</p>
      <footer>
        <a onClick={()=>record("source")} href={air.source} target="_blank" rel="noopener noreferrer">{t("iku.source")} ↗</a>
        <a onClick={()=>record("download")} download="iku-2020-2024.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}>
          {t("iku.download")} ↓
        </a>
      </footer>
    </section>
  );
}
