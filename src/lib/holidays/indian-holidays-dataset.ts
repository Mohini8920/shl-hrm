import type { HolidayCategory, HolidayPolicyType } from "./types";

export interface HolidaySeedEntry {
  name: string;
  holiday_date: string; // YYYY-MM-DD (verified year-specific date)
  category: HolidayCategory;
  holiday_type: HolidayPolicyType;
  description: string;
  region: string;
  /** True ONLY for fixed Gregorian dates (Republic Day, Independence Day, Gandhi Jayanti, Christmas). Movable festivals ALWAYS remain false with verified year-wise dates. */
  is_recurring: boolean;
  is_half_day: boolean;
  is_official: boolean;
}

/**
 * Fixed-date Pan-India Annual Holidays (projected automatically across all years >= anchor year).
 */
export const INDIA_FIXED_ANNUAL_HOLIDAYS: HolidaySeedEntry[] = [
  {
    name: "Republic Day",
    holiday_date: "2026-01-26",
    category: "national",
    holiday_type: "national_gazetted",
    description:
      "Commemorates the adoption of the Constitution of India on January 26, 1950. Mandatory national public holiday across India.",
    region: "All India",
    is_recurring: true,
    is_half_day: false,
    is_official: true,
  },
  {
    name: "Independence Day",
    holiday_date: "2026-08-15",
    category: "national",
    holiday_type: "national_gazetted",
    description:
      "Celebrates India's independence on August 15, 1947. Mandatory national public holiday across India.",
    region: "All India",
    is_recurring: true,
    is_half_day: false,
    is_official: true,
  },
  {
    name: "Gandhi Jayanti",
    holiday_date: "2026-10-02",
    category: "national",
    holiday_type: "national_gazetted",
    description:
      "Birth anniversary of Mahatma Gandhi. Mandatory national public holiday observed across India.",
    region: "All India",
    is_recurring: true,
    is_half_day: false,
    is_official: true,
  },
  {
    name: "Christmas",
    holiday_date: "2026-12-25",
    category: "festival",
    holiday_type: "national_gazetted",
    description:
      "Gazetted public holiday celebrating Christmas across India.",
    region: "All India",
    is_recurring: true,
    is_half_day: false,
    is_official: true,
  },
];

/**
 * Year-wise verified dates for all major movable Indian festivals & observances (2026–2028).
 * Clearly distinguishes gazetted public holidays from restricted/optional and regional observances.
 * Islamic dates note moon-sighting variation.
 */
export const INDIA_YEAR_WISE_FESTIVALS: Record<number, HolidaySeedEntry[]> = {
  2026: [
    {
      name: "Lohri",
      holiday_date: "2026-01-13",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Winter harvest festival celebrated with bonfires and folk traditions across northern India. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Makar Sankranti",
      holiday_date: "2026-01-14",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Solar harvest festival marking Uttarayan (sun's transition into Capricorn). Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Pongal",
      holiday_date: "2026-01-14",
      category: "festival",
      holiday_type: "regional",
      description:
        "Major South Indian harvest festival celebrated primarily in Tamil Nadu and Puducherry. Regional / optional holiday.",
      region: "Tamil Nadu",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Basant Panchami",
      holiday_date: "2026-01-23",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Marks the arrival of spring and honors Goddess Saraswati. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Maha Shivratri",
      holiday_date: "2026-02-15",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Sacred night honoring Lord Shiva, observed across India. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Holi",
      holiday_date: "2026-03-04",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of colors celebrating spring and unity. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Eid-ul-Fitr",
      holiday_date: "2026-03-21",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Marks the end of Ramadan. Gazetted holiday; exact date may vary by a day subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Ram Navami",
      holiday_date: "2026-03-26",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Rama on the ninth day of Chaitra Navratri. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Mahavir Jayanti",
      holiday_date: "2026-03-31",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Birth anniversary of Lord Mahavira, the 24th Jain Tirthankara. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Good Friday",
      holiday_date: "2026-04-03",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Solemn Christian observance commemorating the crucifixion of Jesus Christ. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Easter",
      holiday_date: "2026-04-05",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Easter Sunday celebrating the resurrection of Jesus Christ. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Baisakhi",
      holiday_date: "2026-04-14",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Spring harvest festival and solar new year observed across several Indian states (also Vishu / Puthandu / Bohag Bihu). Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Buddha Purnima",
      holiday_date: "2026-05-01",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Commemorates the birth, enlightenment, and Mahaparinirvana of Gautama Buddha. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Eid-ul-Adha",
      holiday_date: "2026-05-28",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Festival of Sacrifice (Bakrid). Gazetted holiday; exact date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Muharram",
      holiday_date: "2026-06-26",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Day of Ashura observed during the Islamic month of Muharram. Gazetted holiday; subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Onam",
      holiday_date: "2026-08-26",
      category: "festival",
      holiday_type: "regional",
      description:
        "Thiruvonam, the main day of Kerala's annual harvest festival celebrating King Mahabali. Regional / optional holiday.",
      region: "Kerala",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Raksha Bandhan",
      holiday_date: "2026-08-28",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Traditional festival celebrating the bond between siblings. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Janmashtami",
      holiday_date: "2026-09-04",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Krishna. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Ganesh Chaturthi",
      holiday_date: "2026-09-14",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Festival honoring Lord Ganesha; major state public holiday in Maharashtra, Karnataka, Goa, and Telangana, and optional elsewhere.",
      region: "Maharashtra",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Navratri",
      holiday_date: "2026-10-11",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Opening day (Ghatasthapana) of Sharad Navratri, nine nights celebrating Goddess Durga. Optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Dussehra",
      holiday_date: "2026-10-20",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Vijayadashami celebrating the triumph of good over evil. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Diwali",
      holiday_date: "2026-11-08",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of Lights (Deepavali) celebrated across India. Gazetted public holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Bhai Dooj",
      holiday_date: "2026-11-11",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Concluding celebration of the five-day Diwali festival honoring siblings. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Guru Nanak Jayanti",
      holiday_date: "2026-11-24",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Prakash Purab celebrating the birth anniversary of Sri Guru Nanak Dev Ji. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
  ],
  2027: [
    {
      name: "Lohri",
      holiday_date: "2027-01-14",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Winter harvest festival celebrated with bonfires across northern India. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Makar Sankranti",
      holiday_date: "2027-01-15",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Solar harvest festival marking Uttarayan. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Pongal",
      holiday_date: "2027-01-15",
      category: "festival",
      holiday_type: "regional",
      description:
        "South Indian harvest festival celebrated primarily in Tamil Nadu and Puducherry. Regional / optional holiday.",
      region: "Tamil Nadu",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Basant Panchami",
      holiday_date: "2027-02-11",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Marks the arrival of spring and honors Goddess Saraswati. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Maha Shivratri",
      holiday_date: "2027-03-06",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Sacred night honoring Lord Shiva. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Eid-ul-Fitr",
      holiday_date: "2027-03-10",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Marks the end of Ramadan. Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Holi",
      holiday_date: "2027-03-22",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of colors celebrating spring and unity. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Good Friday",
      holiday_date: "2027-03-26",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Solemn Christian observance commemorating the crucifixion of Jesus Christ. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Easter",
      holiday_date: "2027-03-28",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Easter Sunday celebrating the resurrection of Jesus Christ. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Baisakhi",
      holiday_date: "2027-04-14",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Spring harvest festival and solar new year observed across India. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Ram Navami",
      holiday_date: "2027-04-15",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Rama. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Mahavir Jayanti",
      holiday_date: "2027-04-19",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Birth anniversary of Lord Mahavira. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Eid-ul-Adha",
      holiday_date: "2027-05-17",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Festival of Sacrifice (Bakrid). Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Buddha Purnima",
      holiday_date: "2027-05-20",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Commemorates the birth and enlightenment of Gautama Buddha. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Muharram",
      holiday_date: "2027-06-16",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Day of Ashura observed during Muharram. Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Raksha Bandhan",
      holiday_date: "2027-08-17",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Traditional festival celebrating the bond between siblings. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Janmashtami",
      holiday_date: "2027-08-25",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Krishna. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Ganesh Chaturthi",
      holiday_date: "2027-09-04",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Festival honoring Lord Ganesha. State public holiday in Maharashtra and several states; optional elsewhere.",
      region: "Maharashtra",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Onam",
      holiday_date: "2027-09-12",
      category: "festival",
      holiday_type: "regional",
      description:
        "Thiruvonam, Kerala's annual harvest celebration. Regional / optional holiday.",
      region: "Kerala",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Navratri",
      holiday_date: "2027-09-30",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Opening day (Ghatasthapana) of Sharad Navratri. Optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Dussehra",
      holiday_date: "2027-10-09",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Vijayadashami celebrating the triumph of good over evil. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Diwali",
      holiday_date: "2027-10-29",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of Lights (Deepavali) celebrated across India. Gazetted public holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Bhai Dooj",
      holiday_date: "2027-10-31",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Sibling celebration following Diwali. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Guru Nanak Jayanti",
      holiday_date: "2027-11-14",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Prakash Purab celebrating the birth anniversary of Sri Guru Nanak Dev Ji. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
  ],
  2028: [
    {
      name: "Lohri",
      holiday_date: "2028-01-14",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Winter harvest festival celebrated with bonfires across northern India. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Makar Sankranti",
      holiday_date: "2028-01-15",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Solar harvest festival marking Uttarayan. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Pongal",
      holiday_date: "2028-01-15",
      category: "festival",
      holiday_type: "regional",
      description:
        "Major South Indian harvest festival celebrated primarily in Tamil Nadu and Puducherry. Regional / optional holiday.",
      region: "Tamil Nadu",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Basant Panchami",
      holiday_date: "2028-01-31",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Marks the arrival of spring and honors Goddess Saraswati. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Maha Shivratri",
      holiday_date: "2028-02-23",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Sacred night honoring Lord Shiva. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Eid-ul-Fitr",
      holiday_date: "2028-02-27",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Marks the end of Ramadan. Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Holi",
      holiday_date: "2028-03-11",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of colors celebrating spring and unity. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Ram Navami",
      holiday_date: "2028-04-03",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Rama. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Mahavir Jayanti",
      holiday_date: "2028-04-07",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Birth anniversary of Lord Mahavira. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Baisakhi",
      holiday_date: "2028-04-13",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Spring harvest festival and solar new year observed across India. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Good Friday",
      holiday_date: "2028-04-14",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Solemn Christian observance commemorating the crucifixion of Jesus Christ. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Easter",
      holiday_date: "2028-04-16",
      category: "religious",
      holiday_type: "restricted_optional",
      description:
        "Easter Sunday celebrating the resurrection of Jesus Christ. Restricted / optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Eid-ul-Adha",
      holiday_date: "2028-05-06",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Festival of Sacrifice (Bakrid). Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Buddha Purnima",
      holiday_date: "2028-05-08",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Commemorates the birth and enlightenment of Gautama Buddha. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Muharram",
      holiday_date: "2028-06-04",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Day of Ashura observed during Muharram. Gazetted holiday; tentative date subject to moon sighting.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Raksha Bandhan",
      holiday_date: "2028-08-05",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Traditional festival celebrating the bond between siblings. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Janmashtami",
      holiday_date: "2028-08-13",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Celebrates the birth of Lord Krishna. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Ganesh Chaturthi",
      holiday_date: "2028-08-23",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Festival honoring Lord Ganesha. State public holiday in Maharashtra and several states; optional elsewhere.",
      region: "Maharashtra",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Onam",
      holiday_date: "2028-09-01",
      category: "festival",
      holiday_type: "regional",
      description:
        "Thiruvonam, Kerala's annual harvest festival. Regional / optional holiday.",
      region: "Kerala",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Navratri",
      holiday_date: "2028-09-19",
      category: "festival",
      holiday_type: "restricted_optional",
      description:
        "Opening day (Ghatasthapana) of Sharad Navratri. Optional observance.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Dussehra",
      holiday_date: "2028-09-27",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Vijayadashami celebrating the triumph of good over evil. Gazetted holiday across India.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Diwali",
      holiday_date: "2028-10-17",
      category: "festival",
      holiday_type: "national_gazetted",
      description:
        "Festival of Lights (Deepavali) celebrated across India. Gazetted public holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
    {
      name: "Bhai Dooj",
      holiday_date: "2028-10-19",
      category: "optional",
      holiday_type: "restricted_optional",
      description:
        "Sibling celebration following Diwali. Restricted / optional holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: false,
    },
    {
      name: "Guru Nanak Jayanti",
      holiday_date: "2028-11-02",
      category: "religious",
      holiday_type: "national_gazetted",
      description:
        "Prakash Purab celebrating the birth anniversary of Sri Guru Nanak Dev Ji. Gazetted holiday.",
      region: "All India",
      is_recurring: false,
      is_half_day: false,
      is_official: true,
    },
  ],
};

export const SUPPORTED_DATASET_YEARS = [2026, 2027, 2028] as const;

export function isSupportedDatasetYear(year: number): boolean {
  return Object.prototype.hasOwnProperty.call(INDIA_YEAR_WISE_FESTIVALS, year);
}

export function getIndiaHolidaySeedEntries(years: number[]): HolidaySeedEntry[] {
  const entries: HolidaySeedEntry[] = [...INDIA_FIXED_ANNUAL_HOLIDAYS];
  for (const year of years) {
    const yearly = INDIA_YEAR_WISE_FESTIVALS[year];
    if (yearly) {
      entries.push(...yearly);
    }
  }
  return entries;
}
