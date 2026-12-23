"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "@/components/Icon";
import { ProjectForm } from "@/components/forms";
import { Loader, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";

export default function EditProjectPage() {
  const { id } = useParams();
  const { data, loading, error } = useApi(`/projects/${id}`);

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} />;

  return (
    <>
      <Link href={`/projects/${id}`} className="back-link"><Icon name="back" size={15} />Back to Project</Link>
      <div className="page-head">
        <div>
          <h1>Edit Project</h1>
          <p>Update the details of “{data.project.name}”.</p>
        </div>
      </div>
      <div style={{ maxWidth: 820 }}><ProjectForm project={data.project} /></div>
    </>
  );
}
