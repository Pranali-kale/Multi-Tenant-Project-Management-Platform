"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

interface Project {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadProjects() {
    try {
      const response: any = await apiRequest("/projects");
      const data = response?.data ?? response;

      setProjects(
        Array.isArray(data)
          ? data
          : data?.projects ?? data?.items ?? []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function createProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify({ name, description }),
      });

      setName("");
      setDescription("");
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Projects</h1>
        <p className="mt-2 text-slate-500">
          Create and manage your organization's projects.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <form
        onSubmit={createProject}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Create New Project</h2>

        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Project description"
          rows={3}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
        />

        <button
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Project"}
        </button>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold">All Projects</h2>

        {loading ? (
          <p className="text-slate-500">Loading...</p>
        ) : projects.length === 0 ? (
          <p className="text-slate-500">No projects available yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <div key={project.id} className="rounded-lg border p-5">
                <h3 className="font-semibold text-slate-900">
                  {project.name || project.title || "Untitled project"}
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  {project.description || "No description"}
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Status: {project.status || "Active"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}