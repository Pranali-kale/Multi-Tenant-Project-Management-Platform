
"use client";

import { useState } from "react";

export default function OrganizationsPage() {
  const [organizationName, setOrganizationName] = useState(
    "Your Organization"
  );

  const [description, setDescription] = useState(
    "Manage your organization and workspace details."
  );

  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(true);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Organizations
          </h1>
          <p className="mt-2 text-slate-500">
            Manage your organization and workspace information.
          </p>
        </div>

        <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-100 text-2xl font-bold text-blue-700">
              {organizationName.charAt(0).toUpperCase()}
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {organizationName}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Organization workspace
              </p>
              <span className="mt-2 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                Current Organization
              </span>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-xl border bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-xl font-semibold text-slate-900">
              Organization Settings
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Update your organization information.
            </p>

            {saved && (
              <div className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                Changes updated in this page preview. They are not saved to
                the database yet.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => {
                    setOrganizationName(e.target.value);
                    setSaved(false);
                  }}
                  required
                  minLength={2}
                  maxLength={100}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setSaved(false);
                  }}
                  rows={4}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Save Changes
              </button>
            </form>
          </section>

          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">
              Organization Overview
            </h2>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-sm text-slate-500">Workspace</p>
                <p className="mt-1 font-semibold text-slate-900">
                  Active
                </p>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-slate-500">Access Model</p>
                <p className="mt-1 font-semibold text-slate-900">
                  Role Based Access Control
                </p>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-slate-500">Available Roles</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["OWNER", "PROJECT_MANAGER", "TEAM_MEMBER", "AUDITOR"].map(
                    (role) => (
                      <span
                        key={role}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        {role.replace("_", " ")}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
