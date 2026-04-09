import Link from "next/link";

const studentEnabled = process.env.NEXT_PUBLIC_STUDENT_ENABLED === "true";
const facultyEnabled = process.env.NEXT_PUBLIC_FACULTY_ENABLED === "true";

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">

      {/* Top bar */}
      <div className="border-b border-neutral-200 bg-white">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="text-sm font-semibold tracking-tight text-neutral-700">
            Feedback Portal
          </span>
          <Link
            href="/admin"
            className="text-xs text-red-400 hover:text-neutral-700 transition-colors"
          >
            Admin console
          </Link>
        </div>
      </div>

      {/* Main */}
      <div className="max-w-3xl mx-auto px-6 py-16">

        <div className="mb-10">
          <h1 className="text-2xl font-semibold text-neutral-900 mb-1">
            Welcome
          </h1>
          <p className="text-sm text-neutral-500">
            Internal faculty feedback system. Select your role to continue.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PortalCard
            href="/student"
            enabled={studentEnabled}
            icon="🎓"
            title="Student"
            description="Evaluate your assigned faculty members for this session."
            cta="Open student form"
          />
          <PortalCard
            href="/faculty-form"
            enabled={facultyEnabled}
            icon="🧑‍🏫"
            title="Faculty"
            description="Register your profile and link to the classes you teach."
            cta="Open faculty form"
          />
        </div>

        {/* Status strip */}
        <div className="mt-10 flex flex-wrap gap-4 text-xs text-neutral-400">
          <StatusPill label="Student portal" active={studentEnabled} />
          <StatusPill label="Faculty portal" active={facultyEnabled} />
        </div>

      </div>
    </div>
  );
}

function PortalCard({
  href,
  enabled,
  icon,
  title,
  description,
  cta,
}: {
  href: string;
  enabled: boolean;
  icon: string;
  title: string;
  description: string;
  cta: string;
}) {
  const base =
    "flex flex-col gap-4 p-6 rounded-xl border bg-white transition-all duration-150";

  if (!enabled) {
    return (
      <div className={`${base} border-neutral-100 opacity-50 cursor-not-allowed select-none`}>
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="font-medium text-neutral-500">{title}</p>
          <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{description}</p>
        </div>
        <span className="text-xs text-neutral-300 mt-auto">Unavailable</span>
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={`${base} border-neutral-200 hover:border-neutral-400 hover:shadow-sm group`}
    >
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="font-medium text-neutral-800 group-hover:text-neutral-900">{title}</p>
        <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{description}</p>
      </div>
      <span className="text-xs text-neutral-400 group-hover:text-neutral-600 mt-auto transition-colors">
        {cta} →
      </span>
    </Link>
  );
}

function StatusPill({ label, active }: { label: string; active: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className={`w-1.5 h-1.5 rounded-full ${active ? "bg-emerald-400" : "bg-neutral-300"}`}
      />
      {label}: {active ? "active" : "disabled"}
    </span>
  );
}
