"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "@/components/Icon";
import { TaskForm } from "@/components/forms";
import { Loader, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";

export default function EditTaskPage() {
  const { id } = useParams();
  const { data, loading, error } = useApi(`/tasks/${id}`);
  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} />;

  return (
    <>
      <Link href={`/tasks/${id}`} className="back-link"><Icon name="back" size={15} />Back to Task</Link>
      <div className="page-head"><div><h1>Edit Task</h1><p>Update “{data.task.title}”.</p></div></div>
      <div style={{ maxWidth: 820 }}><TaskForm task={data.task} /></div>
    </>
  );
}
