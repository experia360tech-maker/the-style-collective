import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/marketplace/brand-logo";

type PolicyKey = "shipping" | "privacy" | "returns" | "terms";

const policyContent = {
  shipping: {
    title: "Shipping Policy",
    sections: [
      ["Delivery address", "Enter a complete delivery address, PIN code, and reachable phone number. Delivery availability depends on your location and the items in your order. Check your address before placing an order."],
      ["Shipping charges", "Any delivery charge and the final order total are shown during checkout before you confirm your purchase."],
      ["Dispatch and delivery", "Sellers prepare and dispatch their items. Products from different sellers may arrive in separate shipments. Delivery estimates can change because of local conditions or courier delays."],
      ["Tracking and delays", "Check your order page for the latest available status. If a shipment is overdue or marked delivered but has not arrived, contact us with your order number and the affected item."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["Information we handle", "When you create an account, shop, or contact us, we may handle your name, email address, phone number, saved delivery addresses, cart and wishlist selections, order details, and support or return information. Seller applications may include business, identity or tax details, settlement bank details, and documents you submit for review."],
      ["How we use and share information", "We use information to manage accounts, prepare and fulfil purchases, support customers, review seller applications, maintain records, and protect the marketplace. Service providers, sellers, delivery providers, or payment providers may receive information needed for the service they provide. We may disclose information when required by law."],
      ["Storage on your device", "Cart and wishlist selections may be saved in your browser’s local storage. Sign-in sessions may also use browser storage. Clearing site data can remove saved selections or sign you out."],
      ["Managing your information", "You can update many account details and saved addresses from your account. For a privacy request, write to the registered office below and include the email associated with your account. We may need to keep some order or seller records for legal, tax, security, or dispute handling purposes."],
    ],
  },
  returns: {
    title: "Returns & Refunds",
    sections: [
      ["Return eligibility", "Return availability can depend on the product, its condition, and the terms shown for that item. Check the product information and order details before requesting a return."],
      ["How to contact us", "Contact Saraworld with your order number, the item involved, and the reason for your request. Include clear photos when reporting a damaged, faulty, or incorrect item."],
      ["Before sending an item back", "Please wait for return instructions before shipping an item. Keep the product, tags, accessories, and packaging together while the request is reviewed."],
      ["Refunds", "If a return is approved, the refund amount and available method will be confirmed based on the order and payment method. Timing may depend on the payment provider or bank."],
    ],
  },
  terms: {
    title: "Terms & Conditions",
    sections: [
      ["Using Saraworld", "These terms apply when you browse or shop through Saraworld. Keep your account and delivery information accurate, protect your sign-in details, and use the marketplace lawfully."],
      ["Products and prices", "Review each listing, including size, colour, quantity, availability, price, and any product-specific conditions. Checkout shows the order total and any delivery charges before you place an order."],
      ["Orders and payment", "An order is subject to confirmation and availability. Sellers may fulfil items separately. The payment methods available for an order are shown at checkout; follow the payment instructions and order status shown there."],
      ["Marketplace and content", "Products may be offered by independent sellers. Product information is provided for each listing. If you submit content such as a review, share only material you have the right to provide and avoid posting private contact or payment information."],
      ["Other policies", "Our Shipping Policy, Returns & Refunds page, and Privacy Policy explain those topics in more detail. Nothing on this page removes rights that apply under law."],
    ],
  },
} satisfies Record<PolicyKey, { title: string; sections: [string, string][] }>;

const policyLinks: {
  to: "/shipping-policy" | "/privacy-policy" | "/returns-and-refunds" | "/terms-and-conditions";
  title: string;
}[] = [
  { to: "/shipping-policy", title: "Shipping Policy" },
  { to: "/privacy-policy", title: "Privacy Policy" },
  { to: "/returns-and-refunds", title: "Returns & Refunds" },
  { to: "/terms-and-conditions", title: "Terms & Conditions" },
];

export function PolicyPage({ policy }: { policy: PolicyKey }) {
  const content = policyContent[policy];

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#1d2924]">
      <header className="border-b border-[#e9e6df] px-5 sm:px-8">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between">
          <Link to="/" aria-label="Saraworld home">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#526159] hover:text-[#1d2924]"
          >
            <ArrowLeft className="size-4" /> Back to Saraworld
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-7 px-5 py-10 sm:px-8">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-[#68776e]">SARAWORLD POLICIES</p>
          <h1 className="mt-2 font-serif text-4xl">{content.title}</h1>
        </div>
        {content.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="mb-2 text-sm font-semibold">{heading}</h2>
            <p className="text-sm leading-6 text-[#5d665f]">{body}</p>
          </section>
        ))}

        {(policy === "shipping" || policy === "returns") && (
          <div className="flex flex-wrap gap-x-5 gap-y-3 border-t border-[#e5e2da] pt-5 text-sm font-medium">
            <Link to="/account/orders" className="underline underline-offset-4">View your orders</Link>
            <Link to="/" hash="footer" className="underline underline-offset-4">Contact Saraworld</Link>
          </div>
        )}

        <section className="space-y-2 border-t border-[#e5e2da] pt-5">
          <h2 className="text-sm font-semibold">Contact Saraworld</h2>
          <p className="text-sm leading-6 text-[#5d665f]">
            SARA WORLD IMPEX PRIVATE LIMITED<br />
            3rd Floor, Office No. B-305, Plot No. 9, Sector 17 Vashi, Raikar Bhavan, Navi Mumbai,
            Thane, Maharashtra 400703, India.<br />
            GSTIN: 27ABMCS4547G1ZY
          </p>
        </section>

        <nav aria-label="Store policies" className="flex flex-wrap gap-x-5 gap-y-3 border-t border-[#e5e2da] pt-5 text-xs text-[#5d665f]">
          {policyLinks.map((item) => (
            <Link key={item.to} to={item.to} className="hover:text-[#1d2924] hover:underline">
              {item.title}
            </Link>
          ))}
        </nav>
        <Link to="/" className="inline-flex items-center gap-1 text-xs font-semibold text-[#46534a] hover:text-[#1d2924]">
          Return to the collection <ArrowUpRight className="size-3" />
        </Link>
      </main>
    </div>
  );
}

export { policyLinks };
