"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import { BugForm } from "@/components/forms";
import { Loader } from "@/components/ui";

function NewBugContent() {
  const params = useSearchParams();
  return (
    <>
      <Link href="/bugs" className="back-link"><Icon name="back" size={15} />Back to Bugs</Link>
      <div className="page-head">
        <div>
          <h1>Report a Bug</h1>
          <p>Clear steps to reproduce make bugs much faster to fix.</p>
        </div>
      </div>
      <div style={{ maxWidth: 820 }}><BugForm defaultProject={params.get("project") || ""} /></div>
    </>
  );
}

export default function NewBugPage() {
  return <Suspense fallback={<Loader />}><NewBugContent /></Suspense>;
}
