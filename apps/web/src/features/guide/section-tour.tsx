import { hasSeen } from "./flags";
import { OnboardingTour } from "./onboarding-tour";
import { tourFlag, type TourId, type TourRole } from "./tours";

/** The tour of a screen, which starts by itself for somebody who has not seen it. */
export async function SectionTour({ tour, role }: { tour: TourId; role: TourRole }) {
  return <OnboardingTour tour={tour} role={role} start={!(await hasSeen(tourFlag(tour, role)))} />;
}
