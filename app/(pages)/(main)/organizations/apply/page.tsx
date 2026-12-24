import { ApplicationProvider } from "./_context/ApplicationContext";
import ApplyForm from "./_components/ApplyForm";

export default function OrganizationApplyPage() {
  return (
    <ApplicationProvider>
      <ApplyForm />
    </ApplicationProvider>
  );
}
