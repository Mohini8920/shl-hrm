import type { HolidaySeedEntry } from "./indian-holidays-dataset";

export interface StateOptionalHoliday {
  state: string;
  name: string;
  /** Fixed MM-DD or year-specific map (YYYY -> YYYY-MM-DD). Only verified dates are listed. */
  datesByYear: Partial<Record<number, string>>;
  isFixedAnnual: boolean;
  category: "festival" | "religious" | "optional";
  description: string;
}

/**
 * Curated optional regional holidays across Indian States and Union Territories.
 * Administrators can browse by state and optionally add them to the organization's
 * Supabase holiday calendar without imposing any single state as the global default.
 */
export const STATE_OPTIONAL_HOLIDAYS: StateOptionalHoliday[] = [
  {
    state: "Andhra Pradesh",
    name: "Ugadi",
    datesByYear: { 2026: "2026-03-19", 2027: "2027-04-07", 2028: "2028-03-27" },
    isFixedAnnual: false,
    category: "festival",
    description: "Telugu and Kannada New Year celebrated across Andhra Pradesh.",
  },
  {
    state: "Arunachal Pradesh",
    name: "Arunachal Pradesh Statehood Day",
    datesByYear: { 2026: "2026-02-20", 2027: "2027-02-20", 2028: "2028-02-20" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the attainment of statehood on February 20, 1987.",
  },
  {
    state: "Assam",
    name: "Bohag Bihu (Rongali Bihu)",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-14", 2028: "2028-04-14" },
    isFixedAnnual: true,
    category: "festival",
    description: "Assamese New Year and spring harvest celebration.",
  },
  {
    state: "Bihar",
    name: "Bihar Diwas",
    datesByYear: { 2026: "2026-03-22", 2027: "2027-03-22", 2028: "2028-03-22" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of the state of Bihar.",
  },
  {
    state: "Bihar",
    name: "Chhath Puja",
    datesByYear: { 2026: "2026-11-15", 2027: "2027-11-05", 2028: "2028-10-24" },
    isFixedAnnual: false,
    category: "religious",
    description: "Ancient Vedic festival dedicated to Surya Dev and Chhathi Maiya.",
  },
  {
    state: "Chhattisgarh",
    name: "Chhattisgarh Foundation Day",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of Chhattisgarh on November 1, 2000.",
  },
  {
    state: "Goa",
    name: "Goa Liberation Day",
    datesByYear: { 2026: "2026-12-19", 2027: "2027-12-19", 2028: "2028-12-19" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the liberation of Goa on December 19, 1961.",
  },
  {
    state: "Gujarat",
    name: "Gujarat Foundation Day",
    datesByYear: { 2026: "2026-05-01", 2027: "2027-05-01", 2028: "2028-05-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of Gujarat on May 1, 1960.",
  },
  {
    state: "Haryana",
    name: "Haryana Day",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of Haryana on November 1, 1966.",
  },
  {
    state: "Himachal Pradesh",
    name: "Himachal Day",
    datesByYear: { 2026: "2026-04-15", 2027: "2027-04-15", 2028: "2028-04-15" },
    isFixedAnnual: true,
    category: "optional",
    description: "Celebrates the creation of Himachal Pradesh on April 15, 1948.",
  },
  {
    state: "Jharkhand",
    name: "Jharkhand Foundation Day (Birsa Munda Jayanti)",
    datesByYear: { 2026: "2026-11-15", 2027: "2027-11-15", 2028: "2028-11-15" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of Jharkhand and honors tribal leader Birsa Munda.",
  },
  {
    state: "Karnataka",
    name: "Kannada Rajyotsava",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Karnataka Formation Day celebrated across the state on November 1.",
  },
  {
    state: "Karnataka",
    name: "Ugadi",
    datesByYear: { 2026: "2026-03-19", 2027: "2027-04-07", 2028: "2028-03-27" },
    isFixedAnnual: false,
    category: "festival",
    description: "Kannada New Year celebrated across Karnataka.",
  },
  {
    state: "Kerala",
    name: "Vishu",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-15", 2028: "2028-04-14" },
    isFixedAnnual: false,
    category: "festival",
    description: "Traditional Malayalam astronomical new year celebrated in Kerala.",
  },
  {
    state: "Kerala",
    name: "Kerala Piravi",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of the state of Kerala on November 1, 1956.",
  },
  {
    state: "Madhya Pradesh",
    name: "Madhya Pradesh Foundation Day",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Celebrates the formation of Madhya Pradesh on November 1, 1956.",
  },
  {
    state: "Maharashtra",
    name: "Maharashtra Day",
    datesByYear: { 2026: "2026-05-01", 2027: "2027-05-01", 2028: "2028-05-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of Maharashtra on May 1, 1960.",
  },
  {
    state: "Maharashtra",
    name: "Gudi Padwa",
    datesByYear: { 2026: "2026-03-19", 2027: "2027-04-07", 2028: "2028-03-27" },
    isFixedAnnual: false,
    category: "festival",
    description: "Traditional Marathi New Year celebrated on Chaitra Shukla Pratipada.",
  },
  {
    state: "Manipur",
    name: "Manipur Statehood Day",
    datesByYear: { 2026: "2026-01-21", 2027: "2027-01-21", 2028: "2028-01-21" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates Manipur attaining full statehood on January 21, 1972.",
  },
  {
    state: "Meghalaya",
    name: "Meghalaya Day",
    datesByYear: { 2026: "2026-01-21", 2027: "2027-01-21", 2028: "2028-01-21" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of Meghalaya on January 21, 1972.",
  },
  {
    state: "Mizoram",
    name: "Mizoram Statehood Day",
    datesByYear: { 2026: "2026-02-20", 2027: "2027-02-20", 2028: "2028-02-20" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates Mizoram statehood on February 20, 1987.",
  },
  {
    state: "Nagaland",
    name: "Nagaland Statehood Day",
    datesByYear: { 2026: "2026-12-01", 2027: "2027-12-01", 2028: "2028-12-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks Nagaland statehood and the opening of the Hornbill Festival.",
  },
  {
    state: "Odisha",
    name: "Utkal Diwas (Odisha Day)",
    datesByYear: { 2026: "2026-04-01", 2027: "2027-04-01", 2028: "2028-04-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of Odisha as a separate province on April 1, 1936.",
  },
  {
    state: "Punjab",
    name: "Guru Gobind Singh Jayanti",
    datesByYear: { 2026: "2026-01-15", 2027: "2027-01-15" },
    isFixedAnnual: false,
    category: "religious",
    description: "Prakash Purab of Sri Guru Gobind Singh Ji, optional regional observance.",
  },
  {
    state: "Rajasthan",
    name: "Rajasthan Day",
    datesByYear: { 2026: "2026-03-30", 2027: "2027-03-30", 2028: "2028-03-30" },
    isFixedAnnual: true,
    category: "optional",
    description: "Celebrates the formation of Rajasthan on March 30, 1949.",
  },
  {
    state: "Sikkim",
    name: "Sikkim State Day",
    datesByYear: { 2026: "2026-05-16", 2027: "2027-05-16", 2028: "2028-05-16" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates Sikkim becoming the 22nd state of India on May 16, 1975.",
  },
  {
    state: "Tamil Nadu",
    name: "Tamil New Year (Puthandu)",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-14", 2028: "2028-04-14" },
    isFixedAnnual: true,
    category: "festival",
    description: "Traditional Tamil New Year celebrated on the first day of Chithirai.",
  },
  {
    state: "Telangana",
    name: "Telangana Formation Day",
    datesByYear: { 2026: "2026-06-02", 2027: "2027-06-02", 2028: "2028-06-02" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of Telangana on June 2, 2014.",
  },
  {
    state: "Tripura",
    name: "Tripura Statehood Day",
    datesByYear: { 2026: "2026-01-21", 2027: "2027-01-21", 2028: "2028-01-21" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks Tripura attaining statehood on January 21, 1972.",
  },
  {
    state: "Uttar Pradesh",
    name: "Uttar Pradesh Diwas",
    datesByYear: { 2026: "2026-01-24", 2027: "2027-01-24", 2028: "2028-01-24" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the renaming of United Provinces to Uttar Pradesh on January 24, 1950.",
  },
  {
    state: "Uttarakhand",
    name: "Uttarakhand Foundation Day",
    datesByYear: { 2026: "2026-11-09", 2027: "2027-11-09", 2028: "2028-11-09" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the formation of Uttarakhand on November 9, 2000.",
  },
  {
    state: "West Bengal",
    name: "Poila Boishakh (Bengali New Year)",
    datesByYear: { 2026: "2026-04-15", 2027: "2027-04-15", 2028: "2028-04-14" },
    isFixedAnnual: false,
    category: "festival",
    description: "Traditional Bengali New Year celebrated across West Bengal and Tripura.",
  },
  {
    state: "West Bengal",
    name: "Rabindra Jayanti",
    datesByYear: { 2026: "2026-05-09", 2027: "2027-05-09", 2028: "2028-05-08" },
    isFixedAnnual: false,
    category: "optional",
    description: "Birth anniversary of Nobel laureate Rabindranath Tagore.",
  },
  {
    state: "Delhi",
    name: "Dr. B.R. Ambedkar Jayanti",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-14", 2028: "2028-04-14" },
    isFixedAnnual: true,
    category: "optional",
    description: "Birth anniversary of Dr. Bhimrao Ramji Ambedkar, architect of the Indian Constitution.",
  },
  {
    state: "Puducherry",
    name: "Puducherry Liberation Day",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Marks the de facto merger of Puducherry with the Indian Union on November 1, 1954.",
  },
  {
    state: "Chandigarh",
    name: "Dr. B.R. Ambedkar Jayanti",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-14", 2028: "2028-04-14" },
    isFixedAnnual: true,
    category: "optional",
    description: "Birth anniversary of Dr. B.R. Ambedkar.",
  },
  {
    state: "Jammu and Kashmir",
    name: "Maha Navami",
    datesByYear: { 2026: "2026-10-19", 2027: "2027-10-08", 2028: "2028-09-26" },
    isFixedAnnual: false,
    category: "religious",
    description: "Ninth day of Sharad Navratri observed as a regional holiday.",
  },
  {
    state: "Ladakh",
    name: "Ladakh UT Foundation Day",
    datesByYear: { 2026: "2026-10-31", 2027: "2027-10-31", 2028: "2028-10-31" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of the Union Territory of Ladakh on October 31, 2019.",
  },
  {
    state: "Andaman and Nicobar Islands",
    name: "Dr. B.R. Ambedkar Jayanti",
    datesByYear: { 2026: "2026-04-14", 2027: "2027-04-14", 2028: "2028-04-14" },
    isFixedAnnual: true,
    category: "optional",
    description: "Birth anniversary of Dr. B.R. Ambedkar.",
  },
  {
    state: "Dadra and Nagar Haveli and Daman and Diu",
    name: "Liberation Day (Daman & Diu)",
    datesByYear: { 2026: "2026-12-19", 2027: "2027-12-19", 2028: "2028-12-19" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the liberation of Daman and Diu on December 19, 1961.",
  },
  {
    state: "Lakshadweep",
    name: "Lakshadweep Formation Day",
    datesByYear: { 2026: "2026-11-01", 2027: "2027-11-01", 2028: "2028-11-01" },
    isFixedAnnual: true,
    category: "optional",
    description: "Commemorates the formation of the Union Territory of Lakshadweep on November 1, 1956.",
  },
];

export function getStateOptionalHolidaysForYear(
  state: string,
  year: number,
): HolidaySeedEntry[] {
  const entries: HolidaySeedEntry[] = [];
  for (const item of STATE_OPTIONAL_HOLIDAYS) {
    if (state !== "All India" && item.state !== state) continue;
    let date = item.datesByYear[year];
    if (!date && item.isFixedAnnual) {
      const sampleDate = Object.values(item.datesByYear)[0];
      if (sampleDate) {
        date = `${String(year).padStart(4, "0")}${sampleDate.slice(4)}`;
      }
    }
    if (!date) continue;
    entries.push({
      name: item.name,
      holiday_date: date,
      category: item.category,
      holiday_type: "regional",
      description: item.description,
      region: item.state,
      is_recurring: item.isFixedAnnual,
      is_half_day: false,
      is_official: false,
    });
  }
  return entries.sort((a, b) => a.holiday_date.localeCompare(b.holiday_date));
}
