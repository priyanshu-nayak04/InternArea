import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { jsPDF } from "jspdf";
import { FileText, Lock, Download, CheckCircle } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import Link from "next/link";

export default function ResumeBuilderPage() {
  const user = useSelector(selectuser);
  const { t } = useLanguage();
  const [isPremium, setIsPremium] = useState(false);
  const [resumes, setResumes] = useState<any[]>([]);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const [form, setForm] = useState({
    title: "Software Engineer Resume",
    template: "modern",
    primaryColor: "#2563eb",
    fontFamily: "helvetica",
    fullName: user?.name || "",
    email: user?.email || "",
    phone: "",
    location: "",
    photo: "",
    careerObjective: "",
    skills: "",
    education: "",
    experience: "",
    projects: "",
    certifications: "",
    achievements: "",
    languages: "English",
    linkedin: "",
    github: "",
    references: "",
  });

  const loadResumes = async () => {
    if (!user?.uid) return;
    try {
      const res = await axios.get(`${API_BASE_URL}/resume/${user.uid}`);
      setIsPremium(res.data.isPremium);
      setResumes(res.data.resumes || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadResumes();
  }, [user?.uid]);

  const handleSendOtp = async () => {
    try {
      const res = await axios.post(`${API_BASE_URL}/resume/send-otp`, { uid: user?.uid });
      setOtpSent(true);
      toast.info(`OTP sent!${res.data.devOtp ? ` (Dev OTP: ${res.data.devOtp})` : ""}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to send OTP");
    }
  };

  const handleVerifyOtp = async () => {
    try {
      await axios.post(`${API_BASE_URL}/resume/verify-otp`, { uid: user?.uid, otp });
      setOtpVerified(true);
      toast.success("OTP verified! You can now pay ₹50 and generate your PDF.");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Invalid OTP");
    }
  };

  const downloadPdf = (data: typeof form) => {
    const doc = new jsPDF();
    if (data.photo && data.photo.startsWith("data:image/")) {
      try {
        doc.addImage(data.photo, "JPEG", 160, 12, 30, 30);
      } catch (e) {
        // Ignore unsupported image formats
      }
    }
    doc.setFont(data.fontFamily || "helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(data.primaryColor || "#2563eb");
    doc.text(data.fullName || "Your Name", 20, 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor("#374151");
    doc.text(`${data.email} | ${data.phone} | ${data.location}`, 20, 30);

    let y = 42;
    const addSection = (heading: string, body: string) => {
      if (!body?.trim()) return;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(data.primaryColor || "#2563eb");
      doc.text(heading, 20, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor("#111827");
      const lines = doc.splitTextToSize(body, 170);
      doc.text(lines, 20, y);
      y += lines.length * 5 + 6;
    };

    addSection("Career Objective", data.careerObjective);
    addSection("Skills", data.skills);
    addSection("Experience & Internships", data.experience);
    addSection("Education", data.education);
    addSection("Projects", data.projects);
    addSection("Certifications", data.certifications);
    addSection("Achievements", data.achievements);
    addSection("Languages", data.languages);
    addSection("Links", `${data.linkedin} ${data.github}`.trim());
    addSection("References", data.references);

    doc.save(`${(data.fullName || "resume").replace(/\s+/g, "_")}.pdf`);
  };

  const handlePayAndGenerate = async () => {
    if (!otpVerified) return toast.error("Please verify OTP first.");
    try {
      const orderRes = await axios.post(`${API_BASE_URL}/resume/create-order`, { uid: user?.uid });
      await axios.post(`${API_BASE_URL}/resume/generate`, {
        uid: user?.uid,
        razorpayOrderId: orderRes.data.orderId,
        resumeData: {
          title: form.title,
          template: form.template,
          theme: { primaryColor: form.primaryColor, fontFamily: form.fontFamily },
          personalInfo: {
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            location: form.location,
          },
          careerObjective: form.careerObjective,
          skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
          languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
          socialLinks: { linkedin: form.linkedin, github: form.github },
        },
      });
      downloadPdf(form);
      toast.success("Resume generated, saved, and set as default!");
      loadResumes();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to generate resume");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-gray-800">
        Please log in to access the Premium Resume Builder.
      </div>
    );
  }

  if (!isPremium) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-gray-900">
        <Lock className="mx-auto h-12 w-12 text-amber-500" />
        <h1 className="mt-4 text-2xl font-bold">Premium Feature</h1>
        <p className="mt-2 text-sm text-gray-600">
          The ATS-friendly Resume Builder is exclusively available to Silver and Gold subscribers.
        </p>
        <Link
          href="/subscription"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Upgrade Plan
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-gray-900">
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-bold">
        <FileText className="h-6 w-6 text-blue-600" /> {t("resumeBuilder")}
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Form */}
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Full Name"
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone"
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Location"
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Profile Photograph (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setForm({ ...form, photo: String(reader.result || "") });
                reader.readAsDataURL(file);
              }}
              className="text-xs text-gray-600"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <select
              value={form.template}
              onChange={(e) => setForm({ ...form, template: e.target.value })}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="modern">Modern ATS</option>
              <option value="classic">Classic ATS</option>
              <option value="minimal">Minimal</option>
              <option value="executive">Executive</option>
            </select>
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
              className="h-10 w-full rounded-lg border p-1"
            />
            <select
              value={form.fontFamily}
              onChange={(e) => setForm({ ...form, fontFamily: e.target.value })}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="helvetica">Helvetica</option>
              <option value="times">Times</option>
              <option value="courier">Courier</option>
            </select>
          </div>

          <textarea
            value={form.careerObjective}
            onChange={(e) => setForm({ ...form, careerObjective: e.target.value })}
            placeholder="Career Objective"
            rows={2}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <input
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            placeholder="Skills (comma separated)"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <textarea
            value={form.experience}
            onChange={(e) => setForm({ ...form, experience: e.target.value })}
            placeholder="Work Experience & Internships"
            rows={2}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <textarea
            value={form.education}
            onChange={(e) => setForm({ ...form, education: e.target.value })}
            placeholder="Education"
            rows={2}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <textarea
            value={form.projects}
            onChange={(e) => setForm({ ...form, projects: e.target.value })}
            placeholder="Projects"
            rows={2}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />

          {/* OTP & Payment */}
          <div className="rounded-lg bg-gray-50 p-4 space-y-3">
            {!otpSent ? (
              <button
                onClick={handleSendOtp}
                className="w-full rounded-lg bg-gray-900 py-2 text-sm font-medium text-white"
              >
                1. {t("sendOtp")} to Verify
              </button>
            ) : !otpVerified ? (
              <div className="flex gap-2">
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter OTP"
                  className="flex-1 rounded-lg border px-3 py-2 text-sm"
                />
                <button
                  onClick={handleVerifyOtp}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                >
                  {t("verifyOtp")}
                </button>
              </div>
            ) : (
              <button
                onClick={handlePayAndGenerate}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 py-2.5 text-sm font-medium text-white hover:bg-green-700"
              >
                <Download className="h-4 w-4" /> {t("generateResume")}
              </button>
            )}
          </div>
        </div>

        {/* Live Preview & Saved Versions */}
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">
              Live Preview ({form.template})
            </h2>
            <div className="rounded-lg border p-5" style={{ borderTop: `4px solid ${form.primaryColor}` }}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold" style={{ color: form.primaryColor }}>
                    {form.fullName || "Your Name"}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {form.email} · {form.phone} · {form.location}
                  </p>
                </div>
                {form.photo && (
                  <img src={form.photo} alt="Profile" className="h-14 w-14 rounded-lg object-cover border" />
                )}
              </div>
              {form.careerObjective && (
                <div className="mt-4">
                  <div className="text-xs font-bold uppercase" style={{ color: form.primaryColor }}>
                    Objective
                  </div>
                  <p className="text-xs text-gray-700 mt-1">{form.careerObjective}</p>
                </div>
              )}
              {form.skills && (
                <div className="mt-3">
                  <div className="text-xs font-bold uppercase" style={{ color: form.primaryColor }}>
                    Skills
                  </div>
                  <p className="text-xs text-gray-700 mt-1">{form.skills}</p>
                </div>
              )}
            </div>
          </div>

          {resumes.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-semibold">Saved Resume Versions</h3>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div key={r._id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm">
                    <div>
                      <div className="font-medium">{r.title}</div>
                      <div className="text-xs text-gray-500">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    {r.isDefault ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                        <CheckCircle className="h-4 w-4" /> Default
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          await axios.post(`${API_BASE_URL}/resume/set-default`, {
                            uid: user.uid,
                            resumeId: r._id,
                          });
                          toast.success("Default resume updated!");
                          loadResumes();
                        }}
                        className="rounded-lg border border-blue-600 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
