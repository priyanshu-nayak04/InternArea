import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { Mic, Sparkles, CheckCircle } from "lucide-react";

export default function MockInterviewPage() {
  const user = useSelector(selectuser);
  const [category, setCategory] = useState("technical");
  const [topic, setTopic] = useState("Data Structures and Algorithms");
  const [targetRole, setTargetRole] = useState("Software Developer");
  const [mode, setMode] = useState("text");
  const [active, setActive] = useState<any>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    if (!user?.uid) return;
    const res = await axios.get(`${API_BASE_URL}/mock-interviews/history/${user.uid}`);
    setHistory(res.data || []);
  };

  useEffect(() => {
    loadHistory();
  }, [user?.uid]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return toast.error("Please log in to start a mock interview");
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/mock-interviews/start`, {
        uid: user.uid,
        category,
        topic,
        targetRole,
        mode,
      });
      setActive(res.data);
      setAnswers(res.data.questions.map(() => ""));
      toast.success("Interview started!");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to start interview");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!active) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/mock-interviews/${active._id}/submit`, {
        answers: answers.map((a) => ({ answer: a })),
      });
      setActive(res.data);
      toast.success("Evaluation ready!");
      loadHistory();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Evaluation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-gray-900 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Mic className="h-6 w-6 text-blue-600" /> AI Mock Interview Platform
      </h1>

      {!active && (
        <form onSubmit={handleStart} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
                <option value="technical">Technical</option>
                <option value="hr">HR / Behavioral</option>
                <option value="company">Company-Specific</option>
                <option value="resume">Resume-Based</option>
                <option value="job_description">Job Description-Based</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
                <option value="text">Text Interview</option>
                <option value="voice">Voice Interview</option>
                <option value="video">Video Interview</option>
                <option value="coding">Coding Interview</option>
              </select>
            </div>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (e.g. DSA, React, DBMS)" className="rounded-lg border px-3 py-2 text-sm" required />
            <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Target Role" className="rounded-lg border px-3 py-2 text-sm" required />
          </div>
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            <Sparkles className="h-4 w-4" /> {loading ? "Generating Questions..." : "Start AI Interview"}
          </button>
        </form>
      )}

      {active && active.status === "in_progress" && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-lg">{active.topic} ({active.category})</h2>
          {active.questions.map((q: any, idx: number) => (
            <div key={idx} className="space-y-2">
              <div className="text-sm font-medium">Q{idx + 1}: {q.question}</div>
              <textarea
                value={answers[idx] || ""}
                onChange={(e) => {
                  const next = [...answers];
                  next[idx] = e.target.value;
                  setAnswers(next);
                }}
                rows={mode === "coding" ? 5 : 3}
                placeholder={mode === "coding" ? "Write your code or explanation..." : "Type your answer..."}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm font-mono"
              />
            </div>
          ))}
          <div className="flex gap-3">
            <button onClick={handleSubmit} disabled={loading} className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">
              {loading ? "Evaluating..." : "Submit & Get AI Evaluation"}
            </button>
            <button onClick={() => setActive(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
          </div>
        </div>
      )}

      {active && active.status === "completed" && active.evaluation && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-6 space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-green-800">
            <CheckCircle className="h-5 w-5" /> Evaluation Report (Provider: {active.evaluation.aiProvider})
          </h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-lg bg-white p-3"><div className="text-2xl font-bold text-blue-600">{active.evaluation.overallScore}</div><div className="text-xs text-gray-500">Overall</div></div>
            <div className="rounded-lg bg-white p-3"><div className="text-2xl font-bold text-blue-600">{active.evaluation.technicalScore}</div><div className="text-xs text-gray-500">Technical</div></div>
            <div className="rounded-lg bg-white p-3"><div className="text-2xl font-bold text-blue-600">{active.evaluation.communicationScore}</div><div className="text-xs text-gray-500">Communication</div></div>
          </div>
          {active.evaluation.improvements?.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase text-gray-700">Areas of Improvement</div>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {active.evaluation.improvements.map((item: string, i: number) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          )}
          <button onClick={() => setActive(null)} className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white">Start Another Interview</button>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-bold">Interview History</h3>
          <div className="space-y-2 text-sm">
            {history.map((h) => (
              <div key={h._id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                <div>
                  <div className="font-medium">{h.topic} — {h.targetRole}</div>
                  <div className="text-xs text-gray-500">{new Date(h.createdAt).toLocaleString()} · {h.mode}</div>
                </div>
                <span className="font-bold text-blue-600">
                  {h.evaluation?.overallScore != null ? `${h.evaluation.overallScore}/100` : h.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
