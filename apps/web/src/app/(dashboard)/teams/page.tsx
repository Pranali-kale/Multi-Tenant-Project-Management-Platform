
"use client";

import { useState } from "react";

type TeamMember = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: "Active" | "Pending";
};

const initialMembers: TeamMember[] = [
  {
    id: 1,
    name: "Pranali Kale",
    email: "pranali.test@example.com",
    role: "OWNER",
    status: "Active",
  },
];

export default function TeamsPage() {
  const [members, setMembers] = useState(initialMembers);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("TEAM_MEMBER");
  const [search, setSearch] = useState("");

  function handleAddMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const newMember: TeamMember = {
      id: Date.now(),
      name,
      email,
      role,
      status: "Pending",
    };

    setMembers((previous) => [...previous, newMember]);
    setName("");
    setEmail("");
    setRole("TEAM_MEMBER");
    setShowForm(false);
  }

  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.email} ${member.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Team Members
            </h1>
            <p className="mt-2 text-slate-500">
              Manage your organization members and their roles.
            </p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Add Member
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Total Members</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {members.length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Active Members</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {members.filter((m) => m.status === "Active").length}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Pending Members</p>
            <h2 className="mt-2 text-3xl font-bold text-orange-500">
              {members.filter((m) => m.status === "Pending").length}
            </h2>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddMember}
            className="mb-6 space-y-4 rounded-xl border bg-white p-6"
          >
            <h2 className="text-xl font-semibold text-slate-900">
              Add Team Member
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                className="rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
              />

              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
              />

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="TEAM_MEMBER">Team Member</option>
                <option value="PROJECT_MANAGER">Project Manager</option>
                <option value="AUDITOR">Auditor</option>
              </select>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
              >
                Add Member
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-5 py-2.5 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="overflow-hidden rounded-xl border bg-white">
          <div className="flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center">
            <h2 className="text-lg font-semibold text-slate-900">
              All Members
            </h2>

            <input
              type="search"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Member</th>
                  <th className="px-5 py-4 font-medium">Role</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {member.name}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {member.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {member.role.replace("_", " ")}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          member.status === "Active"
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredMembers.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No team members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
