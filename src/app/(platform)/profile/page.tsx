import type { Metadata } from "next";

import { ProfileView } from "@/features/profile/components/profile-view";

export const metadata: Metadata = {
  title: "Staff Profile",
  description: "Staff account profile for the signed-in CBA user.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
