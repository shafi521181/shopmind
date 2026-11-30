/**
 * DEVELOPMENT FIXTURE — simplified Bangladesh address hierarchy for checkout UI.
 * Not a live postal authority dataset.
 */
export type BdLocationTree = {
  division: string;
  districts: { name: string; areas: string[] }[];
};

export const bangladeshLocations: BdLocationTree[] = [
  {
    division: "Dhaka",
    districts: [
      {
        name: "Dhaka",
        areas: ["Gulshan", "Banani", "Dhanmondi", "Mirpur", "Motijheel", "Uttara"],
      },
      {
        name: "Gazipur",
        areas: ["Tongi", "Joydebpur", "Konabari"],
      },
      {
        name: "Narayanganj",
        areas: ["Narayanganj Sadar", "Fatullah"],
      },
    ],
  },
  {
    division: "Chattogram",
    districts: [
      {
        name: "Chattogram",
        areas: ["Agrabad", "Panchlaish", "Halishahar"],
      },
      {
        name: "Cox's Bazar",
        areas: ["Cox's Bazar Sadar", "Teknaf"],
      },
    ],
  },
  {
    division: "Rajshahi",
    districts: [
      {
        name: "Rajshahi",
        areas: ["Boalia", "Motihar"],
      },
      {
        name: "Bogura",
        areas: ["Bogura Sadar", "Sherpur"],
      },
    ],
  },
  {
    division: "Khulna",
    districts: [
      {
        name: "Khulna",
        areas: ["Sonadanga", "Khalishpur"],
      },
    ],
  },
  {
    division: "Sylhet",
    districts: [
      {
        name: "Sylhet",
        areas: ["Zindabazar", "Amberkhana"],
      },
    ],
  },
];

export function districtsFor(division: string) {
  return bangladeshLocations.find((d) => d.division === division)?.districts ?? [];
}

export function areasFor(division: string, district: string) {
  return (
    districtsFor(division).find((d) => d.name === district)?.areas ?? []
  );
}
