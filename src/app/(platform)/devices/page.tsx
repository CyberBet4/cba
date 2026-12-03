import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/devices"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function DevicesPage() {
  return <ModulePlaceholder path="/devices" />;
}
