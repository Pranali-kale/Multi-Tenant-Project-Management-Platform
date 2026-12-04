
"use client";

const stats = [
  { title: "Total Projects", value: "24", change: "+12%", color: "bg-blue-500" },
  { title: "Total Tasks", value: "156", change: "+8%", color: "bg-violet-500" },
  { title: "Completed Tasks", value: "98", change: "+18%", color: "bg-green-500" },
  { title: "Pending Tasks", value: "58", change: "-5%", color: "bg-orange-500" },
];

const weeklyData = [
  { day: "Mon", completed: 35, pending: 20 },
  { day: "Tue", completed: 55, pending: 30 },
  { day: "Wed", completed: 45, pending: 25 },
  { day: "Thu", completed: 70, pending: 20 },
  { day: "Fri", completed: 60, pending: 35 },
  { day: "Sat", completed: 85, pending: 15 },
  { day: "Sun", completed: 50, pending: 25 },
];

export default function AnalyticsPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Analytics</h1>
          <p className="mt-2 text-slate-500">
            Track project performance and task progress.
          </p>
          <p className="mt-2 text-xs text-amber-700">
            Sample preview data — connect the analytics API for live metrics.
          </p>
        </div>

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.title} className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{stat.title}</p>
                <span className={`h-3 w-3 rounded-full ${stat.color}`} />
              </div>
              <h2 className="mt-4 text-3xl font-bold text-slate-900">
                {stat.value}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                <span className="font-semibold text-green-600">{stat.change}</span>
                {" "}from last week
              </p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            Weekly Task Activity
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Completed and pending tasks throughout the week
          </p>

          <div className="mt-8 flex h-64 items-end justify-around gap-3 border-b border-slate-200 px-2">
            {weeklyData.map((item) => (
              <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex h-full w-full max-w-12 items-end gap-1">
                  <div
                    title={`${item.completed} completed`}
                    className="w-1/2 rounded-t bg-blue-500"
                    style={{ height: `${item.completed}%` }}
                  />
                  <div
                    title={`${item.pending} pending`}
                    className="w-1/2 rounded-t bg-orange-400"
                    style={{ height: `${item.pending}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500">{item.day}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-6 text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-3 w-3 rounded bg-blue-500" />
              Completed
            </span>
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-3 w-3 rounded bg-orange-400" />
              Pending
            </span>
          </div>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Project Completion
            </h2>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[72%] rounded-full bg-green-500" />
            </div>
            <p className="mt-3 text-sm text-slate-500">
              72% sample project completion
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              Task Completion
            </h2>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[63%] rounded-full bg-blue-500" />
            </div>
            <p className="mt-3 text-sm text-slate-500">
              63% sample task completion
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
