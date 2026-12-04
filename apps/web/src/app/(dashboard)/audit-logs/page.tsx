
"use client";

import { useMemo, useState } from "react";

type AuditLog = {
  id: number;
  user: string;
  email: string;
  action: string;
  resource: string;
  details: string;
  date: string;
  status: "SUCCESS" | "FAILED";
};

const sampleLogs: AuditLog[] = [
  {
    id: 1,
    user: "Pranali Kale",
    email: "pranali.test@example.com",
    action: "LOGIN",
    resource: "Authentication",
    details: "User logged into the platform",
    date: "2026-12-04T09:30:00",
    status: "SUCCESS",
  },
  {
    id: 2,
    user: "Pranali Kale",
    email: "pranali.test@example.com",
    action: "CREATE",
    resource: "Project",
    details: "Created a new project",
    date: "2026-12-04T10:15:00",
    status: "SUCCESS",
  },
  {
    id: 3,
    user: "Rahul Sharma",
    email: "rahul@example.com",
    action: "UPDATE",
    resource: "Task",
    details: "Updated task status",
    date: "2026-12-04T11:20:00",
    status: "SUCCESS",
  },
  {
    id: 4,
    user: "Priya Patil",
    email: "priya@example.com",
    action: "INVITE",
    resource: "Team",
    details: "Invited a new team member",
    date: "2026-12-04T12:00:00",
    status: "SUCCESS",
  },
  {
    id: 5,
    user: "Unknown User",
    email: "unknown@example.com",
    action: "LOGIN",
    resource: "Authentication",
    details: "Login attempt failed",
    date: "2026-12-04T12:30:00",
    status: "FAILED",
  },
];

export default function AuditLogsPage() {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredLogs = useMemo(() => {
    return sampleLogs.filter((log) => {
      const matchesSearch =
        `${log.user} ${log.email} ${log.action} ${log.resource} ${log.details}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesAction =
        actionFilter === "ALL" || log.action === actionFilter;

      const matchesStatus =
        statusFilter === "ALL" || log.status === statusFilter;

      return matchesSearch && matchesAction && matchesStatus;
    });
  }, [search, actionFilter, statusFilter]);

  function exportCSV() {
    const headers = [
      "User",
      "Email",
      "Action",
      "Resource",
      "Details",
      "Date",
      "Status",
    ];

    const rows = filteredLogs.map((log) => [
      log.user,
      log.email,
      log.action,
      log.resource,
      log.details,
      new Date(log.date).toLocaleString(),
      log.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "audit-logs.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Audit Logs
            </h1>
            <p className="mt-2 text-slate-500">
              Monitor and review activities performed across your organization.
            </p>
            <p className="mt-2 text-xs text-amber-700">
              Sample preview data — connect the audit API for real records.
            </p>
          </div>

          <button
            onClick={exportCSV}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Export CSV
          </button>
        </div>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Total Activities</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {sampleLogs.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Successful Activities</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {sampleLogs.filter((log) => log.status === "SUCCESS").length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Failed Activities</p>
            <h2 className="mt-2 text-3xl font-bold text-red-600">
              {sampleLogs.filter((log) => log.status === "FAILED").length}
            </h2>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b p-5 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Activity History
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                placeholder="Search activities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
              />

              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
              >
                <option value="ALL">All Actions</option>
                <option value="LOGIN">Login</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="INVITE">Invite</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
              >
                <option value="ALL">All Status</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">User</th>
                  <th className="px-5 py-4 font-medium">Action</th>
                  <th className="px-5 py-4 font-medium">Resource</th>
                  <th className="px-5 py-4 font-medium">Details</th>
                  <th className="px-5 py-4 font-medium">Date & Time</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {log.user}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {log.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {log.action}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {log.resource}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {log.details}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {new Date(log.date).toLocaleString()}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          log.status === "SUCCESS"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No audit logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t px-5 py-4 text-sm text-slate-500">
            Showing {filteredLogs.length} of {sampleLogs.length} activities
          </div>
        </section>
      </div>
    </main>
  );
}
