import { ServiceHub } from "@/components/sections/ServiceHub";
import { hubs } from "@/data/site";
import { pageMetadata } from "@/lib/seo";

const hub = hubs["allergy-clinic"];

export const metadata = pageMetadata({ title: hub.metaTitle, description: hub.description, path: "/allergy-clinic" });

export default function AllergyClinicPage() {
  return <ServiceHub hub="allergy-clinic" />;
}
