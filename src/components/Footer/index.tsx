import { Github, Database, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full py-4 mt-6 border-t border-border/60 bg-card/60 rounded-2xl px-4 md:px-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
          <span className="flex items-center gap-1">
            <Database className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            Data Source:
          </span>
          <a
            href="https://earthquake.usgs.gov/earthquakes/feed/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground hover:text-primary underline underline-offset-4 font-medium transition-colors py-1"
          >
            USGS Earthquake Hazards Program
          </a>
          <span className="text-border hidden sm:inline" aria-hidden="true">
            •
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            Nepal Seismic Zone
          </span>
        </div>

        <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-end">
          <span className="tabular-nums">
            © {new Date().getFullYear()} Nepal Earthquake Tracker
          </span>
          <a
            href="https://github.com/EmpSwarup/recent-earthquake-nepal"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-foreground hover:text-primary transition-colors font-medium py-1"
          >
            <Github className="size-3.5" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
