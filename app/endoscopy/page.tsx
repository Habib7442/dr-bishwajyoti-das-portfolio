import { ServiceHub } from "@/components/sections/ServiceHub";
import { hubs } from "@/data/services";
import { pageMetadata } from "@/lib/seo";

const hub = hubs["endoscopy"];

export const metadata = pageMetadata({ title: hub.metaTitle, description: hub.description, path: "/endoscopy" });

export default function EndoscopyPage() {
  return <ServiceHub hub="endoscopy" />;
}
