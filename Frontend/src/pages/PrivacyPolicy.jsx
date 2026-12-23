import {
  Bell,
  Clock,
  CreditCard,
  Database,
  FileText,
  KeyRound,
  Lock,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
} from "lucide-react";
import LegalPageLayout from "../components/LegalPageLayout";

const WHATSAPP_LINK =
  "https://wa.me/917004335880?text=" +
  encodeURIComponent("Hi! I have a question about the SkoolBox Privacy Policy.");

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    label: "Personal Data",
    value: "Never sold",
    accent: "text-emerald-600",
    bg: "bg-emerald-50/80 border-emerald-200/70",
  },
  {
    icon: Lock,
    label: "Security",
    value: "bcrypt + JWT Auth",
    accent: "text-blue-600",
    bg: "bg-blue-50/80 border-blue-200/70",
  },
  {
    icon: CreditCard,
    label: "Payments",
    value: "Handled by Razorpay",
    accent: "text-indigo-600",
    bg: "bg-indigo-50/80 border-indigo-200/70",
  },
  {
    icon: Trash2,
    label: "Data Deletion",
    value: "Request via WhatsApp",
    accent: "text-amber-600",
    bg: "bg-amber-50/80 border-amber-200/70",
  },
];

const SECTIONS = [
  {
    id: "operator",
    number: "1",
    title: "Who operates SkoolBox",
    icon: Store,
    paragraphs: [
      "SkoolBox is operated by Nirupa Giri, an individual, and sells school supplies directly to customers.",
      "Email: skoolboxgumla@gmail.com · Phone / WhatsApp: +91 7004335880 · Delivery area: Gumla, Jharkhand, India.",
    ],
  },
  {
    id: "information-collected",
    number: "2",
    title: "Information we collect",
    icon: FileText,
    paragraphs: ["Depending on how you use SkoolBox, we may collect:"],
    bullets: [
      { label: "Account information:", text: "username, mobile number, and password." },
      { label: "Contact information:", text: "email address, if you choose to provide one." },
      {
        label: "Delivery information:",
        text: "delivery address and details needed to coordinate delivery.",
      },
      {
        label: "Order information:",
        text: "products purchased, order amounts, order status, and delivery details.",
      },
      {
        label: "Support communications:",
        text: "information you choose to provide when contacting us, including through WhatsApp.",
      },
    ],
    afterParagraphs: [
      "We do not currently collect analytics or crash-reporting data, and the app does not request access to your camera, photos, contacts, or device location.",
    ],
  },
  {
    id: "accounts",
    number: "3",
    title: "How accounts work",
    icon: KeyRound,
    paragraphs: [
      "To request a new account, customers contact SkoolBox through WhatsApp. Once an account has been created, customers can sign in using their mobile number or username and password. We use JSON Web Tokens (JWT) as part of the authentication process.",
      "Passwords are stored as bcrypt hashes, not as plain-text passwords. Do not share your password with anyone.",
    ],
  },
  {
    id: "how-we-use",
    number: "4",
    title: "How we use information",
    icon: ShieldCheck,
    paragraphs: ["We use the information above to:"],
    bullets: [
      { text: "Create and manage customer accounts." },
      { text: "Process and manage orders." },
      { text: "Contact customers about orders and arrange delivery." },
      { text: "Respond to customer questions and support requests." },
      { text: "Handle cancellations, returns, and refunds." },
      { text: "Maintain business, transaction, and other records where necessary." },
    ],
    afterParagraphs: [
      "We currently deliver only within Gumla, Jharkhand, India. After an order is placed, SkoolBox contacts the customer to coordinate delivery.",
    ],
  },
  {
    id: "payments",
    number: "5",
    title: "Payments",
    icon: CreditCard,
    paragraphs: [
      "Payments are processed through Razorpay. Payment card details, UPI details, and bank details are handled by Razorpay and are not stored directly by SkoolBox.",
      "Razorpay may process information under its own privacy policy and terms. Please review Razorpay's privacy information when using its payment services.",
    ],
  },
  {
    id: "storage-providers",
    number: "6",
    title: "Storage and service providers",
    icon: Database,
    paragraphs: [
      "Customer and order information is stored in MongoDB Atlas, a cloud database service.",
      "We do not sell customers' personal information. Information is used by SkoolBox to operate the store and provide services. Our database and payment providers process information as needed to provide their services. We may also disclose information if required by law or to protect rights, safety, and security.",
    ],
  },
  {
    id: "notifications",
    number: "7",
    title: "Notifications",
    icon: Bell,
    paragraphs: [
      "The app may request permission to send notifications. Notifications are intended for order-related updates only, not promotional messages. Order notifications are not currently functioning, and this may change as the app is updated.",
      "You can control notification permissions through your device settings.",
    ],
  },
  {
    id: "retention",
    number: "8",
    title: "Data retention",
    icon: Clock,
    paragraphs: [
      "We keep personal information for as long as reasonably necessary to operate customer accounts, fulfil orders, provide support, resolve disputes, and meet applicable legal or accounting requirements.",
      "If you request account deletion, we will review and process the request. Some order, payment, or transaction records may need to be retained after account deletion for legal, accounting, or business-record purposes. The specific retention periods have not yet been set. We will retain such records only as necessary and handle them in accordance with applicable law.",
    ],
  },
  {
    id: "account-deletion",
    number: "9",
    title: "Account and data deletion requests",
    icon: Trash2,
    paragraphs: [
      "To request deletion of your account or personal information, contact us through WhatsApp at +91 7004335880.",
      "Please include the mobile number or username associated with your account so we can identify it. We may need to retain certain transaction or order records where required or permitted by law, even after an account is deleted.",
    ],
    actionLink: {
      to: "/delete-account",
      label: "Open Account & Data Deletion Page",
    },
  },
  {
    id: "security",
    number: "10",
    title: "Security",
    icon: Lock,
    paragraphs: [
      "We take reasonable steps to protect customer information. These include using bcrypt password hashing and JWT-based authentication, and storing customer data in MongoDB Atlas.",
      "No method of electronic storage or transmission is completely secure. Please keep your login details confidential and contact us if you believe your account has been accessed without permission.",
    ],
  },
  {
    id: "childrens-privacy",
    number: "11",
    title: "Children's privacy",
    icon: UserCheck,
    paragraphs: [
      "SkoolBox accounts and purchases are intended for people aged 18 or older. We do not knowingly intend to collect personal information from children under 18 for account or purchase purposes. If you believe a person under 18 has provided personal information, please contact us.",
    ],
  },
  {
    id: "changes",
    number: "12",
    title: "Changes to this Privacy Policy",
    icon: RefreshCw,
    paragraphs: [
      'We may update this Privacy Policy as SkoolBox\'s features or practices change. We will publish the updated version on this page and change the "Last updated" date above. Please review this page periodically.',
    ],
  },
  {
    id: "contact",
    number: "13",
    title: "Contact us",
    icon: Phone,
    isContact: true,
    intro:
      "If you have questions about this Privacy Policy or how your information is handled, contact:",
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalPageLayout
      badgeIcon={ShieldAlert}
      badgeLabel="Privacy & Data Protection"
      title="SkoolBox Privacy Policy"
      subtitle="This Privacy Policy explains how SkoolBox collects, uses, stores, and protects information when you use the SkoolBox mobile app or contact us about an account or order."
      lastUpdated="23 December 2026"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
      supportTitle="Privacy or deletion request?"
      supportDescription="Message us on WhatsApp with your mobile number or username for account/data deletion requests."
      whatsappHref={WHATSAPP_LINK}
      contactTitle="Nirupa Giri — SkoolBox"
      crossLink={{ to: "/terms", label: "Terms of Service" }}
    />
  );
}
