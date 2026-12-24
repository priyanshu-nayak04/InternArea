import React, { useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [method, setMethod] = useState<"email" | "mobile">("email");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "verify" | "reset" | "done">("request");
  const [tempPasswordResult, setTempPasswordResult] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/forgot-password/request-otp`, {
        identifier,
        method,
      });
      toast.success(
        `OTP sent!${res.data.devOtp ? ` (Dev OTP: ${res.data.devOtp})` : ""}`
      );
      setStep("verify");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/forgot-password/verify-otp`, {
        identifier,
        otp,
      });
      toast.success("OTP verified!");
      setStep("reset");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (useTempPassword: boolean) => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/forgot-password/reset`, {
        identifier,
        method,
        newPassword: useTempPassword ? undefined : newPassword,
        useTempPassword,
      });
      toast.success(res.data.message);
      if (res.data.tempPassword) setTempPasswordResult(res.data.tempPassword);
      setStep("done");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Password reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-gray-900">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-bold">{t("forgotPassword")}</h1>
        </div>
        <p className="mb-6 text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg">
          Note: You can use this option only once per day.
        </p>

        {step === "request" && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMethod("email")}
                className={`flex-1 rounded-lg py-2 text-sm font-medium ${
                  method === "email" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                Email
              </button>
              <button
                type="button"
                onClick={() => setMethod("mobile")}
                className={`flex-1 rounded-lg py-2 text-sm font-medium ${
                  method === "mobile" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                Mobile
              </button>
            </div>
            <input
              type={method === "email" ? "email" : "tel"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={method === "email" ? "Registered email address" : "Registered mobile number"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {loading ? "Sending..." : t("sendOtp")}
            </button>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {loading ? "Verifying..." : t("verifyOtp")}
            </button>
          </form>
        )}

        {step === "reset" && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Set New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <button
                onClick={() => handleReset(false)}
                disabled={loading || newPassword.length < 6}
                className="mt-2 w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Save New Password
              </button>
            </div>
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-gray-200" />
              <span className="mx-3 text-xs text-gray-400">OR</span>
              <div className="flex-grow border-t border-gray-200" />
            </div>
            <button
              onClick={() => handleReset(true)}
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 text-sm font-medium text-gray-800 hover:bg-gray-100"
            >
              Generate Random Temporary Password
            </button>
          </div>
        )}

        {step === "done" && (
          <div className="space-y-3 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-green-600" />
            <p className="text-sm font-medium text-gray-800">Password reset complete!</p>
            {tempPasswordResult && (
              <div className="rounded-lg bg-gray-100 p-3 text-sm">
                <div className="text-xs text-gray-500">Your Temporary Password (A-Z / a-z):</div>
                <div className="mt-1 font-mono text-base font-bold text-blue-700">
                  {tempPasswordResult}
                </div>
                <div className="mt-1 text-xs text-amber-700">
                  You will be required to change this after your next login.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
