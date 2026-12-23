"use client";
import { useState } from "react";
import api, { errorMessage } from "@/lib/api";

export default function NewsletterForm() {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState(null);
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ ok: false, text: "Please enter a valid email address" });
    setSending(true);
    try {
      const res = await api.post("/newsletter", { firstName, email });
      setMsg({ ok: true, text: res.data.message });
      setFirstName("");
      setEmail("");
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="lp-news-row">
        <input className="lp-news-input" placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <input className="lp-news-input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="lp-btn lp-btn-light lp-news-btn" disabled={sending}>{sending ? "Subscribing..." : "Subscribe Now"}</button>
      </div>
      {msg && <p style={{ marginTop: 14, fontSize: 14, color: msg.ok ? "#eaf6e0" : "#ffd6d6" }}>{msg.text}</p>}
    </form>
  );
}
