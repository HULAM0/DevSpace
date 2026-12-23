"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import { TaskForm } from "@/components/forms";
import { Loader } from "@/components/ui";

function NewTaskContent() {
  const params = useSearchParams();
  return (
    <>
      <Link href="/tasks" className="back-link"><Icon name="back" size={15} />Back to Tasks</Link>
      <div className="page-head">
        <div>
          <h1>Add New Task</h1>
          <p>Every task belongs to one of your projects.</p>
        </div>
      </div>
      <div style={{ maxWidth: 820 }}>
        <TaskForm defaultProject={params.get("project") || ""} defaultStatus={params.get("status") || ""} />
      </div>
    </>
  );
}

export default function NewTaskPage() {
  return <Suspense fallback={<Loader />}><NewTaskContent /></Suspense>;
}
