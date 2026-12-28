import LegalPage, { type LegalSection } from "@/components/client/shared/LegalPage";

const SECTIONS: LegalSection[] = [
  {
    heading: "Your account",
    paragraphs: [
      "Give correct information, keep your password to yourself, and use only your own account.",
    ],
  },
  {
    heading: "What you post",
    paragraphs: [
      "Post only real reports and photos you have the right to share. Do not post false, offensive or illegal content, or private information about other people.",
      "Your content stays yours. You allow EcoLink to store, translate and show it as part of the service.",
    ],
  },
  {
    heading: "Campaigns and safety",
    paragraphs: [
      "Campaigns are run by their organizers. Take care of your own safety when you join. The SOS feature reaches campaign volunteers, not the emergency services: in an emergency call 113, 114 or 115.",
    ],
  },
  {
    heading: "Green points and gifts",
    paragraphs: [
      "Green points have no cash value. They can expire, and gifts depend on stock. Points earned by cheating can be removed.",
    ],
  },
  {
    heading: "Risk map and assistant",
    paragraphs: [
      "Predictions, translations and assistant answers are automatic and can be wrong. Check important information yourself.",
    ],
  },
  {
    heading: "Limits and changes",
    paragraphs: [
      "The service is provided as is and may change or stop. We may hide content or lock accounts that break these terms. If we change these terms, we update the date on this page.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="By using EcoLink you agree to these terms. EcoLink is a free, non-commercial student project."
      sections={SECTIONS}
    />
  );
}
