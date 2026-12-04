
"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

interface Task {
  id: string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
}

interface Project {
  id: string;
  name: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadTasks() {
    const response: any = await apiRequest("/tasks");
    const data = response?.data ?? response;

    setTasks(
      Array.isArray(data) ? data : data?.tasks ?? data?.items ?? []
    );
  }

  async function loadProjects() {
    const response: any = await apiRequest("/projects");
    const data = response?.data ?? response;

    const projectList: Project[] = Array.isArray(data)
      ? data
      : data?.projects ?? data?.items ?? [];

    setProjects(projectList);

    if (projectList.length > 0) {
      setProjectId((current) =>
        projectList.some((project) => project.id === current)
          ? current
          : projectList[0].id
      );
    } else {
      setProjectId("");
    }
  }

  useEffect(() => {
    async function initialize() {
      try {
        await Promise.all([loadTasks(), loadProjects()]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load data"
        );
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  async function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!projectId) {
      setError("Please create a project before creating a task.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await apiRequest("/tasks", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          projectId,
        }),
      });

      setTitle("");
      setDescription("");

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create task"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Tasks</h1>
        <p className="mt-2 text-slate-500">
          Create and manage tasks across your projects.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <form
        onSubmit={createTask}
        className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Create New Task</h2>

        <input
          required
          minLength={2}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
          className="w-full rounded-lg border px-4 py-3"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Task description"
          rows={3}
          className="w-full rounded-lg border px-4 py-3"
        />

        <select
          required
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          disabled={projects.length === 0}
          className="w-full rounded-lg border px-4 py-3"
        >
          {projects.length === 0 ? (
            <option value="">No projects available</option>
          ) : (
            projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))
          )}
        </select>

        {projects.length === 0 && (
          <p className="text-sm text-amber-600">
            Create a project first to add tasks.
          </p>
        )}

        <button
          type="submit"
          disabled={saving || projects.length === 0}
          className="rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Task"}
        </button>
      </form>

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold">All Tasks</h2>

        {loading ? (
          <p className="text-slate-500">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="text-slate-500">No tasks found.</p>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
              >
                <div>
                  <h3 className="font-semibold text-slate-800">
                    {task.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {task.description || "No description"}
                  </p>
                </div>

                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">
                    {task.status || "Pending"}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                    {task.priority || "Normal"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
