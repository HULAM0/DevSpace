"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Loader } from "@/components/ui";
import api, { errorMessage } from "@/lib/api";

export default function JoinTeamPage() {
  const { code } = useParams();
  const router = useRouter();
  const [status, setStatus] = useState({ loading: true, ok: false, message: "", teamId: null });

  useEffect(() => {
    if (!code) return;
    api
      .post(`/teams/join/${encodeURIComponent(code)}`)
      .then((res) => {
        setStatus({ loading: false, ok: true, message: res.data.message, teamId: res.data.teamId });
        setTimeout(() => router.replace(`/teams/${res.data.teamId}`), 1200);
      })
      .catch((err) => {
        setStatus({ loading: false, ok: false, message: errorMessage(err), teamId: null });
      });
  }, [code, router]);

  if (status.loading) return <Loader />;

  return (
    <div className="card" style={{ maxWidth: 480, margin: "40px auto", textAlign: "center", padding: "36px 26px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <span className={`kpi-icon ${status.ok ? "green" : "red"}`} style={{ width: 56, height: 56, borderRadius: 16 }}>
        <Icon name={status.ok ? "checkCircle" : "alert"} size={26} />
      </span>
      <h2>{status.ok ? "Team Joined!" : "Could Not Join Team"}</h2>
      <p className="muted">{status.message}</p>
      <div style={{ display: "flex", gap: 10 }}>
        {status.teamId ? (
          <Link href={`/teams/${status.teamId}`} className="btn btn-primary btn-sm">Open Team</Link>
        ) : (
          <Link href="/teams" className="btn btn-outline btn-sm">Back to Teams</Link>
        )}
      </div>
    </div>
  );
}
