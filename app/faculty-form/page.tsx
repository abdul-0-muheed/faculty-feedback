"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const facultyEnabled = process.env.NEXT_PUBLIC_FACULTY_ENABLED === "true";

function FacultyDisabledPage() {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <p className="text-4xl mb-4">🔒</p>
        <h1 className="text-lg font-semibold text-neutral-900 mb-2">Faculty portal unavailable</h1>
        <p className="text-sm text-neutral-500">This page is not active right now. Contact your administrator.</p>
        <Link href="/" className="inline-block mt-6 text-sm text-neutral-400 hover:text-neutral-700 transition-colors">← Back to home</Link>
      </div>
    </div>
  );
}

export default function FacultyFormPage() {
  if (!facultyEnabled) return <FacultyDisabledPage />;

  const [classes, setClasses] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [facultyName, setFacultyName] = useState("");
  const [selectedClasses, setSelectedClasses] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [yearFilter, setYearFilter] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function loadClasses() {
      try {
        try {
          const cached = localStorage.getItem("cache_classes");
          if (cached && cached !== "undefined") {
            setClasses(JSON.parse(cached));
            setFetching(false);
            return;
          }
        } catch (e) {}
        const { data } = await supabase.from("classes").select("*").order("name");
        if (data) {
          try { localStorage.setItem("cache_classes", JSON.stringify(data)); } catch (e) {}
          setClasses(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    }
    loadClasses();
  }, []);

  const toggleClass = (id: number) => {
    setSelectedClasses(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedClasses.length === 0) {
      alert("Please select at least one class.");
      return;
    }
    setLoading(true);

    const { data: facultyData, error: facultyError } = await supabase
      .from("faculties")
      .insert([{ name: facultyName }])
      .select()
      .single();

    if (facultyError) {
      alert("Error: " + facultyError.message);
      setLoading(false);
      return;
    }

    if (facultyData) {
      const mappings = selectedClasses.map(classId => ({ faculty_id: facultyData.id, class_id: classId }));
      const { error: mappingError } = await supabase.from("faculty_classes").insert(mappings);
      if (mappingError) {
        alert("Faculty added but class mapping failed: " + mappingError.message);
      } else {
        setSubmitted(true);
      }
    }
    setLoading(false);
  };

  // Derive unique year segments (last part of class code e.g. "1ST", "2ND", "3RD")
  const uniqueYears = Array.from(new Set(
    classes.map(c => { const p = c.name.split("-"); return p.length >= 3 ? p[p.length - 1].toUpperCase() : null; }).filter(Boolean)
  )).sort() as string[];

  const filteredClasses = classes.filter(cls => {
    const upper = cls.name.toUpperCase();
    const parts = upper.split("-");
    const year = parts.length >= 3 ? parts[parts.length - 1] : null;
    return upper.includes(searchQuery.toUpperCase()) && (yearFilter ? year === yearFilter : true);
  });

  // Success screen
  if (submitted) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <p className="text-4xl mb-4">✓</p>
          <h1 className="text-lg font-semibold text-neutral-900 mb-2">Registration complete</h1>
          <p className="text-sm text-neutral-500 mb-6">
            <strong>{facultyName}</strong> has been registered and mapped to {selectedClasses.length} class{selectedClasses.length !== 1 ? "es" : ""}.
          </p>
          <button
            onClick={() => { setSubmitted(false); setFacultyName(""); setSelectedClasses([]); setSearchQuery(""); }}
            className="text-sm px-4 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 transition-colors"
          >
            Register another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">

      {/* Top bar */}
      <div className="border-b border-neutral-200 bg-white">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-neutral-700">Feedback Portal</Link>
          <span className="text-xs text-neutral-400">Faculty Registration</span>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl mx-auto px-6 py-10">

        <div className="mb-8">
          <h1 className="text-base font-semibold text-neutral-900">Register your profile</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Enter your name and select all classes you teach.</p>
        </div>

        {fetching ? (
          <p className="text-sm text-neutral-400">Loading classes…</p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">

            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-neutral-600">Full name</label>
              <input
                type="text"
                value={facultyName}
                onChange={e => setFacultyName(e.target.value)}
                placeholder="e.g. Dr. Ahmed"
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white"
              />
            </div>

            {/* Classes */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-neutral-600">Classes you teach</label>
                {selectedClasses.length > 0 && (
                  <span className="text-xs text-neutral-500">{selectedClasses.length} selected</span>
                )}
              </div>

              {/* Search */}
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search classes…"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white"
              />

              {/* Year filter pills */}
              {uniqueYears.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setYearFilter(null)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${yearFilter === null ? "bg-neutral-900 text-white" : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"}`}
                  >All</button>
                  {uniqueYears.map(y => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setYearFilter(y)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${yearFilter === y ? "bg-neutral-900 text-white" : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"}`}
                    >{y} Year</button>
                  ))}
                </div>
              )}

              {/* Class list */}
              <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
                {filteredClasses.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-neutral-400 text-center">
                    {classes.length === 0 ? "No classes available. Ask your admin to add some." : "No classes match your search."}
                  </p>
                ) : (
                  <div className="max-h-60 overflow-y-auto divide-y divide-neutral-100">
                    {filteredClasses.map(cls => {
                      const checked = selectedClasses.includes(cls.id);
                      return (
                        <label
                          key={cls.id}
                          className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors select-none ${checked ? "bg-neutral-50" : "hover:bg-neutral-50"}`}
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${checked ? "bg-neutral-900 border-neutral-900" : "border-neutral-300"}`}>
                            {checked && (
                              <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <input type="checkbox" checked={checked} onChange={() => toggleClass(cls.id)} className="sr-only" />
                          <span className="text-sm font-mono text-neutral-800">{cls.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || classes.length === 0}
              className="px-4 py-2.5 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? "Submitting…" : "Submit registration"}
            </button>

          </form>
        )}
      </div>
    </div>
  );
}
