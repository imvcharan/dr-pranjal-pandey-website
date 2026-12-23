import { stripFullStopsFromHeading } from "@/lib/heading-text";

type SiteLoadingProps = {
  title: string;
  message: string;
};

export function SiteLoading({ title, message }: SiteLoadingProps) {
  return (
    <section className="site-loading" aria-busy="true">
      <div className="site-loading-card">
        <span className="site-loading-spinner" aria-hidden="true" />
        <p className="site-loading-eyebrow">Dr. Pranjal Pandey · Neurosciences</p>
        <p className="site-loading-title">{stripFullStopsFromHeading(title)}</p>
        <p className="site-loading-message" role="status">{message}</p>
        <div className="site-loading-skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </section>
  );
}
