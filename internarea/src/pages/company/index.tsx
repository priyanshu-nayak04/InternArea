import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { Building2, PlusCircle, CheckCircle2 } from "lucide-react";

export default function CompanyDashboardPage() {
  const user = useSelector(selectuser);
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [analytics, setAnalytics] = useState<any>(null);

  const [regForm, setRegForm] = useState({
    name: "",
    officialEmail: "",
    website: "",
    location: "",
    industry: "",
    description: "",
  });

  const [listingType, setListingType] = useState<"course" | "internship" | "job">("internship");
  const [listingTitle, setListingTitle] = useState("");
  const [listingCategory, setListingCategory] = useState("");
  const [listingDesc, setListingDesc] = useState("");
  const [listingLocation, setListingLocation] = useState("Remote");
  const [listingPriceOrPay, setListingPriceOrPay] = useState("");

  const loadCompanies = async () => {
    if (!user?.uid) return;
    const res = await axios.get(`${API_BASE_URL}/companies/mine/${user.uid}`);
    setCompanies(res.data || []);
    if (res.data?.length && !selectedId) setSelectedId(res.data[0]._id);
  };

  useEffect(() => {
    loadCompanies();
  }, [user?.uid]);

  useEffect(() => {
    if (selectedId) {
      axios.get(`${API_BASE_URL}/companies/${selectedId}/analytics`).then((r) => setAnalytics(r.data)).catch(() => {});
    }
  }, [selectedId]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return toast.error("Please log in first");
    try {
      await axios.post(`${API_BASE_URL}/companies/register`, {
        ownerUid: user.uid,
        ...regForm,
      });
      toast.success("Company registered! Awaiting admin verification.");
      setRegForm({ name: "", officialEmail: "", website: "", location: "", industry: "", description: "" });
      loadCompanies();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Registration failed");
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    try {
      const payload =
        listingType === "course"
          ? { title: listingTitle, category: listingCategory || "General", description: listingDesc, isPaid: Number(listingPriceOrPay) > 0, price: Number(listingPriceOrPay) || 0 }
          : listingType === "internship"
          ? { title: listingTitle, category: listingCategory || "Engineering", aboutInternship: listingDesc, location: listingLocation, stipend: listingPriceOrPay || "Unpaid" }
          : { title: listingTitle, category: listingCategory || "Engineering", aboutJob: listingDesc, location: listingLocation, CTC: listingPriceOrPay || "Competitive" };

      await axios.post(`${API_BASE_URL}/companies/${selectedId}/listings`, {
        listingType,
        data: payload,
      });
      toast.success(`Published ${listingType} successfully!`);
      setListingTitle("");
      setListingDesc("");
      setListingPriceOrPay("");
      const r = await axios.get(`${API_BASE_URL}/companies/${selectedId}/analytics`);
      setAnalytics(r.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to publish listing");
    }
  };

  if (!user) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-center">Please log in to access the Company Dashboard.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-gray-900 space-y-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Building2 className="h-6 w-6 text-blue-600" /> Company Marketplace Dashboard
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Register Company */}
        <form onSubmit={handleRegister} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="font-bold text-lg">Register a Company</h2>
          <input value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} placeholder="Company Name" className="w-full rounded-lg border px-3 py-2 text-sm" required />
          <input value={regForm.officialEmail} onChange={(e) => setRegForm({ ...regForm, officialEmail: e.target.value })} placeholder="Official Email" type="email" className="w-full rounded-lg border px-3 py-2 text-sm" required />
          <div className="grid grid-cols-2 gap-3">
            <input value={regForm.location} onChange={(e) => setRegForm({ ...regForm, location: e.target.value })} placeholder="Location" className="rounded-lg border px-3 py-2 text-sm" />
            <input value={regForm.industry} onChange={(e) => setRegForm({ ...regForm, industry: e.target.value })} placeholder="Industry" className="rounded-lg border px-3 py-2 text-sm" />
          </div>
          <input value={regForm.website} onChange={(e) => setRegForm({ ...regForm, website: e.target.value })} placeholder="Website URL" className="w-full rounded-lg border px-3 py-2 text-sm" />
          <textarea value={regForm.description} onChange={(e) => setRegForm({ ...regForm, description: e.target.value })} placeholder="Company Description" rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" required />
          <button type="submit" className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700">
            Submit for Verification
          </button>
        </form>

        {/* Publish Listing */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="flex items-center gap-2 font-bold text-lg">
            <PlusCircle className="h-5 w-5 text-blue-600" /> Publish Listing
          </h2>
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
            <option value="">Select Company</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.verificationStatus})
              </option>
            ))}
          </select>

          <form onSubmit={handlePublish} className="space-y-3">
            <select value={listingType} onChange={(e) => setListingType(e.target.value as any)} className="w-full rounded-lg border px-3 py-2 text-sm">
              <option value="course">Course</option>
              <option value="internship">Internship</option>
              <option value="job">Job</option>
            </select>
            <input value={listingTitle} onChange={(e) => setListingTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border px-3 py-2 text-sm" required />
            <div className="grid grid-cols-2 gap-3">
              <input value={listingCategory} onChange={(e) => setListingCategory(e.target.value)} placeholder="Category" className="rounded-lg border px-3 py-2 text-sm" />
              <input value={listingPriceOrPay} onChange={(e) => setListingPriceOrPay(e.target.value)} placeholder={listingType === "course" ? "Price (INR)" : listingType === "internship" ? "Stipend" : "CTC / Salary"} className="rounded-lg border px-3 py-2 text-sm" />
            </div>
            {listingType !== "course" && (
              <input value={listingLocation} onChange={(e) => setListingLocation(e.target.value)} placeholder="Location / Remote" className="w-full rounded-lg border px-3 py-2 text-sm" />
            )}
            <textarea value={listingDesc} onChange={(e) => setListingDesc(e.target.value)} placeholder="Description" rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" required />
            <button type="submit" disabled={!selectedId} className="w-full rounded-lg bg-green-600 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:bg-gray-300">
              Publish {listingType}
            </button>
          </form>
        </div>
      </div>

      {analytics && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5 text-green-600" /> {analytics.companyName} Analytics ({analytics.verificationStatus})
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 text-center">
            <div className="rounded-lg bg-gray-50 p-3"><div className="text-xl font-bold">{analytics.counts.courses}</div><div className="text-xs text-gray-500">Courses</div></div>
            <div className="rounded-lg bg-gray-50 p-3"><div className="text-xl font-bold">{analytics.counts.internships}</div><div className="text-xs text-gray-500">Internships</div></div>
            <div className="rounded-lg bg-gray-50 p-3"><div className="text-xl font-bold">{analytics.counts.jobs}</div><div className="text-xs text-gray-500">Jobs</div></div>
            <div className="rounded-lg bg-gray-50 p-3"><div className="text-xl font-bold">{analytics.counts.applications}</div><div className="text-xs text-gray-500">Applications</div></div>
            <div className="rounded-lg bg-gray-50 p-3"><div className="text-xl font-bold">{analytics.counts.totalEnrollments}</div><div className="text-xs text-gray-500">Enrollments</div></div>
          </div>
        </div>
      )}
    </div>
  );
}
