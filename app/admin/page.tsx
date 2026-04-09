"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Link from "next/link";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// ─── Shared primitives ────────────────────────────────────────────────────────

function Btn({ children, onClick, variant = "default", type = "button", disabled = false, className = "" }: {
    children: React.ReactNode; onClick?: () => void; variant?: "default" | "primary" | "danger" | "ghost";
    type?: "button" | "submit"; disabled?: boolean; className?: string;
}) {
    const base = "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
    const styles: Record<string, string> = {
        default: "bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50",
        primary: "bg-neutral-900 text-white hover:bg-neutral-700",
        danger: "bg-white border border-neutral-200 text-red-600 hover:bg-red-50",
        ghost: "text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100",
    };
    return <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${styles[variant]} ${className}`}>{children}</button>;
}

function Input({ value, onChange, placeholder, type = "text", required = false }: {
    value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean;
}) {
    return (
        <input
            type={type} value={value} onChange={e => onChange(e.target.value)}
            placeholder={placeholder} required={required}
            className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
        />
    );
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-neutral-200">
                <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
                    <h2 className="text-sm font-semibold text-neutral-800">{title}</h2>
                    <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700 text-lg leading-none">✕</button>
                </div>
                <div className="px-6 py-5">{children}</div>
            </div>
        </div>
    );
}

function Section({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between mb-6">
            <div>
                <h1 className="text-base font-semibold text-neutral-900">{title}</h1>
                {description && <p className="text-sm text-neutral-500 mt-0.5">{description}</p>}
            </div>
            {action}
        </div>
    );
}

function Table({ headers, children, empty }: { headers: string[]; children: React.ReactNode; empty?: boolean }) {
    return (
        <div className="border border-neutral-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm text-left">
                <thead className="bg-neutral-50 border-b border-neutral-200">
                    <tr>
                        {headers.map(h => <th key={h} className="px-4 py-2.5 text-xs font-medium text-neutral-500 uppercase tracking-wide">{h}</th>)}
                    </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 bg-white">
                    {empty
                        ? <tr><td colSpan={headers.length} className="px-4 py-10 text-center text-sm text-neutral-400">Nothing here yet.</td></tr>
                        : children}
                </tbody>
            </table>
        </div>
    );
}

// ─── Admin shell ──────────────────────────────────────────────────────────────

export default function AdminDashboard() {
    const [session, setSession] = useState<any>(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("classes");

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
        return () => subscription.unsubscribe();
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) alert(error.message);
        setLoading(false);
    };

    if (!session) {
        return (
            <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
                <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-xl shadow-sm p-8">
                    <div className="mb-6">
                        <p className="text-xs text-neutral-500 uppercase tracking-wide font-medium mb-1">Admin console</p>
                        <h1 className="text-xl font-semibold text-neutral-900">Sign in</h1>
                    </div>
                    <form onSubmit={handleLogin} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-neutral-600">Email</label>
                            <Input type="email" value={email} onChange={setEmail} placeholder="admin@college.edu" required />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-neutral-600">Password</label>
                            <Input type="password" value={password} onChange={setPassword} placeholder="••••••••" required />
                        </div>
                        <Btn type="submit" variant="primary" disabled={loading} className="justify-center mt-2">
                            {loading ? "Signing in…" : "Sign in"}
                        </Btn>
                    </form>
                </div>
            </div>
        );
    }

    const tabs = [
        { id: "classes", label: "Classes" },
        { id: "faculty", label: "Faculty" },
        { id: "questions", label: "Questions" },
        { id: "analytics", label: "Analytics" },
    ];

    return (
        <div className="min-h-screen bg-neutral-50">
            {/* Top bar */}
            <div className="border-b border-neutral-200 bg-white">
                <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <Link href="/" className="text-sm font-semibold text-neutral-700">Feedback Portal</Link>
                        <span className="text-neutral-200">|</span>
                        <nav className="flex items-center gap-1">
                            {tabs.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => setActiveTab(t.id)}
                                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === t.id ? "bg-neutral-100 text-neutral-900" : "text-neutral-500 hover:text-neutral-800"}`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </nav>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-neutral-400 hidden sm:block">{session.user?.email}</span>
                        <Btn variant="ghost" onClick={() => supabase.auth.signOut()}>Sign out</Btn>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-5xl mx-auto px-6 py-10">
                {activeTab === "classes" && <AddClassSection supabase={supabase} />}
                {activeTab === "faculty" && <FacultyManagementSection supabase={supabase} />}
                {activeTab === "questions" && <QuestionManagementSection supabase={supabase} />}
                {activeTab === "analytics" && <AnalyticsSection supabase={supabase} />}
            </div>
        </div>
    );
}

// ─── Classes ──────────────────────────────────────────────────────────────────

function AddClassSection({ supabase }: { supabase: any }) {
    const [classes, setClasses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState<number | null>(null);
    const [className, setClassName] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const fetch = async () => { setLoading(true); const { data } = await supabase.from("classes").select("*").order("name"); setClasses(data || []); setLoading(false); };
    useEffect(() => { fetch(); }, []);

    const openAdd = () => { setIsEditing(false); setClassName(""); setCurrentId(null); setModalOpen(true); };
    const openEdit = (c: any) => { setIsEditing(true); setClassName(c.name); setCurrentId(c.id); setModalOpen(true); };
    const handleDelete = async (id: number) => { if (!confirm("Delete this class?")) return; await supabase.from("classes").delete().eq("id", id); fetch(); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setSubmitting(true);
        if (isEditing && currentId) await supabase.from("classes").update({ name: className.toUpperCase() }).eq("id", currentId);
        else await supabase.from("classes").insert([{ name: className.toUpperCase() }]);
        setSubmitting(false); setModalOpen(false); fetch();
    };

    return (
        <div>
            <Section title="Classes" description="Manage academic classes available in the system." action={<Btn variant="primary" onClick={openAdd}>+ Add class</Btn>} />
            {loading ? <p className="text-sm text-neutral-400">Loading…</p> : (
                <Table headers={["Class code", "Actions"]} empty={classes.length === 0}>
                    {classes.map(c => (
                        <tr key={c.id} className="hover:bg-neutral-50">
                            <td className="px-4 py-3 font-mono text-sm text-neutral-800">{c.name}</td>
                            <td className="px-4 py-3 text-right flex justify-end gap-2">
                                <Btn variant="ghost" onClick={() => openEdit(c)}>Edit</Btn>
                                <Btn variant="danger" onClick={() => handleDelete(c.id)}>Delete</Btn>
                            </td>
                        </tr>
                    ))}
                </Table>
            )}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={isEditing ? "Edit class" : "Add class"}>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-neutral-600">Class code <span className="text-neutral-400">(e.g. BCA-A-3RD)</span></label>
                        <Input value={className} onChange={setClassName} placeholder="BCA-A-3RD" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Btn onClick={() => setModalOpen(false)}>Cancel</Btn>
                        <Btn type="submit" variant="primary" disabled={submitting}>{submitting ? "Saving…" : "Save"}</Btn>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

// ─── Faculty ──────────────────────────────────────────────────────────────────

function FacultyManagementSection({ supabase }: { supabase: any }) {
    const [faculty, setFaculty] = useState<any[]>([]);
    const [allClasses, setAllClasses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Name modal
    const [modalOpen, setModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState<number | null>(null);
    const [facultyName, setFacultyName] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Class-assignment modal
    const [classModalOpen, setClassModalOpen] = useState(false);
    const [classModalFaculty, setClassModalFaculty] = useState<any | null>(null);
    const [selectedClassIds, setSelectedClassIds] = useState<number[]>([]);
    const [savingClasses, setSavingClasses] = useState(false);
    const [classSearch, setClassSearch] = useState("");

    const [copied, setCopied] = useState(false);

    const fetchFaculty = async () => {
        setLoading(true);
        const { data } = await supabase.from("faculties").select(`*, faculty_classes(class_id, classes(name, id))`).order("name");
        setFaculty(data || []); setLoading(false);
    };
    const fetchClasses = async () => {
        const { data } = await supabase.from("classes").select("*").order("name");
        setAllClasses(data || []);
    };
    useEffect(() => { fetchFaculty(); fetchClasses(); }, []);

    // ── Name modal ────────────────────────────────────────────────────────────
    const openAdd = () => { setIsEditing(false); setFacultyName(""); setCurrentId(null); setModalOpen(true); };
    const openEdit = (f: any) => { setIsEditing(true); setFacultyName(f.name); setCurrentId(f.id); setModalOpen(true); };
    const handleDelete = async (id: number) => {
        if (!confirm("Delete this faculty member and all their class mappings?")) return;
        await supabase.from("faculties").delete().eq("id", id);
        fetchFaculty();
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setSubmitting(true);
        if (isEditing && currentId) await supabase.from("faculties").update({ name: facultyName }).eq("id", currentId);
        else await supabase.from("faculties").insert([{ name: facultyName }]);
        setSubmitting(false); setModalOpen(false); fetchFaculty();
    };

    // ── Class assignment modal ────────────────────────────────────────────────
    const openClassModal = (f: any) => {
        setClassModalFaculty(f);
        setSelectedClassIds(f.faculty_classes?.map((m: any) => m.class_id) || []);
        setClassSearch("");
        setClassModalOpen(true);
    };
    const toggleClass = (id: number) =>
        setSelectedClassIds(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);

    const saveClasses = async () => {
        if (!classModalFaculty) return;
        setSavingClasses(true);
        const facultyId = classModalFaculty.id;
        const currentIds: number[] = classModalFaculty.faculty_classes?.map((m: any) => m.class_id) || [];
        const toAdd = selectedClassIds.filter(id => !currentIds.includes(id));
        const toRemove = currentIds.filter(id => !selectedClassIds.includes(id));
        const ops: Promise<any>[] = [];
        toRemove.forEach(classId =>
            ops.push(supabase.from("faculty_classes").delete().eq("faculty_id", facultyId).eq("class_id", classId))
        );
        if (toAdd.length > 0)
            ops.push(supabase.from("faculty_classes").insert(toAdd.map(classId => ({ faculty_id: facultyId, class_id: classId }))));
        await Promise.all(ops);
        setSavingClasses(false); setClassModalOpen(false); fetchFaculty();
    };

    const filteredAllClasses = allClasses.filter(c =>
        c.name.toLowerCase().includes(classSearch.toLowerCase())
    );

    const copyLink = () => {
        navigator.clipboard.writeText(window.location.origin + "/faculty-form");
        setCopied(true); setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div>
            <Section
                title="Faculty"
                description="Faculty registered in the system."
                action={
                    <div className="flex items-center gap-2">
                        <Btn onClick={copyLink} variant="ghost">{copied ? "✓ Copied" : "Copy form link"}</Btn>
                        <Btn variant="primary" onClick={openAdd}>+ Add faculty</Btn>
                    </div>
                }
            />
            {loading ? <p className="text-sm text-neutral-400">Loading…</p> : (
                <Table headers={["Name", "Classes", "Actions"]} empty={faculty.length === 0}>
                    {faculty.map(f => (
                        <tr key={f.id} className="hover:bg-neutral-50">
                            <td className="px-4 py-3 text-sm text-neutral-800 font-medium">{f.name}</td>
                            <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1">
                                    {f.faculty_classes?.length > 0
                                        ? f.faculty_classes.map((m: any, i: number) => (
                                            <span key={i} className="px-2 py-0.5 text-xs bg-neutral-100 text-neutral-600 rounded border border-neutral-200 font-mono">{m.classes?.name}</span>
                                        ))
                                        : <span className="text-xs text-neutral-400 italic">None mapped</span>}
                                </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                                <div className="flex justify-end gap-2">
                                    <Btn variant="ghost" onClick={() => openClassModal(f)}>Edit classes</Btn>
                                    <Btn variant="ghost" onClick={() => openEdit(f)}>Rename</Btn>
                                    <Btn variant="danger" onClick={() => handleDelete(f.id)}>Delete</Btn>
                                </div>
                            </td>
                        </tr>
                    ))}
                </Table>
            )}

            {/* ── Name modal ── */}
            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={isEditing ? "Rename faculty" : "Add faculty"}>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-neutral-600">Full name</label>
                        <Input value={facultyName} onChange={setFacultyName} placeholder="Dr. Ahmed" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Btn onClick={() => setModalOpen(false)}>Cancel</Btn>
                        <Btn type="submit" variant="primary" disabled={submitting}>{submitting ? "Saving…" : "Save"}</Btn>
                    </div>
                </form>
            </Modal>

            {/* ── Class assignment modal ── */}
            {classModalOpen && classModalFaculty && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-neutral-200 flex flex-col max-h-[85vh]">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 shrink-0">
                            <div>
                                <h2 className="text-sm font-semibold text-neutral-800">Edit classes</h2>
                                <p className="text-xs text-neutral-400 mt-0.5">{classModalFaculty.name}</p>
                            </div>
                            <button onClick={() => setClassModalOpen(false)} className="text-neutral-400 hover:text-neutral-700 text-lg leading-none">✕</button>
                        </div>
                        <div className="px-6 py-3 border-b border-neutral-100 shrink-0">
                            <input
                                type="text"
                                placeholder="Search classes…"
                                value={classSearch}
                                onChange={e => setClassSearch(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                            />
                        </div>
                        <div className="overflow-y-auto flex-1 divide-y divide-neutral-100">
                            {filteredAllClasses.length === 0
                                ? <p className="px-6 py-8 text-sm text-neutral-400 text-center">No classes found.</p>
                                : filteredAllClasses.map(cls => {
                                    const checked = selectedClassIds.includes(cls.id);
                                    return (
                                        <label key={cls.id} className={`flex items-center gap-3 px-6 py-3 cursor-pointer transition-colors select-none ${checked ? "bg-neutral-50" : "hover:bg-neutral-50"}`}>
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
                        <div className="px-6 py-4 border-t border-neutral-100 flex items-center justify-between shrink-0">
                            <span className="text-xs text-neutral-400">{selectedClassIds.length} class{selectedClassIds.length !== 1 ? "es" : ""} selected</span>
                            <div className="flex gap-2">
                                <Btn onClick={() => setClassModalOpen(false)}>Cancel</Btn>
                                <Btn variant="primary" onClick={saveClasses} disabled={savingClasses}>
                                    {savingClasses ? "Saving…" : "Save changes"}
                                </Btn>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}



// ─── Questions ────────────────────────────────────────────────────────────────


function QuestionManagementSection({ supabase }: { supabase: any }) {
    const [questions, setQuestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
    const [questionText, setQuestionText] = useState("");
    const [qType, setQType] = useState<"mcq" | "text">("mcq");
    const [options, setOptions] = useState<string[]>(["Excellent", "Good", "Average", "Poor"]);

    const fetch = async () => { setLoading(true); const { data } = await supabase.from("questions").select(`*, question_options(*)`).order("created_at", { ascending: true }); setQuestions(data || []); setLoading(false); };
    useEffect(() => { fetch(); }, []);

    const openAdd = () => { setIsEditing(false); setQuestionText(""); setQType("mcq"); setOptions(["Excellent", "Good", "Average", "Poor"]); setCurrentId(null); setModalOpen(true); };
    const openEdit = (q: any) => { setIsEditing(true); setQuestionText(q.question_text); setQType(q.type); setOptions(q.type === "mcq" && q.question_options ? q.question_options.map((o: any) => o.option_text) : ["Excellent", "Good", "Average", "Poor"]); setCurrentId(q.id); setModalOpen(true); };
    const handleDelete = async (id: string) => { if (!confirm("Delete this question?")) return; await supabase.from("questions").delete().eq("id", id); fetch(); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setSubmitting(true);
        const validOptions = qType === "mcq" ? options.filter(o => o.trim()) : [];
        if (isEditing && currentId) {
            await supabase.from("questions").update({ question_text: questionText, type: qType }).eq("id", currentId);
            await supabase.from("question_options").delete().eq("question_id", currentId);
            if (qType === "mcq" && validOptions.length > 0) await supabase.from("question_options").insert(validOptions.map(opt => ({ question_id: currentId, option_text: opt })));
        } else {
            const { data: ins } = await supabase.from("questions").insert([{ question_text: questionText, type: qType }]).select().single();
            if (ins && qType === "mcq" && validOptions.length > 0) await supabase.from("question_options").insert(validOptions.map(opt => ({ question_id: ins.id, option_text: opt })));
        }
        setSubmitting(false); setModalOpen(false); fetch();
    };

    const handleDragStart = (e: React.DragEvent, index: number) => { setDraggingIndex(index); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", `${index}`); };
    const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
        e.preventDefault();
        if (draggingIndex === null || draggingIndex === dropIndex) { setDraggingIndex(null); return; }
        const newQ = [...questions]; const [item] = newQ.splice(draggingIndex, 1); newQ.splice(dropIndex, 0, item);
        const orgTs = questions.map(q => q.created_at); const updates: Promise<any>[] = [];
        const final = newQ.map((q, i) => { const ts = orgTs[i]; if (q.created_at !== ts) updates.push(supabase.from("questions").update({ created_at: ts }).eq("id", q.id)); return { ...q, created_at: ts }; });
        setQuestions(final); setDraggingIndex(null);
        if (updates.length > 0) await Promise.all(updates);
    };

    return (
        <div>
            <Section title="Questions" description="Survey questions shown to students. Drag to reorder." action={<Btn variant="primary" onClick={openAdd}>+ Add question</Btn>} />
            {loading ? <p className="text-sm text-neutral-400">Loading…</p> : (
                <div className="border border-neutral-200 rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-neutral-50 border-b border-neutral-200">
                            <tr>
                                {["#", "Question", "Type", "Options", "Actions"].map(h => <th key={h} className="px-4 py-2.5 text-xs font-medium text-neutral-500 uppercase tracking-wide">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 bg-white">
                            {questions.length === 0
                                ? <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-neutral-400">No questions yet.</td></tr>
                                : questions.map((q, index) => (
                                    <tr
                                        key={q.id}
                                        draggable
                                        onDragStart={e => handleDragStart(e, index)}
                                        onDragOver={e => e.preventDefault()}
                                        onDrop={e => handleDrop(e, index)}
                                        className={`transition-colors cursor-grab active:cursor-grabbing ${draggingIndex === index ? "opacity-40 bg-neutral-100" : "hover:bg-neutral-50"}`}
                                    >
                                        <td className="px-4 py-3 text-neutral-400 text-xs font-mono select-none">
                                            <span className="mr-2 text-neutral-300">⠿</span>{index + 1}
                                        </td>
                                        <td className="px-4 py-3 text-neutral-800 max-w-xs truncate">{q.question_text}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${q.type === "mcq" ? "bg-blue-50 text-blue-700" : "bg-neutral-100 text-neutral-600"}`}>{q.type}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {q.type === "mcq"
                                                ? <div className="flex flex-wrap gap-1">{q.question_options?.map((o: any, i: number) => <span key={i} className="px-2 py-0.5 text-xs bg-neutral-100 text-neutral-600 rounded">{o.option_text}</span>)}</div>
                                                : <span className="text-xs text-neutral-400 italic">Free text</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right flex justify-end gap-2">
                                            <Btn variant="ghost" onClick={() => openEdit(q)}>Edit</Btn>
                                            <Btn variant="danger" onClick={() => handleDelete(q.id)}>Delete</Btn>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={isEditing ? "Edit question" : "Add question"}>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-neutral-600">Question text</label>
                        <Input value={questionText} onChange={setQuestionText} placeholder="How would you rate the teaching?" required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-neutral-600">Type</label>
                        <div className="flex gap-3">
                            {(["mcq", "text"] as const).map(t => (
                                <label key={t} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${qType === t ? "border-neutral-900 bg-neutral-50 text-neutral-900 font-medium" : "border-neutral-200 text-neutral-500"}`}>
                                    <input type="radio" className="sr-only" checked={qType === t} onChange={() => setQType(t)} />
                                    {t === "mcq" ? "Multiple choice" : "Text input"}
                                </label>
                            ))}
                        </div>
                    </div>
                    {qType === "mcq" && (
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-medium text-neutral-600">Options</label>
                                <Btn variant="ghost" onClick={() => setOptions([...options, ""])} className="text-xs py-1">+ Add option</Btn>
                            </div>
                            {options.map((opt, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <span className="text-xs text-neutral-400 w-4">{i + 1}.</span>
                                    <Input value={opt} onChange={v => { const n = [...options]; n[i] = v; setOptions(n); }} placeholder={`Option ${i + 1}`} required={i < 2} />
                                    {options.length > 2 && <button type="button" onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-neutral-400 hover:text-red-500 text-sm transition-colors">✕</button>}
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                        <Btn onClick={() => setModalOpen(false)}>Cancel</Btn>
                        <Btn type="submit" variant="primary" disabled={submitting}>{submitting ? "Saving…" : "Save"}</Btn>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

// ─── Analytics ────────────────────────────────────────────────────────────────

function AnalyticsSection({ supabase }: { supabase: any }) {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>({ faculties: [], classes: [], questions: [], options: [], answers: [] });
    const [stats, setStats] = useState({ totalFeedback: 0, activeFaculty: 0, totalClasses: 0 });
    const [selectedClass, setSelectedClass] = useState<string>("all");
    const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(null);
    const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

    useEffect(() => {
        async function load() {
            try {
                const [facRes, classRes, qRes, optRes, ansRes, fbRes] = await Promise.all([
                    supabase.from("faculties").select("*").order("name"),
                    supabase.from("classes").select("*").order("name"),
                    supabase.from("questions").select("*"),
                    supabase.from("question_options").select("*"),
                    supabase.from("answers").select("*, feedback_sessions(class_id, faculty_id)"),
                    supabase.from("feedback_sessions").select("*", { count: "exact", head: true }),
                ]);
                setData({ faculties: facRes.data || [], classes: classRes.data || [], questions: qRes.data || [], options: optRes.data || [], answers: (ansRes.data || []).filter((a: any) => a.feedback_sessions) });
                setStats({ totalFeedback: fbRes.count || 0, activeFaculty: facRes.data?.length || 0, totalClasses: classRes.data?.length || 0 });
            } catch (err) { console.error(err); } finally { setLoading(false); }
        }
        load();
    }, [supabase]);

    const filteredAnswers = selectedClass === "all" ? data.answers : data.answers.filter((a: any) => a.feedback_sessions?.class_id === selectedClass);
    const getOptionText = (id: string) => data.options.find((o: any) => o.id === id)?.option_text || "Unknown";

    if (loading) return <p className="text-sm text-neutral-400">Loading analytics…</p>;

    return (
        <div>
            <Section title="Analytics" description="Feedback results per faculty member." />

            {/* Stat row */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                {[{ label: "Submissions", value: stats.totalFeedback }, { label: "Faculty", value: stats.activeFaculty }, { label: "Classes", value: stats.totalClasses }].map(s => (
                    <div key={s.label} className="bg-white border border-neutral-200 rounded-lg px-4 py-3">
                        <p className="text-xs text-neutral-500 mb-1">{s.label}</p>
                        <p className="text-2xl font-semibold text-neutral-900">{s.value}</p>
                    </div>
                ))}
            </div>

            {!selectedFacultyId ? (
                // Faculty list
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.faculties.map((f: any) => {
                        const count = new Set(data.answers.filter((a: any) => a.feedback_sessions?.faculty_id === f.id).map((a: any) => a.session_id)).size;
                        return (
                            <button key={f.id} onClick={() => setSelectedFacultyId(f.id)}
                                className="text-left bg-white border border-neutral-200 rounded-lg p-5 hover:border-neutral-400 hover:shadow-sm transition-all group">
                                <div className="w-9 h-9 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center text-sm font-bold mb-3">
                                    {f.name.charAt(0).toUpperCase()}
                                </div>
                                <p className="font-medium text-neutral-900 text-sm">{f.name}</p>
                                <p className="text-xs text-neutral-500 mt-1">{count} submission{count !== 1 ? "s" : ""}</p>
                                <p className="text-xs text-neutral-400 mt-3 group-hover:text-neutral-600 transition-colors">View results →</p>
                            </button>
                        );
                    })}
                </div>
            ) : (() => {
                const f = data.faculties.find((fac: any) => fac.id === selectedFacultyId);
                if (!f) return null;
                const facAnswers = filteredAnswers.filter((a: any) => a.feedback_sessions?.faculty_id === f.id);
                const sessions = new Set(facAnswers.map((a: any) => a.session_id)).size;

                return (
                    <div>
                        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                            <div className="flex items-center gap-3">
                                <Btn variant="ghost" onClick={() => setSelectedFacultyId(null)}>← Back</Btn>
                                <div>
                                    <p className="text-xs text-neutral-500">Faculty</p>
                                    <p className="font-semibold text-neutral-900 text-sm">{f.name} · {sessions} submission{sessions !== 1 ? "s" : ""}</p>
                                </div>
                            </div>
                            <select
                                value={selectedClass}
                                onChange={e => setSelectedClass(e.target.value)}
                                className="text-sm border border-neutral-200 rounded-lg px-3 py-2 bg-white text-neutral-700 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                            >
                                <option value="all">All classes</option>
                                {data.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>

                        {facAnswers.length === 0 ? (
                            <p className="text-sm text-neutral-400 py-8 text-center">No responses for this filter.</p>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {data.questions.map((q: any) => {
                                    const qAnswers = facAnswers.filter((a: any) => a.question_id === q.id);
                                    if (qAnswers.length === 0) return null;

                                    if (q.type === "mcq") {
                                        const counts: Record<string, number> = {};
                                        qAnswers.forEach((a: any) => { if (a.option_id) counts[a.option_id] = (counts[a.option_id] || 0) + 1; });
                                        const pieData = Object.keys(counts).map(id => ({ name: getOptionText(id), value: counts[id] }));
                                        return (
                                            <div key={q.id} className="bg-white border border-neutral-200 rounded-lg p-5">
                                                <p className="text-sm font-medium text-neutral-800 mb-1">{q.question_text}</p>
                                                <p className="text-xs text-neutral-400 mb-4">{qAnswers.length} responses</p>
                                                <div className="h-56">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={4} dataKey="value" stroke="none">
                                                                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                            </Pie>
                                                            <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "8px", border: "1px solid #e5e7eb" }} />
                                                            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }} />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div key={q.id} className="bg-white border border-neutral-200 rounded-lg p-5 lg:col-span-2">
                                                <p className="text-sm font-medium text-neutral-800 mb-1">{q.question_text}</p>
                                                <p className="text-xs text-neutral-400 mb-4">{qAnswers.length} responses</p>
                                                <div className="space-y-2 max-h-52 overflow-y-auto">
                                                    {qAnswers.map((a: any, i: number) => (
                                                        <div key={i} className="px-3 py-2 bg-neutral-50 border border-neutral-100 rounded text-sm text-neutral-700">
                                                            {a.text_answer || <span className="italic text-neutral-400">No response</span>}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    }
                                })}
                            </div>
                        )}
                    </div>
                );
            })()}
        </div>
    );
}