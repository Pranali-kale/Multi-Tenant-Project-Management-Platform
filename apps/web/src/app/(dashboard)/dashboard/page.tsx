"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

interface Item {
  id: string;
  name?: string;
  title?: string;
  status?: string;
  priority?: string;
}

function extractItems(response: any): Item[] {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.projects)) return data.projects;
  if (Array.isArray(data?.tasks)) return data.tasks;

  return [];
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Item[]>([]);
  const [tasks, setTasks] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [projectResponse, taskResponse] = await Promise.all([
          apiRequest<any>("/projects"),
          apiRequest<any>("/tasks"),
        ]);

        setProjects(extractItems(projectResponse));
        setTasks(extractItems(taskResponse));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard"
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const completedTasks = tasks.filter(
    (task) => task.status?.toUpperCase() === "COMPLETED"
  ).length;

  const stats = [
    { label: "Total Projects", value: projects.length },
    { label: "Total Tasks", value: tasks.length },
    { label: "Completed Tasks", value: completedTasks },
    { label: "Pending Tasks", value: tasks.length - completedTasks },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-500">
          Welcome back! Here's your workspace overview.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading ? "..." : stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Recent Projects
          </h2>

          {loading ? (
            <p className="text-slate-500">Loading projects...</p>
          ) : projects.length === 0 ? (
            <p className="text-slate-500">No projects found.</p>
          ) : (
            <div className="space-y-3">
              {projects.slice(0, 5).map((project) => (
                <div
                  key={project.id}
                  className="rounded-lg bg-slate-50 p-4"
                >
                  <p className="font-medium text-slate-800">
                    {project.name || project.title || "Untitled project"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Recent Tasks
          </h2>

          {loading ? (
            <p className="text-slate-500">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="text-slate-500">No tasks found.</p>
          ) : (
            <div className="space-y-3">
              {tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 p-4"
                >
                  <p className="font-medium text-slate-800">
                    {task.title || task.name || "Untitled task"}
                  </p>
                  <span className="text-xs text-slate-500">
                    {task.status || "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}