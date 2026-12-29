import { getViewer } from "@/features/auth/access";

import { hasSeen } from "./flags";
import { OnboardingTour } from "./onboarding-tour";
import { tourFlag, type TourId, type TourRole } from "./tours";

/** The tour of a screen, which starts by itself for somebody who has not seen it. */
export async function SectionTour({
  tour,
  role,
  quiet = false,
}: {
  tour: TourId;
  role: TourRole;
  /** Do not start by itself: something else is asking for attention on this screen. */
  quiet?: boolean;
}) {
  const { userId } = await getViewer();
  return (
    <OnboardingTour
      tour={tour}
      role={role}
      scope={userId ?? "device"}
      start={!quiet && !(await hasSeen(tourFlag(tour, role)))}
    />
  );
}
