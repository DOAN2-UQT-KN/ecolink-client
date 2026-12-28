import LegalPage, { type LegalSection } from "@/components/client/shared/LegalPage";

const SECTIONS: LegalSection[] = [
  {
    heading: "Data you give us",
    paragraphs: [
      "Account: your name, email and password (stored only in hashed form). You can also add a photo, phone number, gender, date of birth, bio and location.",
      "Activity: reports with their photos and location, votes, campaigns you join and your attendance, SOS requests, green points and gift orders with the delivery address and phone number.",
      "Organization applications: contact details of the representatives and the legal documents you upload.",
      "Assistant: the messages and photos you send to the chat assistant.",
    ],
  },
  {
    heading: "Signing in with Google",
    paragraphs: [
      "If you sign in with Google, we receive your name, email address and profile picture. We use them only to create your account and sign you in. We cannot read your Gmail, contacts or files, and we do not sell this data or use it for advertising.",
    ],
  },
  {
    heading: "How we use your data",
    paragraphs: [
      "To run EcoLink: show reports on the map, organize campaigns, check reports for duplicates, send notifications, deliver gifts and prevent abuse.",
    ],
  },
  {
    heading: "What other people can see",
    paragraphs: [
      "Reports, SOS requests and votes can be seen by other people, some of them together with your name. Your phone number is shown only where it is needed, for example to the campaign team handling your SOS request.",
    ],
  },
  {
    heading: "Services that process data for us",
    paragraphs: [
      "Amazon Web Services hosts the website, Cloudinary stores photos, Goong and OpenStreetMap provide maps and address search, an email provider delivers our emails, and Google handles Google sign-in.",
      "The assistant and automatic translation send the text they work on, and photos you attach in the chat, to an AI provider such as Anthropic (Claude).",
    ],
  },
  {
    heading: "Cookies and browser storage",
    paragraphs: [
      "We use them only to keep you signed in and to remember settings such as the language. We do not use advertising or tracking cookies.",
    ],
  },
  {
    heading: "Keeping and deleting data",
    paragraphs: [
      "We keep your data while your account exists. You can edit your profile at any time. To get a copy of your data or have your account and data deleted, email us from the address of your account.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="EcoLink is a student project where people report litter, join clean-up campaigns and earn green points. This page explains what data we keep and why."
      sections={SECTIONS}
    />
  );
}
