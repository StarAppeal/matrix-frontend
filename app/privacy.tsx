import React from "react";
import LegalPage from "@/src/components/LegalPage";
import { PRIVACY } from "@/src/legal/privacy";

export default function PrivacyScreen() {
    return <LegalPage content={PRIVACY} />;
}
