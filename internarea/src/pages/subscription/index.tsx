import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import { Check, CreditCard, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

export default function SubscriptionPage() {
  const user = useSelector(selectuser);
  const { t } = useLanguage();
  const [plans, setPlans] = useState<any[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const plansRes = await axios.get(`${API_BASE_URL}/subscription/plans`);
      setPlans(plansRes.data);
      if (user?.uid) {
        const statusRes = await axios.get(`${API_BASE_URL}/subscription/status/${user.uid}`);
        setStatus(statusRes.data.subscription);
        setTransactions(statusRes.data.transactions || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.uid]);

  const handleSubscribe = async (planId: string) => {
    if (!user?.uid) return toast.error("Please log in to subscribe.");
    setLoadingPlan(planId);
    try {
      const res = await axios.post(`${API_BASE_URL}/subscription/create-order`, {
        uid: user.uid,
        planId,
        billingDetails: { name: user.name, email: user.email },
      });

      if (res.data.freeActivated) {
        toast.success("Free plan activated!");
        loadData();
        return;
      }

      // Use real Razorpay Checkout popup when live test keys are configured
      if (res.data.keyId && !String(res.data.keyId).includes("demo")) {
        await new Promise<void>((resolve) => {
          if ((window as any).Razorpay) return resolve();
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => resolve();
          document.body.appendChild(script);
        });
        if ((window as any).Razorpay) {
          const rzp = new (window as any).Razorpay({
            key: res.data.keyId,
            amount: res.data.amount,
            currency: res.data.currency || "INR",
            name: "internsurf",
            description: `${res.data.plan.name} Subscription Plan`,
            order_id: res.data.orderId,
            prefill: { name: user.name, email: user.email },
            handler: async (response: any) => {
              await axios.post(`${API_BASE_URL}/subscription/verify-payment`, {
                uid: user.uid,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                isTestMode: false,
              });
              toast.success(`Subscribed to ${res.data.plan.name} plan! Invoice sent to ${user.email}.`);
              loadData();
            },
          });
          rzp.open();
          return;
        }
      }

      // Razorpay Test Mode verification fallback (demo keys)
      await axios.post(`${API_BASE_URL}/subscription/verify-payment`, {
        uid: user.uid,
        razorpayOrderId: res.data.orderId,
        isTestMode: true,
      });

      toast.success(`Subscribed to ${res.data.plan.name} plan! Invoice sent to ${user.email}.`);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Payment failed");
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleCancel = async () => {
    if (!user?.uid) return;
    await axios.post(`${API_BASE_URL}/subscription/cancel`, { uid: user.uid });
    toast.info("Subscription cancelled");
    loadData();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 text-gray-900">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold">{t("subscriptions")} — internsurf</h1>
        <p className="mt-2 text-sm text-gray-600">
          Choose a plan to unlock more monthly internship applications and Premium Resume Builder.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-800">
          <ShieldAlert className="h-4 w-4" />
          Development Mode: Payment initiation enabled 24/7 (Razorpay Test Mode).
        </div>
      </div>

      {status && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 p-5">
          <div>
            <div className="text-sm text-blue-700 font-medium">Current Plan</div>
            <div className="text-xl font-bold capitalize text-gray-900">
              {status.plan} ({status.status})
            </div>
            <div className="text-xs text-gray-600 mt-1">
              Quota: {status.isUnlimited ? "Unlimited" : `${status.usedQuota} / ${status.monthlyQuota} used`} ·
              Renews: {new Date(status.renewalDate).toLocaleDateString()}
            </div>
          </div>
          {status.plan !== "free" && status.status === "active" && (
            <button
              onClick={handleCancel}
              className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              Cancel Subscription
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = status?.plan === plan.id && status?.status === "active";
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-2xl border p-6 shadow-sm ${
                plan.id === "gold" ? "border-blue-600 ring-1 ring-blue-600" : "border-gray-200"
              }`}
            >
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <div className="mt-2 text-3xl font-extrabold">
                ₹{plan.price}
                <span className="text-sm font-normal text-gray-500">/mo</span>
              </div>
              <div className="mt-1 text-xs font-medium text-blue-600">
                {plan.monthlyApplications === null || plan.monthlyApplications > 9999
                  ? "Unlimited applications"
                  : `${plan.monthlyApplications} applications / month`}
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-xs text-gray-600">
                {plan.features?.map((f: string, idx: number) => (
                  <li key={idx} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isCurrent || loadingPlan === plan.id}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-300"
              >
                <CreditCard className="h-4 w-4" />
                {isCurrent ? "Current Plan" : loadingPlan === plan.id ? "Processing..." : t("subscribeNow")}
              </button>
            </div>
          );
        })}
      </div>

      {transactions.length > 0 && (
        <div className="mt-10 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-bold">Previous Transactions & Invoices</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-500">
                  <th className="py-2">Invoice</th>
                  <th className="py-2">Plan</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id} className="border-b last:border-0">
                    <td className="py-2 font-mono text-xs">{tx.invoiceNumber || tx.razorpayOrderId}</td>
                    <td className="py-2 capitalize">{tx.plan}</td>
                    <td className="py-2">₹{tx.amount}</td>
                    <td className="py-2 capitalize text-green-600">{tx.status}</td>
                    <td className="py-2 text-xs text-gray-500">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
