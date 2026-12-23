"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "@/components/Icon";
import { BugForm } from "@/components/forms";
import { Loader, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";

export default function EditBugPage() {
  const { id } = useParams();
  const { data, loading, error } = useApi(`/bugs/${id}`);
  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} />;

  return (
    <>
      <Link href={`/bugs/${id}`} className="back-link"><Icon name="back" size={15} />Back to Bug</Link>
      <div className="page-head"><div><h1>Edit Bug Report</h1><p>Update “{data.bug.title}”.</p></div></div>
      <div style={{ maxWidth: 820 }}><BugForm bug={data.bug} /></div>
    </>
  );
}
