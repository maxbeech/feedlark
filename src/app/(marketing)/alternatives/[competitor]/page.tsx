import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, X, ArrowRight } from "lucide-react";
import { COMPETITORS, getCompetitor } from "@/lib/content/competitors";
import { LinkButton } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { BLOG_POSTS, getPost } from "@/lib/content/blog";
import { COMPETITOR_GUIDES, USE_CASE_LABELS } from "@/lib/content/related";
import { RelatedLinks } from "@/components/related-links";
import { JsonLd, faqJsonLd, breadcrumbJsonLd } from "@/components/json-ld";
import { BrowserFrame, BoardMockup } from "@/components/marketing/mockups";

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ competitor: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ competitor: string }> }): Promise<Metadata> {
  const { competitor } = await params;
  const c = getCompetitor(competitor);
  if (!c) return {};
  return pageMetadata({
    // People type the plural ("featurebase alternatives" 256 impressions, "productboard alternatives" 84).
    title: [`${c.name} alternatives: a free option, unlimited users`, `${c.name} alternatives: a free option`, `The free ${c.name} alternative`],
    description: `Feedlark is a free ${c.name} alternative: feedback boards, public roadmap and changelog with unlimited end-users and no per-user growth tax.`,
    path: `/alternatives/${c.slug}`,
  });
}

export default async function AlternativePage({ params }: { params: Promise<{ competitor: string }> }) {
  const { competitor } = await params;
  const c = getCompetitor(competitor);
  if (!c) notFound();

  const breadcrumbLd = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: `${c.name} alternative`, path: `/alternatives/${c.slug}` },
  ]);

  return (
    <>
      <JsonLd data={faqJsonLd(c.faqs)} />
      <JsonLd data={breadcrumbLd} />
      <section className="grain relative overflow-hidden border-b border-sand-200 bg-paper">
        <div className="absolute inset-0 bg-grid bg-grid-fade" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{c.name} alternative</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tightest text-ink md:text-5xl">
              The free alternative to <span className="italic text-brand-600">{c.name}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{c.positioning} Feedlark gives you the same essentials for free, with unlimited end users.</p>
            <div className="mt-7"><LinkButton href="/signup" size="lg">Start free <ArrowRight className="h-4 w-4" /></LinkButton></div>
          </div>
          <BrowserFrame className="lg:rotate-1"><BoardMockup /></BrowserFrame>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
          <h2 className="font-semibold text-amber-900">Why people look for a {c.name} alternative</h2>
          <p className="mt-2 text-amber-800">{c.mainGripe}</p>
          <p className="mt-2 text-sm text-amber-700">{c.name}&apos;s pricing today: {c.pricing}</p>
        </div>

        <h2 className="mt-12 font-display text-2xl font-semibold tracking-tightest text-ink">{c.name} vs Feedlark</h2>
        <div className="mt-4 overflow-hidden rounded-2xl border border-sand-200 shadow-soft">
          <table className="w-full text-sm">
            <thead className="bg-cream text-left text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-medium"></th>
                <th className="px-4 py-3 font-medium">{c.name}</th>
                <th className="px-4 py-3 font-semibold text-brand-700">Feedlark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200">
              {c.rows.map((r) => (
                <tr key={r[0]}>
                  <td className="px-4 py-3 font-medium text-ink">{r[0]}</td>
                  <td className="px-4 py-3 text-ink-soft">{r[1]}</td>
                  <td className="px-4 py-3 font-medium text-ink">{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-spruce-100 bg-spruce-50 p-5">
            <h3 className="font-semibold text-spruce-700">What you get free with Feedlark</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
              {["Unlimited end users and votes", "Unlimited boards and posts", "Public roadmap and changelog", "Embeddable feedback widget", "Voters notified automatically when you ship"].map((t) => (
                <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-spruce-600" /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-sand-200 bg-white p-5">
            <h3 className="font-semibold text-ink">What changes when you switch</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
              <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" /> No more per-user growth tax</li>
              <li className="flex gap-2"><X className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" /> No login wall before voting</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-spruce-600" /> A flat, predictable $19 per seat if you ever upgrade</li>
            </ul>
          </div>
        </div>

        <section className="mt-12 rounded-2xl border border-sand-200 bg-paper p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">A useful way to choose</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tightest text-ink">Choose the workflow, not the loudest feature list</h2>
          <p className="mt-4 leading-relaxed text-ink-soft">{c.evaluation}</p>
          <p className="mt-5 text-sm text-ink-muted">
            Pricing checked 20 September 2026. Plans change, so confirm the details on <a className="font-medium text-brand-700 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600" href={c.pricingSource} target="_blank" rel="noreferrer">{c.name}&apos;s pricing page</a> before you buy.
          </p>
        </section>

        <h2 className="mt-12 font-display text-2xl font-semibold tracking-tightest text-ink">Common questions</h2>
        <dl className="mt-4 divide-y divide-sand-200">
          {c.faqs.map((f) => (
            <div key={f.q} className="py-5">
              <dt className="font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</dd>
            </div>
          ))}
        </dl>

        <RelatedLinks
          guides={(COMPETITOR_GUIDES[c.slug] ?? []).map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 3)}
          guidesTitle={`Guides on choosing a ${c.name} alternative`}
          links={[
            ...COMPETITORS.filter((x) => x.slug !== c.slug).map((x) => ({ href: `/alternatives/${x.slug}`, label: `The free ${x.name} alternative` })),
            { href: "/use-cases/saas", label: USE_CASE_LABELS.saas },
            { href: "/pricing", label: "Feedlark pricing" },
          ]}
          linksTitle="Other comparisons"
        />

        <div className="mt-12 overflow-hidden rounded-2xl bg-ink p-8 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-tightest text-white">Switch to a free {c.name} alternative</h2>
          <div className="mt-5"><LinkButton href="/signup" size="lg">Create your free board</LinkButton></div>
        </div>
      </section>
    </>
  );
}
