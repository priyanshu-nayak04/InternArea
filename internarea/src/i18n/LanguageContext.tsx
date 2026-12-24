import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { API_BASE_URL } from "@/utils/api";
import { SupportedLang, translations } from "./translations";

interface LanguageContextType {
  lang: SupportedLang;
  t: (key: string) => string;
  changeLanguage: (newLang: SupportedLang, uid?: string) => Promise<void>;
  frenchOtpPending: boolean;
  verifyFrenchOtp: (otp: string, uid: string) => Promise<boolean>;
  cancelFrenchOtp: () => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  t: (k) => k,
  changeLanguage: async () => {},
  frenchOtpPending: false,
  verifyFrenchOtp: async () => false,
  cancelFrenchOtp: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<SupportedLang>("en");
  const [frenchOtpPending, setFrenchOtpPending] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("internsurf_lang") as SupportedLang | null;
    if (saved && translations[saved]) {
      setLang(saved);
    }
  }, []);

  const t = (key: string) => {
    return translations[lang]?.[key] || translations.en[key] || key;
  };

  const changeLanguage = async (newLang: SupportedLang, uid?: string) => {
    if (!uid) {
      if (newLang === "fr") {
        toast.info("Please log in to verify OTP for French language.");
        return;
      }
      setLang(newLang);
      localStorage.setItem("internsurf_lang", newLang);
      return;
    }

    try {
      const res = await axios.post(`${API_BASE_URL}/language/change`, {
        uid,
        language: newLang,
      });
      if (res.data.otpRequired) {
        setFrenchOtpPending(true);
        toast.info(
          `OTP sent to your email for French language.${res.data.devOtp ? ` (Dev OTP: ${res.data.devOtp})` : ""}`
        );
        return;
      }
      setLang(newLang);
      localStorage.setItem("internsurf_lang", newLang);
      toast.success("Language updated");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to change language");
    }
  };

  const verifyFrenchOtp = async (otp: string, uid: string) => {
    try {
      await axios.post(`${API_BASE_URL}/language/verify-french-otp`, { uid, otp });
      setLang("fr");
      localStorage.setItem("internsurf_lang", "fr");
      setFrenchOtpPending(false);
      toast.success("French language verified and applied!");
      return true;
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Invalid OTP");
      return false;
    }
  };

  const cancelFrenchOtp = () => setFrenchOtpPending(false);

  return (
    <LanguageContext.Provider
      value={{ lang, t, changeLanguage, frenchOtpPending, verifyFrenchOtp, cancelFrenchOtp }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
