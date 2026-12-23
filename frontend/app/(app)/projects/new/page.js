import Link from "next/link";
import Icon from "@/components/Icon";
import { ProjectForm } from "@/components/forms";

export default function NewProjectPage() {
  return (
    <>
      <Link href="/projects" className="back-link"><Icon name="back" size={15} />Back to Projects</Link>
      <div className="page-head">
        <div>
          <h1>Create New Project</h1>
          <p>Fill in the details below. Fields marked * are required.</p>
        </div>
      </div>
      <div style={{ maxWidth: 820 }}><ProjectForm /></div>
    </>
  );
}
