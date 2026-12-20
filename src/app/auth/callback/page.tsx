"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Space from "../../guest/Space";
import { useMessages } from "../../ui/locale";
import { accounts } from "../../ui/account";

export default function Callback() {
  const a = useMessages().account;
  const router = useRouter();
  const [failed, fail] = useState(false);
  useEffect(() => {
    const sb = accounts();
    if (!sb) { queueMicrotask(() => fail(true)); return; }
    const code = new URLSearchParams(location.search).get("code");
    const done = code ? sb.auth.exchangeCodeForSession(code) : sb.auth.getSession();
    done.then(({ data, error }) => {
      if (error || !data.session) fail(true);
      else router.replace("/profil");
    }).catch(() => fail(true));
  }, [router]);
  return <Space>
    <p role="status">{failed ? a.callbackFail : a.callback}</p>
    {failed && <Link href="/auth/login">{a.login} →</Link>}
  </Space>;
}
