import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { Compass, Bot, Sparkles } from "lucide-react";

export default function CareerHubPage() {
  const user = useSelector(selectuser);
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [recs, setRecs] = useState<any>(null);
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    axios.get(`${API_BASE_URL}/career/roadmaps`).then((r) => setRoadmaps(r.data || []));
    if (user?.uid) {
      axios.get(`${API_BASE_URL}/recommendations/${user.uid}`).then((r) => setRecs(r.data)).catch(() => {});
    }
  }, [user?.uid]);

  const askAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoadingAi(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/career/assistant`, {
        uid: user?.uid,
        question,
        includeProfile: true,
      });
      setReply(res.data.reply);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "AI Assistant unavailable");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-gray-900 space-y-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Compass className="h-6 w-6 text-blue-600" /> Career Development Hub
      </h1>

      {/* AI Career Assistant */}
      <form onSubmit={askAssistant} className="rounded-xl border border-blue-200 bg-blue-50 p-6 space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-blue-900">
          <Bot className="h-5 w-5" /> AI Career Assistant
        </h2>
        <div className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about resumes, career paths, skills, or interview prep..."
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <button type="submit" disabled={loadingAi} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            {loadingAi ? "Thinking..." : "Ask"}
          </button>
        </div>
        {reply && <div className="rounded-lg bg-white p-4 text-sm whitespace-pre-wrap text-gray-800">{reply}</div>}
      </form>

      {/* Recommendations */}
      {recs && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="h-5 w-5 text-amber-500" /> Personalized Recommendations
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-sm">
            <div>
              <h3 className="mb-2 font-semibold text-gray-700">Internships</h3>
              {recs.recommendedInternships?.slice(0, 3).map((r: any, i: number) => (
                <div key={i} className="mb-2 rounded-lg bg-gray-50 p-3">
                  <div className="font-medium">{r.item?.title}</div>
                  <div className="text-xs font-bold text-green-600">{r.matchPercentage}% match</div>
                  <div className="text-xs text-gray-500">{r.reasons?.join(" · ")}</div>
                </div>
              ))}
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-gray-700">Jobs</h3>
              {recs.recommendedJobs?.slice(0, 3).map((r: any, i: number) => (
                <div key={i} className="mb-2 rounded-lg bg-gray-50 p-3">
                  <div className="font-medium">{r.item?.title}</div>
                  <div className="text-xs font-bold text-green-600">{r.matchPercentage}% match</div>
                  <div className="text-xs text-gray-500">{r.reasons?.join(" · ")}</div>
                </div>
              ))}
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-gray-700">Courses</h3>
              {recs.recommendedCourses?.slice(0, 3).map((r: any, i: number) => (
                <div key={i} className="mb-2 rounded-lg bg-gray-50 p-3">
                  <div className="font-medium">{r.item?.title}</div>
                  <div className="text-xs font-bold text-green-600">{r.matchPercentage}% match</div>
                  <div className="text-xs text-gray-500">{r.reasons?.join(" · ")}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Roadmaps */}
      <div>
        <h2 className="mb-4 text-lg font-bold">Career Roadmaps</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roadmaps.map((rm) => (
            <div key={rm.domain} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="font-bold text-blue-700">{rm.domain}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {rm.skills.map((s: string) => (
                  <span key={s} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-700">{s}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
