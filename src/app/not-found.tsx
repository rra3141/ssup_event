import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-[#EFEFEA] p-2 ring-2 ring-gold/60 mb-5">
        <BrandLogo size="lg" variant="light" />
      </div>
      <h1 className="font-serif text-3xl font-bold text-navy">Page Not Found</h1>
      <p className="mt-2 text-sm text-navy/75 max-w-sm">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-navy px-6 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-navy-light transition-colors"
      >
        Return to Event Home
      </Link>
    </div>
  );
}
