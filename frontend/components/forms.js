"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import api, { errorMessage } from "@/lib/api";
import useApi from "@/lib/useApi";
import Icon from "./Icon";
import { useToast } from "@/context/ToastContext";
import {
  PROJECT_STATUSES, PROJECT_CATEGORIES, TASK_STATUSES, TASK_PRIORITIES,
  BUG_SEVERITIES, BUG_PRIORITIES, BUG_STATUSES, toInputDate, formatBytes, readFilesAsPayload,
} from "@/lib/utils";

// ---------- small building blocks ----------
function Field({ label, error, hint, full, children }) {
  return (
    <div className={`field ${full ? "full" : ""}`}>
      <label>{label}</label>
      {children}
      {error ? <span className="error-text">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

function Select({ value, onChange, options, invalid, placeholder }) {
  return (
    <select className={`select ${invalid ? "invalid" : ""}`} value={value} onChange={onChange}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (typeof o === "string"
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

// Generic form logic: holds values, validates, sends POST or PUT
function useForm(initial, validate) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submit = async (send) => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setServerError("");
    try {
      await send(values);
    } catch (err) {
      setServerError(errorMessage(err));
      setSaving(false);
    }
  };

  return { values, errors, serverError, saving, set, submit };
}

// Projects of the logged-in user, for "Select project" dropdowns
function useProjectOptions() {
  const { data } = useApi("/projects?scope=all");
  return (data?.projects || []).map((p) => ({ value: p._id, label: p.name }));
}

function useTeamOptions() {
  const { data } = useApi("/teams");
  return (data?.teams || []).filter((t) => t.myRole === "senior").map((t) => ({ value: t._id, label: t.name }));
}

// ======================= PROJECT FORM =======================
export function ProjectForm({ project }) {
  const router = useRouter();
  const { showToast } = useToast();
  const editing = Boolean(project);
  const teamOptions = useTeamOptions();
  const fileRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [assignedMembers, setAssignedMembers] = useState(
    () => (project?.assignedMembers || []).map((m) => String(m._id || m))
  );

  const addFiles = (list) => {
    const incoming = Array.from(list || []);
    setFiles((prev) => [...prev, ...incoming].slice(0, 5));
  };

  const toggleMember = (userId) => {
    const idStr = String(userId);
    setAssignedMembers((prev) => (prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]));
  };

  const f = useForm(
    {
      name: project?.name || "",
      description: project?.description || "",
      requirements: project?.requirements || "",
      team: project?.team?._id || project?.team || "",
      category: project?.category || "Web App",
      technologies: (project?.technologies || []).join(", "),
      status: project?.status || "Planning",
      startDate: toInputDate(project?.startDate) || toInputDate(new Date()),
      deadline: toInputDate(project?.deadline),
    },
    (v) => {
      const e = {};
      if (!v.name.trim()) e.name = "Project name is required";
      if (!v.description.trim()) e.description = "Please add a short description";
      if (!v.deadline) e.deadline = "Please choose a deadline";
      if (v.startDate && v.deadline && v.deadline < v.startDate) e.deadline = "Deadline must be after the start date";
      return e;
    }
  );

  const activeTeamId = f.values.team || project?.team?._id || project?.team || "";
  const { data: teamData } = useApi(activeTeamId ? `/teams/${activeTeamId}` : null);
  const teamMembers = teamData?.members || [];

  const onSubmit = (e) => {
    e.preventDefault();
    f.submit(async (values) => {
      const payloadValues = activeTeamId ? { ...values, assignedMembers } : { ...values, assignedMembers: [] };
      if (editing) {
        await api.put(`/projects/${project._id}`, payloadValues);
        if (files.length) {
          const payload = await readFilesAsPayload(files);
          await api.post(`/projects/${project._id}/attachments`, { files: payload });
        }
        showToast("Project updated successfully!", "success");
        router.push(`/projects/${project._id}`);
      } else {
        const res = await api.post("/projects", payloadValues);
        const newId = res.data.project._id;
        if (files.length) {
          const payload = await readFilesAsPayload(files);
          await api.post(`/projects/${newId}/attachments`, { files: payload });
        }
        showToast("Project created successfully!", "success");
        router.push("/projects");
      }
    });
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {f.serverError && <div className="alert error" style={{ marginBottom: 16 }}>{f.serverError}</div>}
      <div className="form-grid">
        <Field label="Project Name *" error={f.errors.name} full>
          <input className={`input ${f.errors.name ? "invalid" : ""}`} value={f.values.name} onChange={f.set("name")} placeholder="e.g. DevSpace App" />
        </Field>
        <Field label="Project Description *" error={f.errors.description} full>
          <textarea className={`textarea ${f.errors.description ? "invalid" : ""}`} value={f.values.description} onChange={f.set("description")} placeholder="What is this project about?" />
        </Field>
        <Field label="Project Requirements" hint="Optional detailed requirements for the team" full>
          <textarea className="textarea" value={f.values.requirements} onChange={f.set("requirements")} placeholder="Deliverables, technical guidelines, milestones..." />
        </Field>
        <Field label="Project Attachments (PDF, ZIP, DOCX, Images, etc.)" full>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              addFiles(e.dataTransfer.files);
            }}
            style={{
              border: `1.5px dashed ${dragActive ? "var(--neon)" : "var(--border-strong)"}`,
              borderRadius: 14,
              padding: "26px 18px",
              textAlign: "center",
              background: dragActive ? "rgba(57, 232, 117, 0.08)" : "var(--surface-2)",
              transition: "border-color .2s, background .2s",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <span className="kpi-icon green" style={{ width: 52, height: 52, borderRadius: 16 }}>
              <Icon name="upload" size={24} />
            </span>
            <button type="button" className="btn btn-primary btn-sm" style={{ borderRadius: 20, padding: "0 22px" }} onClick={() => fileRef.current?.click()}>
              Browse Files
            </button>
            <span className="muted" style={{ fontSize: 12.5 }}>
              or drag &amp; drop up to 5 files here (PDF, ZIP, DOCX, images — max 10 MB each)
            </span>
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          </div>
          {files.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
              {files.map((file, i) => (
                <span key={`${file.name}-${i}`} className="badge green" style={{ gap: 6, padding: "5px 10px" }}>
                  <Icon name="paperclip" size={12} /> {file.name} ({formatBytes(file.size)})
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} aria-label="Remove file" style={{ display: "grid", placeItems: "center" }}>
                    <Icon name="x" size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Field>
        {!editing && teamOptions.length > 0 && (
          <Field label="Team (optional)" full>
            <Select value={f.values.team} onChange={(e) => { f.set("team")(e); setAssignedMembers([]); }} options={teamOptions} placeholder="Personal project (no team)" />
          </Field>
        )}
        {activeTeamId && (
          <Field label="Assign Members" hint="Select joined team members who will work on this project (including yourself)" full>
            {teamMembers.length === 0 ? (
              <span className="muted" style={{ fontSize: 12.5 }}>Loading team members...</span>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {teamMembers.map((m) => {
                  const checked = assignedMembers.includes(String(m.user._id));
                  return (
                    <label
                      key={m.user._id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "7px 12px",
                        borderRadius: 10,
                        border: `1px solid ${checked ? "var(--neon)" : "var(--border)"}`,
                        background: checked ? "rgba(57, 232, 117, 0.1)" : "var(--surface-2)",
                        cursor: "pointer",
                        fontSize: 13,
                      }}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleMember(m.user._id)} style={{ accentColor: "#39e875" }} />
                      <span>{m.user.name}</span>
                      <span className="muted" style={{ fontSize: 11.5 }}>
                        ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </Field>
        )}
        <Field label="Project Category">
          <Select value={f.values.category} onChange={f.set("category")} options={PROJECT_CATEGORIES} />
        </Field>
        <Field label="Project Status">
          <Select value={f.values.status} onChange={f.set("status")} options={PROJECT_STATUSES} />
        </Field>
        <Field label="Start Date">
          <input type="date" className="input" value={f.values.startDate} onChange={f.set("startDate")} />
        </Field>
        <Field label="End Date / Deadline *" error={f.errors.deadline}>
          <input type="date" className={`input ${f.errors.deadline ? "invalid" : ""}`} value={f.values.deadline} onChange={f.set("deadline")} />
        </Field>
        <Field label="Technologies Used" hint="Separate with commas, e.g. Next.js, Express, MongoDB" full>
          <input className="input" value={f.values.technologies} onChange={f.set("technologies")} placeholder="Next.js, Express, MongoDB" />
        </Field>
      </div>
      <div className="form-actions" style={{ marginTop: 22 }}>
        <button type="button" className="btn btn-outline" onClick={() => router.back()}>Cancel</button>
        <button className="btn btn-primary" disabled={f.saving}>{f.saving ? "Saving..." : editing ? "Update Project" : "Create Project"}</button>
      </div>
    </form>
  );
}

// ======================= TASK FORM =======================
export function TaskForm({ task, defaultProject, defaultStatus }) {
  const router = useRouter();
  const { showToast } = useToast();
  const editing = Boolean(task);
  const { data: projData } = useApi("/projects?scope=all");
  const { data: mapData } = useApi("/teams/members-map");
  const projectsList = projData?.projects || [];
  const projectOptions = projectsList.map((p) => ({ value: p._id, label: p.name }));
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};
  const [chosenTeam, setChosenTeam] = useState(task?.team?._id || task?.team || "");

  const f = useForm(
    {
      title: task?.title || "",
      description: task?.description || "",
      project: task?.project?._id || task?.project || defaultProject || "",
      assignedTo: task?.assignedTo?._id || task?.assignedTo || "",
      priority: task?.priority || "Medium",
      status: task?.status || defaultStatus || "To Do",
      dueDate: toInputDate(task?.dueDate),
    },
    (v) => {
      const e = {};
      if (!v.title.trim()) e.title = "Task title is required";
      if (!v.project) e.project = "Please select a project";
      return e;
    }
  );

  // Use project's team automatically, or let user pick a team if personal project
  const selectedProject = projectsList.find((p) => String(p._id) === String(f.values.project));
  const projectTeamId = selectedProject?.team?._id || selectedProject?.team || "";
  const activeTeamId = projectTeamId || chosenTeam || (allTeams.length === 1 ? String(allTeams[0]._id) : "");
  const teamMembers = activeTeamId ? (membersByTeam[String(activeTeamId)] || []) : [];

  const onSubmit = (e) => {
    e.preventDefault();
    f.submit(async (values) => {
      const payload = activeTeamId ? { ...values, team: activeTeamId } : values;
      if (editing) {
        await api.put(`/tasks/${task._id}`, payload);
        showToast("Task updated successfully!", "success");
        router.push(`/tasks/${task._id}`);
      } else {
        await api.post("/tasks", payload);
        showToast("Task created successfully!", "success");
        router.push(values.assignedTo ? "/my-tasks" : defaultProject ? `/projects/${defaultProject}` : "/tasks");
      }
    });
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {f.serverError && <div className="alert error" style={{ marginBottom: 16 }}>{f.serverError}</div>}
      {projectOptions.length === 0 && (
        <div className="alert error" style={{ marginBottom: 16 }}>You need to create a project before adding tasks.</div>
      )}
      <div className="form-grid">
        <Field label="Task Title *" error={f.errors.title} full>
          <input className={`input ${f.errors.title ? "invalid" : ""}`} value={f.values.title} onChange={f.set("title")} placeholder="e.g. Build login API" />
        </Field>
        <Field label="Task Description" full>
          <textarea className="textarea" value={f.values.description} onChange={f.set("description")} placeholder="Details, acceptance criteria, notes..." />
        </Field>
        <Field label="Select Project *" error={f.errors.project}>
          <Select value={f.values.project} onChange={f.set("project")} options={projectOptions} placeholder="Choose a project" invalid={f.errors.project} />
        </Field>
        {!projectTeamId && allTeams.length > 0 && (
          <Field label="Team (optional)" hint="Select a team to assign this task to a member">
            <Select
              value={activeTeamId}
              onChange={(e) => { setChosenTeam(e.target.value); f.set("assignedTo")({ target: { value: "" } }); }}
              options={allTeams.map((t) => ({ value: t._id, label: t.name }))}
              placeholder="Choose a team"
            />
          </Field>
        )}
        <Field label="Assign To" hint={activeTeamId ? "Select one team member (moves task to My Assigned Tasks)" : "Join or create a team to assign tasks"} full>
          {teamMembers.length === 0 ? (
            <span className="muted" style={{ fontSize: 12.5 }}>No active team members available yet.</span>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 12px",
                  borderRadius: 10,
                  border: `1px solid ${!f.values.assignedTo ? "var(--neon)" : "var(--border)"}`,
                  background: !f.values.assignedTo ? "rgba(57, 232, 117, 0.1)" : "var(--surface-2)",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <input type="radio" name="taskAssignee" checked={!f.values.assignedTo} onChange={() => f.set("assignedTo")({ target: { value: "" } })} style={{ accentColor: "#39e875" }} />
                <span>Unassigned</span>
              </label>
              {teamMembers.map((m) => {
                const checked = String(f.values.assignedTo) === String(m._id);
                return (
                  <label
                    key={m._id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "7px 12px",
                      borderRadius: 10,
                      border: `1px solid ${checked ? "var(--neon)" : "var(--border)"}`,
                      background: checked ? "rgba(57, 232, 117, 0.1)" : "var(--surface-2)",
                      cursor: "pointer",
                      fontSize: 13,
                    }}
                  >
                    <input type="radio" name="taskAssignee" checked={checked} onChange={() => f.set("assignedTo")({ target: { value: m._id } })} style={{ accentColor: "#39e875" }} />
                    <span>{m.name}</span>
                    <span className="muted" style={{ fontSize: 11.5 }}>
                      ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </Field>
        <Field label="Due Date">
          <input type="date" className="input" value={f.values.dueDate} onChange={f.set("dueDate")} />
        </Field>
        <Field label="Priority">
          <Select value={f.values.priority} onChange={f.set("priority")} options={TASK_PRIORITIES} />
        </Field>
        <Field label="Status">
          <Select value={f.values.status} onChange={f.set("status")} options={TASK_STATUSES} />
        </Field>
      </div>
      <div className="form-actions" style={{ marginTop: 22 }}>
        <button type="button" className="btn btn-outline" onClick={() => router.back()}>Cancel</button>
        <button className="btn btn-primary" disabled={f.saving}>{f.saving ? "Saving..." : editing ? "Update Task" : "Create Task"}</button>
      </div>
    </form>
  );
}

// ======================= BUG FORM =======================
export function BugForm({ bug, defaultProject }) {
  const router = useRouter();
  const editing = Boolean(bug);
  const { data: projData } = useApi("/projects?scope=all");
  const { data: mapData } = useApi("/teams/members-map");
  const projectsList = projData?.projects || [];
  const projectOptions = projectsList.map((p) => ({ value: p._id, label: p.name }));
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};
  const [chosenTeam, setChosenTeam] = useState(bug?.team?._id || bug?.team || "");

  const f = useForm(
    {
      title: bug?.title || "",
      description: bug?.description || "",
      project: bug?.project?._id || bug?.project || defaultProject || "",
      assignedTo: bug?.assignedTo?._id || bug?.assignedTo || "",
      stepsToReproduce: bug?.stepsToReproduce || "",
      expectedResult: bug?.expectedResult || "",
      actualResult: bug?.actualResult || "",
      severity: bug?.severity || "Medium",
      priority: bug?.priority || "Medium",
      status: bug?.status || "Open",
    },
    (v) => {
      const e = {};
      if (!v.title.trim()) e.title = "Bug title is required";
      if (!v.description.trim()) e.description = "Please describe the bug";
      if (!v.project) e.project = "Please select a project";
      return e;
    }
  );

  const selectedProject = projectsList.find((p) => String(p._id) === String(f.values.project));
  const projectTeamId = selectedProject?.team?._id || selectedProject?.team || "";
  const activeTeamId = projectTeamId || chosenTeam || (allTeams.length === 1 ? String(allTeams[0]._id) : "");
  const teamMembers = activeTeamId ? (membersByTeam[String(activeTeamId)] || []) : [];

  const onSubmit = (e) => {
    e.preventDefault();
    f.submit(async (values) => {
      const payload = activeTeamId ? { ...values, team: activeTeamId } : values;
      if (editing) {
        await api.put(`/bugs/${bug._id}`, payload);
        router.push(`/bugs/${bug._id}`);
      } else {
        await api.post("/bugs", payload);
        router.push(values.assignedTo ? "/my-bugs" : defaultProject ? `/projects/${defaultProject}` : "/bugs");
      }
    });
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      {f.serverError && <div className="alert error" style={{ marginBottom: 16 }}>{f.serverError}</div>}
      <div className="form-grid">
        <Field label="Bug Title *" error={f.errors.title} full>
          <input className={`input ${f.errors.title ? "invalid" : ""}`} value={f.values.title} onChange={f.set("title")} placeholder="e.g. Login button not responding" />
        </Field>
        <Field label="Bug Description *" error={f.errors.description} full>
          <textarea className={`textarea ${f.errors.description ? "invalid" : ""}`} value={f.values.description} onChange={f.set("description")} placeholder="What is going wrong?" />
        </Field>
        <Field label="Related Project *" error={f.errors.project}>
          <Select value={f.values.project} onChange={f.set("project")} options={projectOptions} placeholder="Choose a project" invalid={f.errors.project} />
        </Field>
        {!projectTeamId && allTeams.length > 0 && (
          <Field label="Team (optional)" hint="Select a team to assign this bug to a member">
            <Select
              value={activeTeamId}
              onChange={(e) => { setChosenTeam(e.target.value); f.set("assignedTo")({ target: { value: "" } }); }}
              options={allTeams.map((t) => ({ value: t._id, label: t.name }))}
              placeholder="Choose a team"
            />
          </Field>
        )}
        <Field label="Assign To" hint={activeTeamId ? "Select one team member (moves bug to My Assigned Bugs)" : "Join or create a team to assign bugs"} full>
          {teamMembers.length === 0 ? (
            <span className="muted" style={{ fontSize: 12.5 }}>No active team members available yet.</span>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 12px",
                  borderRadius: 10,
                  border: `1px solid ${!f.values.assignedTo ? "var(--neon)" : "var(--border)"}`,
                  background: !f.values.assignedTo ? "rgba(57, 232, 117, 0.1)" : "var(--surface-2)",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                <input type="radio" name="bugAssignee" checked={!f.values.assignedTo} onChange={() => f.set("assignedTo")({ target: { value: "" } })} style={{ accentColor: "#39e875" }} />
                <span>Unassigned</span>
              </label>
              {teamMembers.map((m) => {
                const checked = String(f.values.assignedTo) === String(m._id);
                return (
                  <label
                    key={m._id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "7px 12px",
                      borderRadius: 10,
                      border: `1px solid ${checked ? "var(--neon)" : "var(--border)"}`,
                      background: checked ? "rgba(57, 232, 117, 0.1)" : "var(--surface-2)",
                      cursor: "pointer",
                      fontSize: 13,
                    }}
                  >
                    <input type="radio" name="bugAssignee" checked={checked} onChange={() => f.set("assignedTo")({ target: { value: m._id } })} style={{ accentColor: "#39e875" }} />
                    <span>{m.name}</span>
                    <span className="muted" style={{ fontSize: 11.5 }}>
                      ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </Field>
        <Field label="Severity">
          <Select value={f.values.severity} onChange={f.set("severity")} options={BUG_SEVERITIES} />
        </Field>
        <Field label="Priority">
          <Select value={f.values.priority} onChange={f.set("priority")} options={BUG_PRIORITIES} />
        </Field>
        <Field label="Steps to Reproduce" full>
          <textarea className="textarea" value={f.values.stepsToReproduce} onChange={f.set("stepsToReproduce")} placeholder={"1. Go to...\n2. Click on...\n3. See error"} />
        </Field>
        <Field label="Expected Result">
          <textarea className="textarea" style={{ minHeight: 80 }} value={f.values.expectedResult} onChange={f.set("expectedResult")} placeholder="What should happen?" />
        </Field>
        <Field label="Actual Result">
          <textarea className="textarea" style={{ minHeight: 80 }} value={f.values.actualResult} onChange={f.set("actualResult")} placeholder="What actually happens?" />
        </Field>
        <Field label="Status">
          <Select value={f.values.status} onChange={f.set("status")} options={BUG_STATUSES} />
        </Field>
      </div>
      <div className="form-actions" style={{ marginTop: 22 }}>
        <button type="button" className="btn btn-outline" onClick={() => router.back()}>Cancel</button>
        <button className="btn btn-primary" disabled={f.saving}>{f.saving ? "Saving..." : editing ? "Update Bug" : "Report Bug"}</button>
      </div>
    </form>
  );
}
