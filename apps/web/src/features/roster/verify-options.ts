import { MAX_RANK, MAX_SIGNATURE } from "@mcoc/db/schema";

/** Ranks offered by the verify dialog, highest first. */
export const rankChoices = Array.from({ length: MAX_RANK }, (_, i) => MAX_RANK - i);
export const MAX_SIGNATURE_LABEL = MAX_SIGNATURE;
