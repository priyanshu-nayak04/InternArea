import React, { useState } from "react";
import axios from "axios";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import { User, Lock, Mail, Phone, Building, ShieldCheck } from "lucide-react";
import { API_BASE_URL } from "@/utils/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [reg, setReg] = useState({
    name: "",
    email: "",
    username: "",
    phone: "",
    department: "Operations",
    password: "",
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/admin/adminlogin`, { username, password });
      if (res.data?.token) {
        localStorage.setItem("adminToken", res.data.token);
      }
      toast.success("Admin login successful!");
      router.push("/adminpanel");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/admin/register`, reg);
      if (res.data?.token) {
        localStorage.setItem("adminToken", res.data.token);
      }
      toast.success("Admin registered & logged in!");
      router.push("/adminpanel");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-gray-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-blue-600" />
        <h2 className="mt-2 text-2xl font-extrabold">
          {mode === "login" ? "Admin Login" : "Register Admin Account"}
        </h2>
        <div className="mt-4 inline-flex rounded-lg bg-gray-200 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${mode === "login" ? "bg-white shadow text-blue-600" : "text-gray-700"}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${mode === "register" ? "bg-white shadow text-blue-600" : "text-gray-700"}`}
          >
            Register
          </button>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow rounded-xl border border-gray-200">
          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Username or Email</label>
                <div className="mt-1 relative">
                  <User className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Admin username or email"
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <div className="mt-1 relative">
                  <Lock className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign in to Admin Panel"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="relative">
                <User className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={reg.name}
                  onChange={(e) => setReg({ ...reg, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={reg.email}
                  onChange={(e) => setReg({ ...reg, email: e.target.value })}
                  placeholder="Official Email"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="relative">
                <User className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={reg.username}
                  onChange={(e) => setReg({ ...reg, username: e.target.value })}
                  placeholder="Admin Username"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="relative">
                <Phone className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={reg.phone}
                  onChange={(e) => setReg({ ...reg, phone: e.target.value })}
                  placeholder="Phone Number"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="relative">
                <Building className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={reg.department}
                  onChange={(e) => setReg({ ...reg, department: e.target.value })}
                  placeholder="Department (e.g. Operations)"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={reg.password}
                  onChange={(e) => setReg({ ...reg, password: e.target.value })}
                  placeholder="Password (min 6 chars)"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? "Registering..." : "Register & Open Admin Panel"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
