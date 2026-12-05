import React from "react";
import { AccountDataset } from "../types/instaplanner";
import {
  AccountSetupSection,
  ParsedInstagramInput,
} from "./AccountSetupSection";

interface OnboardingViewProps {
  dataset: AccountDataset;
  onRunAuditFromSetup: (parsed: ParsedInstagramInput) => void;
  onNavigateToAudit: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  dataset,
  onRunAuditFromSetup,
  onNavigateToAudit,
}) => {
  const handleRun = (parsed: ParsedInstagramInput) => {
    onRunAuditFromSetup(parsed);
    window.setTimeout(() => {
      onNavigateToAudit();
    }, 280);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10">
      <AccountSetupSection
        activeUsername={dataset.profile.username}
        onRunAudit={handleRun}
        title="Instagram Account Setup"
        subtitle="Provide your Instagram username or profile URL to show the Run Audit action and inspect your account."
        focusInputOnMount
      />
    </div>
  );
};
