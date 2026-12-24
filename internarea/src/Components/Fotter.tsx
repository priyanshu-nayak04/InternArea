import Link from "next/link";
import { Facebook, Twitter, Instagram } from "lucide-react";

interface FooterLinkItem {
  label: string;
  href: string;
}

export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white py-12">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
          <FooterSection
            title="Opportunities"
            items={[
              { label: "Internships", href: "/internship" },
              { label: "Jobs", href: "/job" },
              { label: "Courses & Learning", href: "/courses" },
              { label: "Company Dashboard", href: "/company" },
            ]}
          />
          <FooterSection
            title="Career & AI Tools"
            items={[
              { label: "AI Mock Interviews", href: "/mock-interview" },
              { label: "Career Roadmaps", href: "/career" },
              { label: "Resume Builder", href: "/resume-builder" },
              { label: "Public Community", href: "/community" },
            ]}
          />
          <FooterSection
            title="Account & Plans"
            items={[
              { label: "Subscription Plans", href: "/subscription" },
              { label: "My Profile", href: "/profile" },
              { label: "My Applications", href: "/userapplication" },
              { label: "Forgot Password", href: "/forgot-password" },
            ]}
          />
          <FooterSection
            title="Platform"
            items={[
              { label: "Admin Panel", href: "/adminlogin" },
              { label: "Home", href: "/" },
            ]}
          />
        </div>

        <hr className="my-8 border-gray-600" />

        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <Link
            href="/career"
            className="flex items-center gap-2 border border-white px-4 py-2 rounded-lg hover:bg-gray-700 text-sm"
          >
            Get Android App (Kotlin / Compose)
          </Link>
          <div className="flex space-x-4">
            <Link href="/community" aria-label="Community" className="hover:text-blue-400">
              <Facebook className="w-5 h-5" />
            </Link>
            <Link href="/community" aria-label="Community" className="hover:text-blue-400">
              <Twitter className="w-5 h-5" />
            </Link>
            <Link href="/community" aria-label="Community" className="hover:text-pink-400">
              <Instagram className="w-5 h-5" />
            </Link>
          </div>
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} internsurf. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterSection({ title, items }: { title: string; items: FooterLinkItem[] }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-gray-200">{title}</h3>
      <div className="flex flex-col items-start mt-4 space-y-2.5">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="text-sm text-gray-400 hover:text-blue-400 hover:underline"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
