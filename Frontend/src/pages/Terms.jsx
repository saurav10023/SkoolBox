import {
  Ban,
  CreditCard,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  Scale,
  ShieldCheck,
  Store,
  UserCheck,
} from "lucide-react";
import LegalPageLayout from "../components/LegalPageLayout";

const WHATSAPP_LINK =
  "https://wa.me/917004335880?text=" +
  encodeURIComponent("Hi! I have a question regarding SkoolBox Terms of Service.");

const HIGHLIGHTS = [
  {
    icon: MapPin,
    label: "Delivery Area",
    value: "Gumla, Jharkhand",
    accent: "text-blue-600",
    bg: "bg-blue-50/80 border-blue-200/70",
  },
  {
    icon: Ban,
    label: "Cancellation",
    value: "Anytime before delivery",
    accent: "text-amber-600",
    bg: "bg-amber-50/80 border-amber-200/70",
  },
  {
    icon: RotateCcw,
    label: "Return Window",
    value: "Within 5 days of delivery",
    accent: "text-emerald-600",
    bg: "bg-emerald-50/80 border-emerald-200/70",
  },
  {
    icon: CreditCard,
    label: "Refund Timeline",
    value: "Aim: 5 business days",
    accent: "text-indigo-600",
    bg: "bg-indigo-50/80 border-indigo-200/70",
  },
];

const SECTIONS = [
  {
    id: "about",
    number: "1",
    title: "About SkoolBox",
    icon: Store,
    paragraphs: [
      "SkoolBox is an online school-supplies store operated by Nirupa Giri, an individual. We sell products directly to customers.",
    ],
  },
  {
    id: "eligibility",
    number: "2",
    title: "Eligibility",
    icon: UserCheck,
    paragraphs: [
      "You must be 18 years or older to place an order. By placing an order, you confirm that you meet this requirement and that the information you provide is accurate.",
    ],
  },
  {
    id: "orders-payments",
    number: "3",
    title: "Orders and payments",
    icon: CreditCard,
    paragraphs: [
      "Payments are processed through Razorpay. Please provide accurate contact and delivery details. After you place an order, we will contact you to arrange delivery.",
    ],
  },
  {
    id: "delivery",
    number: "4",
    title: "Delivery",
    icon: MapPin,
    paragraphs: [
      "We currently deliver only within Gumla, Jharkhand, India. We will contact you to coordinate delivery after you place an order.",
    ],
  },
  {
    id: "cancellation",
    number: "5",
    title: "Cancellation",
    icon: Ban,
    paragraphs: [
      "You may cancel an order at any time before delivery. If you have already paid, you will receive a full refund. Contact us using the details below to request cancellation.",
    ],
  },
  {
    id: "returns-refunds",
    number: "6",
    title: "Returns and refunds",
    icon: RotateCcw,
    paragraphs: [
      "You may request a return within 5 days of delivery if an item is damaged or if you change your mind. Contact us with your order details and the reason for the return so we can arrange the next steps.",
      "We aim to process refunds within 5 business days. The time for the refund to appear in your account may depend on Razorpay and your payment provider. Contact us if you need help with a refund.",
      "Nothing in these terms limits rights available to you under applicable consumer law.",
    ],
  },
  {
    id: "use-of-skoolbox",
    number: "7",
    title: "Use of SkoolBox",
    icon: ShieldCheck,
    paragraphs: [
      "Please use the app and website lawfully and do not misuse the service or provide false order information.",
    ],
  },
  {
    id: "changes",
    number: "8",
    title: "Changes to these terms",
    icon: RefreshCw,
    paragraphs: [
      "We may update these terms from time to time. The current version will be published on this page with its updated date.",
    ],
  },
  {
    id: "contact",
    number: "9",
    title: "Contact",
    icon: Phone,
    isContact: true,
  },
];

export default function Terms() {
  return (
    <LegalPageLayout
      badgeIcon={Scale}
      badgeLabel="Legal & Store Policy"
      title="SkoolBox Terms of Service"
      subtitle="Clear, straightforward terms covering orders, Razorpay payments, Gumla local delivery, cancellations, returns, and customer support."
      lastUpdated="23 December 2026"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
      supportTitle="Need order or refund help?"
      supportDescription="Reach us directly for cancellations, returns, or Razorpay refund inquiries."
      whatsappHref={WHATSAPP_LINK}
      crossLink={{ to: "/privacy", label: "Privacy Policy" }}
    />
  );
}
