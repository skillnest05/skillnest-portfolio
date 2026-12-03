import { CV_URL } from "@/lib/data";
import MaterialIcon from "@/components/ui/MaterialIcon";

export default function ResumeFAB() {
  const hasCv = CV_URL !== "#";

  return (
    <aside
      aria-label="Quick Actions"
      className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-40 group flex items-center justify-end"
    >
      <div className="hidden sm:block absolute right-16 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none px-3 py-1.5 rounded-lg bg-surface text-on-surface font-label text-xs font-medium whitespace-nowrap neu-raised mr-2">
        {hasCv ? "Download CV" : "CV & Milestones"}
      </div>
      <a
        aria-label={hasCv ? "Download CV" : "Go to About section for CV"}
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-surface text-tertiary flex items-center justify-center neu-raised-fab hover:text-primary transition-all"
        download={hasCv ? "Dheeraj-Tolani-Resume.pdf" : undefined}
        href={hasCv ? CV_URL : "#about"}
      >
        <MaterialIcon name="download" className="text-2xl" />
      </a>
    </aside>
  );
}
