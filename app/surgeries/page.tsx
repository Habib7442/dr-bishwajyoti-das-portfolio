import { ServiceHub } from "@/components/sections/ServiceHub";
import { hubs } from "@/data/services";
import { pageMetadata } from "@/lib/seo";

const hub = hubs["surgeries"];

export const metadata = pageMetadata({ title: hub.metaTitle, description: hub.description, path: "/surgeries" });

export default function SurgeriesPage() {
  return <ServiceHub hub="surgeries" />;
}
