import { RetiredDomainNotice } from "@/components/legacy-domain/retired-domain-notice";

/* EXPERIENCE-2-T1A — every /legal route shows the retired-domain notice, as /finance and /hr do. */
export default function LegalLayout() {
  return <RetiredDomainNotice domain="Legal" />;
}
