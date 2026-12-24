import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { BookOpen, Award, Search } from "lucide-react";

export default function CoursesPage() {
  const user = useSelector(selectuser);
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"browse" | "learning">("browse");

  const loadData = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/courses`, {
        params: { search: search || undefined },
      });
      setCourses(res.data || []);
      if (user?.uid) {
        const dash = await axios.get(`${API_BASE_URL}/courses/student/${user.uid}/dashboard`);
        setEnrollments(dash.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.uid, search]);

  const handleEnroll = async (courseId: string) => {
    if (!user?.uid) return toast.error("Please log in to enroll");
    try {
      await axios.post(`${API_BASE_URL}/courses/${courseId}/enroll`, { uid: user.uid });
      toast.success("Enrolled successfully!");
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Enrollment failed");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-gray-900">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BookOpen className="h-6 w-6 text-blue-600" /> Courses & Learning
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setTab("browse")}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${tab === "browse" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
          >
            Browse Courses
          </button>
          <button
            onClick={() => setTab("learning")}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${tab === "learning" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
          >
            My Learning ({enrollments.length})
          </button>
        </div>
      </div>

      {tab === "browse" ? (
        <>
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 max-w-md">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses or skills..."
              className="w-full text-sm focus:outline-none"
            />
          </div>

          {courses.length === 0 ? (
            <p className="text-sm text-gray-500">No courses published yet. Verified companies can publish courses from the Company Dashboard.</p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <div key={c._id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-medium text-blue-600">{c.category} · {c.difficulty}</div>
                  <h3 className="mt-1 text-lg font-bold">{c.title}</h3>
                  <p className="mt-1 text-xs text-gray-500">by {c.companyName} · {c.duration}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-gray-700 flex-1">{c.description}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-bold text-gray-900">{c.isPaid ? `₹${c.price}` : "Free"}</span>
                    <button
                      onClick={() => handleEnroll(c._id)}
                      className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      Enroll
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          {enrollments.length === 0 ? (
            <p className="text-sm text-gray-500">You have not enrolled in any courses yet.</p>
          ) : (
            enrollments.map((e) => (
              <div key={e._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">{e.courseId?.title || "Course"}</h3>
                    <p className="text-xs text-gray-500">Progress: {e.progressPercent}%</p>
                  </div>
                  {e.certificateId && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      <Award className="h-4 w-4" /> {e.certificateId}
                    </span>
                  )}
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-gray-100">
                  <div
                    className="h-2 rounded-full bg-blue-600"
                    style={{ width: `${e.progressPercent}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
