
"use client";

import { useState } from "react";

type Tab = "profile" | "security" | "notifications" | "appearance";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  const [name, setName] = useState("Pranali Kale");
  const [email, setEmail] = useState("pranali.test@example.com");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [notifications, setNotifications] = useState({
    email: true,
    taskUpdates: true,
    projectUpdates: true,
    teamInvitations: true,
  });

  const [theme, setTheme] = useState("light");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleProfileSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Profile changes updated in this preview.");
    setError("");
  }

  function handlePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setMessage(
      "Password form validated. Connect the backend password-change API to save it."
    );

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  function handleNotificationSave() {
    setMessage("Notification preferences updated in this preview.");
    setError("");
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "security", label: "Security" },
    { id: "notifications", label: "Notifications" },
    { id: "appearance", label: "Appearance" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
          <p className="mt-2 text-slate-500">
            Manage your account, security and application preferences.
          </p>
          <p className="mt-2 text-xs text-amber-700">
            Preview mode — settings are not yet saved to the backend.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          <aside className="h-fit rounded-xl border bg-white p-3 shadow-sm">
            <nav className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMessage("");
                    setError("");
                  }}
                  className={`whitespace-nowrap rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </aside>

          <section className="rounded-xl border bg-white p-6 shadow-sm lg:col-span-3">
            {message && (
              <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                {message}
              </div>
            )}

            {error && (
              <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {activeTab === "profile" && (
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Profile Settings
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update your personal account information.
                </p>

                <form onSubmit={handleProfileSave} className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                  >
                    Save Profile
                  </button>
                </form>
              </div>
            )}

            {activeTab === "security" && (
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Security Settings
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Change your account password.
                </p>

                <form
                  onSubmit={handlePasswordChange}
                  className="mt-6 space-y-5"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                  >
                    Update Password
                  </button>
                </form>
              </div>
            )}

            {activeTab === "notifications" && (
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Notification Preferences
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose which notifications you want to receive.
                </p>

                <div className="mt-6 divide-y">
                  {[
                    {
                      key: "email",
                      label: "Email Notifications",
                      description: "Receive notifications through email.",
                    },
                    {
                      key: "taskUpdates",
                      label: "Task Updates",
                      description: "Get notified when tasks are updated.",
                    },
                    {
                      key: "projectUpdates",
                      label: "Project Updates",
                      description: "Receive project activity notifications.",
                    },
                    {
                      key: "teamInvitations",
                      label: "Team Invitations",
                      description: "Get notified about team invitations.",
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between gap-4 py-5"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.label}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {item.description}
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={
                          notifications[
                            item.key as keyof typeof notifications
                          ]
                        }
                        onChange={(e) =>
                          setNotifications((previous) => ({
                            ...previous,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="h-5 w-5 accent-blue-600"
                      />
                    </label>
                  ))}
                </div>

                <button
                  onClick={handleNotificationSave}
                  className="mt-5 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  Save Preferences
                </button>
              </div>
            )}

            {activeTab === "appearance" && (
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Appearance
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose your preferred application theme.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    { value: "light", label: "Light Mode" },
                    { value: "dark", label: "Dark Mode" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setTheme(option.value);
                        setMessage(`${option.label} selected in this preview.`);
                        setError("");
                      }}
                      className={`rounded-xl border-2 p-6 text-left transition ${
                        theme === option.value
                          ? "border-blue-600 bg-blue-50"
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      <div
                        className={`mb-4 h-20 rounded-lg ${
                          option.value === "light"
                            ? "border bg-white"
                            : "bg-slate-900"
                        }`}
                      />
                      <p className="font-semibold text-slate-900">
                        {option.label}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {theme === option.value ? "Selected" : "Select theme"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
