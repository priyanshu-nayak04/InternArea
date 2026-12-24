import React, { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import Link from "next/link";
import { Shield, CreditCard, LogOut } from "lucide-react";

export default function ProfileSecurityAndBilling({ uid }: { uid: string }) {
  const [sub, setSub] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const load = async () => {
    try {
      const [subRes, histRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/subscription/status/${uid}`),
        axios.get(`${API_BASE_URL}/auth/login-history/${uid}`),
      ]);
      setSub(subRes.data.subscription);
      setHistory(histRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (uid) load();
  }, [uid]);

  const revokeSession = async (sessionId: string) => {
    await axios.post(`${API_BASE_URL}/auth/revoke-session`, { uid, sessionId });
    toast.success("Session signed out remotely");
    load();
  };

  return (
    <div className="mt-8 space-y-6 text-gray-900">
      {/* Subscription Management */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <CreditCard className="h-5 w-5 text-blue-600" /> Subscription Management
          </h3>
          <Link href="/subscription" className="text-sm font-medium text-blue-600 hover:underline">
            Manage Plans →
          </Link>
        </div>
        {sub ? (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-500">Current Plan</div>
              <div className="font-bold capitalize">{sub.plan} ({sub.status})</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-500">Application Quota</div>
              <div className="font-bold">
                {sub.isUnlimited ? "Unlimited" : `${sub.usedQuota} / ${sub.monthlyQuota} used`}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-500">Renewal Date</div>
              <div className="font-bold">{new Date(sub.renewalDate).toLocaleDateString()}</div>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-gray-500">Loading subscription...</p>
        )}
      </div>

      {/* Login History & Active Sessions */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
          <Shield className="h-5 w-5 text-blue-600" /> Login History & Active Sessions
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="py-2">Browser / OS</th>
                <th className="py-2">Device</th>
                <th className="py-2">IP / Location</th>
                <th className="py-2">Status / OTP</th>
                <th className="py-2">Date</th>
                <th className="py-2">Session</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h._id} className="border-b last:border-0">
                  <td className="py-2">{h.browser} {h.browserVersion} · {h.os}</td>
                  <td className="py-2 capitalize">{h.deviceType} ({h.deviceModel})</td>
                  <td className="py-2">{h.ipAddress} ({h.location})</td>
                  <td className="py-2">
                    <span className="font-medium">{h.status}</span> · OTP: {h.otpVerified ? "Yes" : "No"}
                  </td>
                  <td className="py-2">{new Date(h.createdAt).toLocaleString()}</td>
                  <td className="py-2">
                    {h.isActiveSession && h.sessionId ? (
                      <button
                        onClick={() => revokeSession(h.sessionId)}
                        className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-1 text-red-600 hover:bg-red-100"
                      >
                        <LogOut className="h-3 w-3" /> Sign out
                      </button>
                    ) : (
                      <span className="text-gray-400">Ended</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
