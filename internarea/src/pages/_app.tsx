import Footer from "@/Components/Fotter";
import Navbar from "@/Components/Navbar";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { store } from "../store/store";
import { Provider, useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import { auth } from "@/firebase/firebase";
import { login, logout } from "@/Feature/Userslice";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { LanguageProvider } from "@/i18n/LanguageContext";
import axios from "axios";
import { API_BASE_URL, apiClient } from "@/utils/api";
import Head from "next/head";

export default function App({ Component, pageProps }: AppProps) {
  function AuthListener() {
    const dispatch = useDispatch();
    const [otpModal, setOtpModal] = useState<{
      open: boolean;
      uid: string;
      email: string;
      purpose: string;
      sessionId: string;
    } | null>(null);
    const [otpInput, setOtpInput] = useState("");
    const [forcePwdModal, setForcePwdModal] = useState<{ open: boolean; uid: string } | null>(null);
    const [newPwd, setNewPwd] = useState("");

    useEffect(() => {
      const unsub = auth.onAuthStateChanged(async (authuser) => {
        if (authuser) {
          const baseUser = {
            uid: authuser.uid,
            photo: authuser.photoURL,
            name: authuser.displayName,
            email: authuser.email,
            phoneNumber: authuser.phoneNumber,
          };
          dispatch(login(baseUser));

          try {
            const firebaseToken = await authuser.getIdToken();
            const res = await axios.post(
              `${API_BASE_URL}/auth/sync`,
              {},
              { headers: { Authorization: `Bearer ${firebaseToken}` } }
            );
            if (res.data?.token && !res.data?.otpRequired) {
              localStorage.setItem("internsurf_token", res.data.token);
            } else {
              localStorage.removeItem("internsurf_token");
            }
            if (res.data?.user?.preferredLanguage) {
              localStorage.setItem("internsurf_lang", res.data.user.preferredLanguage);
            }
            if (res.data?.user?.mustChangePassword) {
              setForcePwdModal({ open: true, uid: authuser.uid });
            }
            const verifiedKey = `internsurf_login_verified_${authuser.uid}`;
            const alreadyVerified = sessionStorage.getItem(verifiedKey) === "true";
            if (res.data?.otpRequired && !alreadyVerified) {
              setOtpModal({
                open: true,
                uid: authuser.uid,
                email: authuser.email || "",
                purpose: res.data.otpPurpose,
                sessionId: res.data.sessionId,
              });
              toast.info(
                `Security OTP sent to ${authuser.email}${
                  res.data.devOtp ? ` (Dev OTP: ${res.data.devOtp})` : ""
                }`
              );
            }
          } catch (err: any) {
            if (err?.response?.data?.blocked) {
              toast.error(err.response.data.error);
              await auth.signOut();
              dispatch(logout());
            }
          }
        } else {
          localStorage.removeItem("internsurf_token");
          dispatch(logout());
        }
      });
      return () => unsub();
    }, [dispatch]);

    const handleVerifyLoginOtp = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!otpModal || !auth.currentUser) return;
      try {
        const firebaseToken = await auth.currentUser.getIdToken();
        const res = await axios.post(
          `${API_BASE_URL}/auth/verify-login-otp`,
          {
            otp: otpInput,
            purpose: otpModal.purpose,
            sessionId: otpModal.sessionId,
          },
          { headers: { Authorization: `Bearer ${firebaseToken}` } }
        );
        if (res.data?.verified && res.data?.token) {
          localStorage.setItem("internsurf_token", res.data.token);
          sessionStorage.setItem(`internsurf_login_verified_${otpModal.uid}`, "true");
          toast.success("Device verified & trusted!");
          setOtpModal(null);
          setOtpInput("");
        } else {
          toast.error("Verification incomplete");
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.error || "Invalid OTP");
      }
    };

    const handleForcePasswordChange = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!forcePwdModal || newPwd.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
      }
      try {
        await apiClient.post("/auth/change-password", {
          newPassword: newPwd,
        });
        toast.success("Password updated successfully!");
        setForcePwdModal(null);
        setNewPwd("");
      } catch (err: any) {
        toast.error(err?.response?.data?.error || "Failed to update password");
      }
    };

    return (
      <>
        {forcePwdModal?.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <form
              onSubmit={handleForcePasswordChange}
              className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            >
              <h3 className="text-lg font-bold text-gray-900">Change Temporary Password</h3>
              <p className="mt-1 text-sm text-gray-600">
                You logged in with a temporary password. Please set a new password to continue.
              </p>
              <input
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Enter new password (min 6 chars)"
                className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                required
              />
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        )}
        {otpModal?.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleVerifyLoginOtp}
              className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            >
              <h3 className="text-lg font-bold text-gray-900">
                Security Verification Required
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                Enter the 6-digit OTP sent to {otpModal.email} ({otpModal.purpose.replace("_", " ")}).
              </p>
              <input
                type="text"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="mt-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                required
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Verify & Continue
                </button>
              </div>
            </form>
          </div>
        )}
      </>
    );
  }

  return (
    <Provider store={store}>
      <LanguageProvider>
        <Head>
          <title>internsurf — Internships, Jobs & Career Community</title>
        </Head>
        <AuthListener />
        <div className="bg-white min-h-screen flex flex-col">
          <ToastContainer />
          <Navbar />
          <main className="flex-1">
            <Component {...pageProps} />
          </main>
          <Footer />
        </div>
      </LanguageProvider>
    </Provider>
  );
}
