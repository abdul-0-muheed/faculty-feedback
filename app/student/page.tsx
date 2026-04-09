"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { verifyResetPassword } from "./actions";
import Link from "next/link";

// Polyfill for HTTP environments where crypto is undefined (like 192.168.1.X networks)
function generateUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0, v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

type ViewState = "loading" | "class-selection" | "faculty-queue" | "feedback-form" | "completion";

const studentEnabled = process.env.NEXT_PUBLIC_STUDENT_ENABLED === "true";

function StudentDisabledPage() {
  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <p className="text-4xl mb-4">🔒</p>
        <h1 className="text-lg font-semibold text-neutral-900 mb-2">Student portal unavailable</h1>
        <p className="text-sm text-neutral-500">This page is not active right now. Contact your administrator.</p>
        <Link href="/" className="inline-block mt-6 text-sm text-neutral-400 hover:text-neutral-700 transition-colors">← Back to home</Link>
      </div>
    </div>
  );
}

export default function StudentFeedbackPage() {
  if (!studentEnabled) return <StudentDisabledPage />;

  const [viewState, setViewState] = useState<ViewState>("loading");
  const [sessionId, setSessionId] = useState("");
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [pendingClassId, setPendingClassId] = useState<string | null>(null);
  const [facultyQueue, setFacultyQueue] = useState<any[]>([]);
  const [completedFacultyIds, setCompletedFacultyIds] = useState<Set<string>>(new Set());
  const [currentFaculty, setCurrentFaculty] = useState<any | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, { option_id?: string; text_answer?: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [resetPwd, setResetPwd] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [classSearch, setClassSearch] = useState("");
  const [facultySearch, setFacultySearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string | null>(null);

  useEffect(() => { initApp(); }, []);

  async function initApp() {
    try {
      let sid = "";
      try { sid = localStorage.getItem("student_session_id") || ""; } catch (e) {}
      if (!sid) { sid = generateUUID(); try { localStorage.setItem("student_session_id", sid); } catch (e) {} }
      setSessionId(sid);
      let savedClassId = null;
      try { savedClassId = localStorage.getItem("selected_class_id"); } catch (e) {}
      if (savedClassId) await loadFacultyQueue(savedClassId, sid);
      else await fetchClasses();
    } catch (err) { console.error(err); setViewState("class-selection"); }
  }

  async function fetchClasses() {
    try {
      setViewState("loading");
      try {
        const cached = localStorage.getItem("cache_classes");
        if (cached && cached !== "undefined") { setClasses(JSON.parse(cached)); setViewState("class-selection"); return; }
      } catch (e) {}
      const { data } = await supabase.from("classes").select("*").order("name");
      if (data) { try { localStorage.setItem("cache_classes", JSON.stringify(data)); } catch (e) {} setClasses(data); }
    } catch (err) { console.error(err); } finally { setViewState("class-selection"); }
  }

  async function loadFacultyQueue(classId: string, currentSessionId?: string) {
    try {
      const sid = currentSessionId || sessionId;
      try { localStorage.setItem("selected_class_id", classId); } catch (e) {}
      setViewState("loading"); setSelectedClassId(classId);
      let fList: any[] = []; let mappedFromCache = false;
      try {
        const cachedMappings = localStorage.getItem(`cache_faculty_${classId}`);
        if (cachedMappings && cachedMappings !== "undefined") { fList = JSON.parse(cachedMappings); mappedFromCache = true; }
      } catch (e) {}
      if (!mappedFromCache) {
        const { data: mappingData } = await supabase.from("faculty_classes").select("faculty_id, faculties(*)").eq("class_id", classId);
        fList = mappingData?.map((m: any) => m.faculties).filter(Boolean) || [];
        if (fList.length > 0) try { localStorage.setItem(`cache_faculty_${classId}`, JSON.stringify(fList)); } catch (e) {}
      }
      setFacultyQueue(fList);
      const { data: sessionData } = await supabase.from("feedback_sessions").select("faculty_id").eq("student_session_id", sid);
      const completed = new Set<string>();
      sessionData?.forEach(s => completed.add(s.faculty_id));
      setCompletedFacultyIds(completed);
      if (fList.length > 0 && fList.every((f: any) => completed.has(f.id))) setViewState("completion");
      else setViewState("faculty-queue");
    } catch (err) { console.error(err); setViewState("class-selection"); }
  }

  async function startFeedback(faculty: any) {
    try {
      setViewState("loading"); setCurrentFaculty(faculty);
      let questionsLoaded = false;
      try {
        const cachedQ = localStorage.getItem("cache_questions");
        if (cachedQ && cachedQ !== "undefined") { setQuestions(JSON.parse(cachedQ)); questionsLoaded = true; }
      } catch (e) {}
      if (!questionsLoaded) {
        const { data: qData } = await supabase.from("questions").select("*, question_options(*)").eq("active", true).order("created_at");
        if (qData) { try { localStorage.setItem("cache_questions", JSON.stringify(qData)); } catch (e) {} setQuestions(qData); }
      }
      setAnswers({}); setViewState("feedback-form");
    } catch (err) { console.error(err); setViewState("faculty-queue"); }
  }

  const handleAnswerChange = (questionId: string, value: string, type: "mcq" | "text") => {
    setAnswers(prev => ({ ...prev, [questionId]: type === "mcq" ? { option_id: value } : { text_answer: value } }));
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.keys(answers).length < questions.length) { alert("Please answer all questions before submitting."); return; }
    setSubmitting(true);
    const { data: sessionRecord, error: sessionErr } = await supabase
      .from("feedback_sessions")
      .insert([{ student_session_id: sessionId, class_id: selectedClassId, faculty_id: currentFaculty.id }])
      .select().single();
    if (sessionErr) { alert("Error: " + sessionErr.message); setSubmitting(false); return; }
    const answerPayload = Object.entries(answers).map(([qId, r]) => ({ session_id: sessionRecord.id, question_id: qId, option_id: r.option_id || null, text_answer: r.text_answer || null }));
    await supabase.from("answers").insert(answerPayload);
    const newCompleted = new Set(completedFacultyIds);
    newCompleted.add(currentFaculty.id);
    setCompletedFacultyIds(newCompleted);
    if (facultyQueue.every(f => newCompleted.has(f.id))) setViewState("completion");
    else setViewState("faculty-queue");
    setSubmitting(false);
  };

  const handleDeviceReset = async () => {
    const isValid = await verifyResetPassword(resetPwd);
    if (isValid) {
      localStorage.removeItem("student_session_id");
      localStorage.removeItem("selected_class_id");
      setResetPwd(""); setShowReset(false); setSelectedClassId(null);
      setPendingClassId(null); setFacultyQueue([]); setCurrentFaculty(null);
      initApp();
    } else { alert("Invalid password."); }
  };

  // ── Loading screen ──────────────────────────────────────────────────────────
  if (viewState === "loading") {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <p className="text-sm text-neutral-400">Loading…</p>
      </div>
    );
  }

  // ── Derived values ──────────────────────────────────────────────────────────
  const uniqueYears = Array.from(new Set(
    classes.map(c => { const p = c.name.split("-"); return p.length >= 3 ? p[p.length - 1].toUpperCase() : null; }).filter(Boolean)
  )).sort() as string[];

  const filteredClasses = classes.filter(c => {
    const upper = c.name.toUpperCase();
    const year = (() => { const p = upper.split("-"); return p.length >= 3 ? p[p.length - 1] : null; })();
    return upper.includes(classSearch.toUpperCase()) && (yearFilter ? year === yearFilter : true);
  });

  const filteredFaculty = facultyQueue.filter(f => f.name.toLowerCase().includes(facultySearch.toLowerCase()));

  // ── Shell ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-neutral-50">

      {/* Top bar */}
      <div className="border-b border-neutral-200 bg-white sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-neutral-700">Feedback Portal</Link>
          <span className="text-xs text-neutral-400">
            {viewState === "class-selection" && "Select class"}
            {viewState === "faculty-queue" && "Your teachers"}
            {viewState === "feedback-form" && `Evaluating ${currentFaculty?.name}`}
            {viewState === "completion" && "Done"}
          </span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8">

        {/* ── Class selection ──────────────────────────────────────────────── */}
        {viewState === "class-selection" && (
          <div>
            <div className="mb-6">
              <h1 className="text-base font-semibold text-neutral-900">Select your class</h1>
              <p className="text-sm text-neutral-500 mt-0.5">Choose the class you are enrolled in.</p>
            </div>

            {/* Search */}
            <input
              type="text"
              placeholder="Search class…"
              value={classSearch}
              onChange={e => setClassSearch(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white mb-3 uppercase"
            />

            {/* Year filter pills */}
            {uniqueYears.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  onClick={() => setYearFilter(null)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${yearFilter === null ? "bg-neutral-900 text-white" : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"}`}
                >All</button>
                {uniqueYears.map(y => (
                  <button
                    key={y}
                    onClick={() => setYearFilter(y)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${yearFilter === y ? "bg-neutral-900 text-white" : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"}`}
                  >{y} Year</button>
                ))}
              </div>
            )}

            {/* Class list */}
            {classes.length === 0 ? (
              <p className="text-sm text-neutral-400">No classes available.</p>
            ) : (
              <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white divide-y divide-neutral-100">
                {filteredClasses.length === 0
                  ? <p className="px-4 py-6 text-sm text-neutral-400 text-center">No matching classes.</p>
                  : filteredClasses.map(c => (
                    <button
                      key={c.id}
                      onClick={() => setPendingClassId(c.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors ${pendingClassId === c.id ? "bg-neutral-100" : "hover:bg-neutral-50"}`}
                    >
                      <span className="text-sm font-mono font-medium text-neutral-800">{c.name.toUpperCase()}</span>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${pendingClassId === c.id ? "border-neutral-900" : "border-neutral-300"}`}>
                        {pendingClassId === c.id && <div className="w-2 h-2 rounded-full bg-neutral-900" />}
                      </div>
                    </button>
                  ))}
              </div>
            )}

            {/* Confirm bar */}
            {pendingClassId && (
              <div className="fixed bottom-0 left-0 w-full bg-white border-t border-neutral-200 p-4 z-40">
                <div className="max-w-2xl mx-auto">
                  <button
                    onClick={() => loadFacultyQueue(pendingClassId)}
                    className="w-full py-2.5 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition-colors"
                  >
                    Confirm class
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Faculty queue ─────────────────────────────────────────────────── */}
        {viewState === "faculty-queue" && (
          <div>
            <div className="mb-6">
              <h1 className="text-base font-semibold text-neutral-900">Your teachers</h1>
              <p className="text-sm text-neutral-500 mt-0.5">Submit feedback for each teacher below.</p>
            </div>

            {facultyQueue.length === 0 ? (
              <p className="text-sm text-neutral-400">No teachers found for this class.</p>
            ) : (
              <div>
                <input
                  type="text"
                  placeholder="Search teacher…"
                  value={facultySearch}
                  onChange={e => setFacultySearch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white mb-4"
                />

                <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white divide-y divide-neutral-100">
                  {filteredFaculty.map(f => {
                    const isDone = completedFacultyIds.has(f.id);
                    return (
                      <div key={f.id} className={`flex items-center justify-between px-4 py-3 ${isDone ? "opacity-50" : ""}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center text-sm font-semibold flex-shrink-0">
                            {f.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-neutral-900">{f.name}</p>
                            <p className="text-xs text-neutral-400">{isDone ? "✓ Submitted" : "Pending"}</p>
                          </div>
                        </div>
                        {!isDone && (
                          <button
                            onClick={() => startFeedback(f)}
                            className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-700 transition-colors flex-shrink-0"
                          >
                            Give feedback
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Feedback form ─────────────────────────────────────────────────── */}
        {viewState === "feedback-form" && (
          <div>
            {/* Faculty header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center text-sm font-semibold">
                  {currentFaculty?.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-xs text-neutral-400">Evaluating</p>
                  <p className="text-sm font-semibold text-neutral-900">{currentFaculty?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setViewState("faculty-queue")}
                className="text-xs text-neutral-400 hover:text-neutral-700 transition-colors"
              >← Back</button>
            </div>

            {questions.length === 0 ? (
              <p className="text-sm text-neutral-500">No questions configured. Contact administrator.</p>
            ) : (
              <form onSubmit={submitFeedback}>
                <div className="flex flex-col gap-5 pb-24">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="border border-neutral-200 rounded-lg bg-white p-5">
                      <p className="text-sm font-medium text-neutral-800 mb-4">
                        <span className="text-neutral-400 mr-1">{idx + 1}.</span> {q.question_text}
                      </p>

                      {q.type === "mcq" ? (
                        <div className="flex flex-col gap-2">
                          {q.question_options?.map((opt: any) => {
                            const selected = answers[q.id]?.option_id === opt.id;
                            return (
                              <label
                                key={opt.id}
                                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border cursor-pointer transition-colors ${selected ? "bg-neutral-100 border-neutral-400" : "border-neutral-200 hover:bg-neutral-50"}`}
                              >
                                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected ? "border-neutral-900" : "border-neutral-300"}`}>
                                  {selected && <div className="w-2 h-2 rounded-full bg-neutral-900" />}
                                </div>
                                <input type="radio" className="sr-only" name={q.id} value={opt.id} checked={selected} onChange={() => handleAnswerChange(q.id, opt.id, "mcq")} />
                                <span className="text-sm text-neutral-700">{opt.option_text}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <textarea
                          className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent resize-none min-h-[100px]"
                          placeholder="Write your feedback…"
                          value={answers[q.id]?.text_answer || ""}
                          onChange={e => handleAnswerChange(q.id, e.target.value, "text")}
                          required
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Submit bar */}
                <div className="fixed bottom-0 left-0 w-full bg-white border-t border-neutral-200 p-4 z-40">
                  <div className="max-w-2xl mx-auto flex gap-3">
                    <button
                      type="button"
                      onClick={() => setViewState("faculty-queue")}
                      className="px-4 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-600 hover:bg-neutral-50 transition-colors sm:hidden"
                    >Back</button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-2.5 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition-colors disabled:opacity-40"
                    >{submitting ? "Submitting…" : "Submit feedback"}</button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ── Completion ───────────────────────────────────────────────────── */}
        {viewState === "completion" && (
          <div>
            <div className="text-center py-12">
              <p className="text-4xl mb-4">✓</p>
              <h1 className="text-lg font-semibold text-neutral-900 mb-2">All done!</h1>
              <p className="text-sm text-neutral-500">Thank you. You have submitted feedback for all your teachers.</p>
            </div>

            {/* Admin reset */}
            <div className="mt-8 pt-6 border-t border-neutral-100">
              {!showReset ? (
                <button
                  onClick={() => setShowReset(true)}
                  className="w-full text-xs text-neutral-300 hover:text-neutral-500 transition-colors"
                >Admin: reset session</button>
              ) : (
                <div className="max-w-xs mx-auto bg-white border border-neutral-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-neutral-500 text-center mb-3">Admin override</p>
                  <input
                    type="password"
                    placeholder="Passcode"
                    value={resetPwd}
                    onChange={e => setResetPwd(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleDeviceReset()}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-center font-mono text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900 mb-3"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button onClick={() => setShowReset(false)} className="flex-1 py-2 rounded-lg border border-neutral-200 text-xs text-neutral-600 hover:bg-neutral-50 transition-colors">Cancel</button>
                    <button onClick={handleDeviceReset} className="flex-1 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-500 transition-colors">Reset device</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
