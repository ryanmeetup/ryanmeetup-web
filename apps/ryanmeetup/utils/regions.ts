/**
 * US states, DC, and Canadian provinces and territories, keyed by postal code.
 *
 * `timeZone` is the IANA zone most of the region keeps. Split-zone regions use
 * the zone of their largest metro, which is close enough to label an event's
 * local start time; callers that care should flag disagreement for review.
 */
type Region = { name: string; timeZone: string; country: "US" | "CA" };

const us = (name: string, timeZone: string): Region => ({
  name,
  timeZone,
  country: "US",
});
const ca = (name: string, timeZone: string): Region => ({
  name,
  timeZone,
  country: "CA",
});

const REGIONS: Record<string, Region> = {
  AL: us("Alabama", "America/Chicago"),
  AK: us("Alaska", "America/Anchorage"),
  AZ: us("Arizona", "America/Phoenix"),
  AR: us("Arkansas", "America/Chicago"),
  CA: us("California", "America/Los_Angeles"),
  CO: us("Colorado", "America/Denver"),
  CT: us("Connecticut", "America/New_York"),
  DE: us("Delaware", "America/New_York"),
  DC: us("District of Columbia", "America/New_York"),
  FL: us("Florida", "America/New_York"),
  GA: us("Georgia", "America/New_York"),
  HI: us("Hawaii", "Pacific/Honolulu"),
  ID: us("Idaho", "America/Boise"),
  IL: us("Illinois", "America/Chicago"),
  IN: us("Indiana", "America/Indiana/Indianapolis"),
  IA: us("Iowa", "America/Chicago"),
  KS: us("Kansas", "America/Chicago"),
  KY: us("Kentucky", "America/New_York"),
  LA: us("Louisiana", "America/Chicago"),
  ME: us("Maine", "America/New_York"),
  MD: us("Maryland", "America/New_York"),
  MA: us("Massachusetts", "America/New_York"),
  MI: us("Michigan", "America/Detroit"),
  MN: us("Minnesota", "America/Chicago"),
  MS: us("Mississippi", "America/Chicago"),
  MO: us("Missouri", "America/Chicago"),
  MT: us("Montana", "America/Denver"),
  NE: us("Nebraska", "America/Chicago"),
  NV: us("Nevada", "America/Los_Angeles"),
  NH: us("New Hampshire", "America/New_York"),
  NJ: us("New Jersey", "America/New_York"),
  NM: us("New Mexico", "America/Denver"),
  NY: us("New York", "America/New_York"),
  NC: us("North Carolina", "America/New_York"),
  ND: us("North Dakota", "America/Chicago"),
  OH: us("Ohio", "America/New_York"),
  OK: us("Oklahoma", "America/Chicago"),
  OR: us("Oregon", "America/Los_Angeles"),
  PA: us("Pennsylvania", "America/New_York"),
  RI: us("Rhode Island", "America/New_York"),
  SC: us("South Carolina", "America/New_York"),
  SD: us("South Dakota", "America/Chicago"),
  TN: us("Tennessee", "America/Chicago"),
  TX: us("Texas", "America/Chicago"),
  UT: us("Utah", "America/Denver"),
  VT: us("Vermont", "America/New_York"),
  VA: us("Virginia", "America/New_York"),
  WA: us("Washington", "America/Los_Angeles"),
  WV: us("West Virginia", "America/New_York"),
  WI: us("Wisconsin", "America/Chicago"),
  WY: us("Wyoming", "America/Denver"),
  AB: ca("Alberta", "America/Edmonton"),
  BC: ca("British Columbia", "America/Vancouver"),
  MB: ca("Manitoba", "America/Winnipeg"),
  NB: ca("New Brunswick", "America/Moncton"),
  NL: ca("Newfoundland and Labrador", "America/St_Johns"),
  NS: ca("Nova Scotia", "America/Halifax"),
  NT: ca("Northwest Territories", "America/Yellowknife"),
  NU: ca("Nunavut", "America/Iqaluit"),
  ON: ca("Ontario", "America/Toronto"),
  PE: ca("Prince Edward Island", "America/Halifax"),
  QC: ca("Quebec", "America/Toronto"),
  SK: ca("Saskatchewan", "America/Regina"),
  YT: ca("Yukon", "America/Whitehorse"),
};

const codesByName = new Map(
  Object.entries(REGIONS).map(([code, region]) => [
    region.name.toLowerCase(),
    code,
  ]),
);

/** Region code for "MN", "mn.", "Minnesota", or "British Columbia"; null when unknown. */
const resolveRegionCode = (value: string) => {
  const trimmed = value.trim().replace(/\.$/, "");
  const upper = trimmed.toUpperCase();
  if (upper in REGIONS) return upper;
  return codesByName.get(trimmed.toLowerCase()) ?? null;
};

/** Full name for a region code; unknown codes pass through unchanged. */
const getRegionName = (code: string) =>
  REGIONS[code.trim().toUpperCase()]?.name ?? code;

const isProvince = (code: string) =>
  REGIONS[code.trim().toUpperCase()]?.country === "CA";

const getRegionTimeZone = (code: string) =>
  REGIONS[code.trim().toUpperCase()]?.timeZone ?? null;

export { getRegionName, getRegionTimeZone, isProvince, resolveRegionCode };
