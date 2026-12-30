import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/marketplace/brand-logo";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    title: "Privacy Policy | Saraworld",
    meta: [
      {
        name: "description",
        content: "Learn how Saraworld handles information when you browse, shop, or sell with us.",
      },
    ],
  }),
  component: PrivacyPolicy,
});

const sections = [
  ["information", "Information we handle"],
  ["use", "How we use it"],
  ["sharing", "When information is shared"],
  ["storage", "Storage and security"],
  ["choices", "Your choices"],
  ["children", "Children’s privacy"],
  ["updates", "Policy updates"],
] as const;

function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#faf9f6] text-[#1d2924]">
      <header className="border-b border-[#e9e6df] bg-[#faf9f6] px-5 sm:px-8">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between">
          <Link to="/" aria-label="Saraworld home">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#526159] transition hover:text-[#1d2924]"
          >
            <ArrowLeft className="size-4" /> Back to Saraworld
          </Link>
        </div>
      </header>

      <section className="border-b border-[#e9e6df] bg-[#f2f0e9] px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#68776e]">THE DETAILS</p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight sm:text-6xl">Privacy, with care.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#5d665f] sm:text-base">
            This policy explains what information Saraworld handles when you browse, shop, create an
            account, or apply to sell with us.
          </p>
          <p className="mt-5 text-[11px] text-[#737970]">Last updated: December 30, 2026</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-16">
        <aside className="h-fit rounded-xl border border-[#e5e2da] bg-white p-5 lg:sticky lg:top-8">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#6c786f]">ON THIS PAGE</p>
          <nav className="mt-4 flex flex-col gap-3">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="text-xs text-[#5d665f] hover:text-[#1d2924]">
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="min-w-0">
          <div className="mb-9 flex gap-4 rounded-xl border border-[#dfe5df] bg-[#eef2ed] p-5 sm:p-6">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#506c5a]" />
            <p className="text-sm leading-6 text-[#46534a]">
              We use information to run the marketplace: keep your account working, handle orders,
              support customers, and review seller applications.
            </p>
          </div>

          <PolicySection id="information" title="Information we handle">
            <p>What we handle depends on how you use Saraworld. This can include:</p>
            <ul>
              <li><strong>Account details:</strong> your name, email, phone number, and sign-in information.</li>
              <li><strong>Shopping details:</strong> saved delivery addresses, cart and wishlist selections, order items, order status, and support or return information.</li>
              <li><strong>Seller application details:</strong> business and contact information, identity or tax details, settlement bank information, and documents you submit for seller review.</li>
              <li><strong>Basic technical information:</strong> information needed to keep the site and your session operating securely.</li>
            </ul>
            <p>
              Cart and wishlist selections may be saved in your browser’s local storage so they are
              available when you return. You can clear that information through your browser settings.
            </p>
          </PolicySection>

          <PolicySection id="use" title="How we use it">
            <p>We use information to:</p>
            <ul>
              <li>create and maintain accounts and provide account features;</li>
              <li>save addresses, prepare checkout, process orders, and help with delivery, returns, or support;</li>
              <li>review seller applications, manage listings, route orders, and handle seller settlements;</li>
              <li>protect the marketplace, investigate misuse, and maintain the site; and</li>
              <li>meet legal, accounting, and record-keeping requirements that apply to us.</li>
            </ul>
          </PolicySection>

          <PolicySection id="sharing" title="When information is shared">
            <p>
              We share information only as needed to operate the marketplace. This may include
              service providers that host, secure, or support the site; sellers who need relevant
              order details to fulfill a purchase; and delivery or payment providers when those
              services are used. We may also disclose information when required by law or to protect
              the rights and safety of people and the service.
            </p>
            <p>
              The payment methods available at checkout are shown there. We do not store full card
              details in your Saraworld profile.
            </p>
          </PolicySection>

          <PolicySection id="storage" title="Storage and security">
            <p>
              Account and marketplace records are stored with the systems used to operate Saraworld.
              We keep information for as long as it is needed for the purposes above, including order,
              seller, security, and legal records. Retention can vary by record type and obligation.
            </p>
            <p>
              We use access controls and other safeguards intended to protect information. No online
              service can guarantee that information will always be completely secure.
            </p>
          </PolicySection>

          <PolicySection id="choices" title="Your choices">
            <p>
              You can review or update many account details and saved addresses from your account.
              You can remove locally saved cart and wishlist data through your browser settings.
              For a privacy question or request about information we hold, write to us at the
              registered business address below. We may need to verify your identity before acting
              on a request, and some records may need to be retained for legal or operational reasons.
            </p>
          </PolicySection>

          <PolicySection id="children" title="Children’s privacy">
            <p>
              Saraworld is intended for people who can use an online shopping service under the laws
              that apply to them. We do not knowingly seek personal information from children who are
              not permitted to use the service.
            </p>
          </PolicySection>

          <PolicySection id="updates" title="Policy updates">
            <p>
              We may update this policy as the site or our practices change. The latest version and
              its update date will appear on this page.
            </p>
          </PolicySection>

          <section className="mt-12 rounded-xl bg-[#1d2924] p-6 text-white sm:p-8">
            <div className="flex items-start gap-4">
              <LockKeyhole className="mt-1 size-5 shrink-0 text-[#c6d3c9]" />
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-white/55">PRIVACY CONTACT</p>
                <h2 className="mt-2 font-serif text-2xl">Need to reach us?</h2>
                <p className="mt-3 text-xs leading-6 text-white/70">
                  SARA WORLD IMPEX PRIVATE LIMITED<br />
                  3rd Floor, Office No. B-305, Plot No. 9, Sector 17 Vashi, Raikar Bhavan, Navi Mumbai,
                  Thane, Maharashtra 400703, India.
                </p>
                <Link to="/" hash="footer" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                  Visit our business details <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </section>
          <p className="mt-6 text-[10px] leading-5 text-[#77736a]">
            This page describes Saraworld’s current site flows. It does not replace any notices or
            terms presented during a specific transaction.
          </p>
        </article>
      </div>

      <footer className="border-t border-[#e9e6df] px-5 py-6 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 text-[10px] text-[#77736a] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Saraworld</span>
          <Link to="/" className="font-semibold text-[#46534a] hover:text-[#1d2924]">Back to the collection</Link>
        </div>
      </footer>
    </main>
  );
}

function PolicySection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8 border-b border-[#e7e4dc] py-7 first:pt-0">
      <h2 className="font-serif text-2xl sm:text-[27px]">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-7 text-[#5d665f] [&_li]:pl-1 [&_li]:marker:text-[#87958a] [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
