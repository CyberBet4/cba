import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/system/branding"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function BrandingPage() {
  return <ModulePlaceholder path="/system/branding" />;
}
