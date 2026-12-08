export default function Footer() {
  return (
    <footer className="w-full pt-5 pb-2 mt-6 border-t border-border text-xs text-muted-foreground">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
        <p className="text-center sm:text-left">
          Data:{" "}
          <a
            href="https://earthquake.usgs.gov/earthquakes/feed/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground hover:text-primary underline underline-offset-4 transition-colors"
          >
            USGS Earthquake Hazards Program
          </a>{" "}
          · Boundaries: Survey Dept. of Nepal / geoBoundaries
        </p>

        <a
          href="https://github.com/EmpSwarup/recent-earthquake-nepal"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground hover:text-primary underline underline-offset-4 transition-colors"
        >
          GitHub
        </a>
      </div>
    </footer>
  );
}
