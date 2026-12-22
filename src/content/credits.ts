export type ImageCredit = {
  id: string;
  label: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  illustrative?: boolean;
};

export const imageCreditsCopy = {
  toggleLabel: "Photo credits",
  intro: "Landscape photographs via Wikimedia Commons under Creative Commons licences. Programme photos are illustrative and do not depict Leaders Eco Tours camps.",
  illustrativeTag: "Illustrative"
} as const;

export const imageCredits: ImageCredit[] = [
  {
    id: "hero",
    label: "Hero ridge, Shangarh",
    author: "Sahil Bajaj",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ascension_(183944937).jpeg"
  },
  {
    id: "contact",
    label: "Contact sunset, Panchgani Table Land",
    author: "Rangan Datta Wiki",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Table_Land_7.jpg"
  },
  {
    id: "manali",
    label: "Manali (Solang Valley)",
    author: "Chinchu.c",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Himalayas_as_seen_from_Solang.jpg"
  },
  {
    id: "dharamshala",
    label: "Dharamshala (Triund)",
    author: "Narinder Kumar",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_green_carpet_on_the_top_of_triund.jpg"
  },
  {
    id: "shimla",
    label: "Shimla",
    author: "Slyronit",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hills_of_Shimla_in_the_morning.jpg"
  },
  {
    id: "mount-abu",
    label: "Mount Abu (Nakki Lake)",
    author: "Harshil s mehta",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mount_Abu%27s_Nakki_Lake_during_Sunset.jpg"
  },
  {
    id: "panchgani",
    label: "Panchgani",
    author: "Abheek Mehta",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Panoramic_view_of_the_Western_Ghats.jpg"
  },
  {
    id: "koyna",
    label: "Koyna",
    author: "Witchemx",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Koyna_riverbanks.jpg"
  },
  {
    id: "pawankhind",
    label: "Pawankhind",
    author: "Ankur P",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pawan_khind_(2065411349).jpg"
  },
  {
    id: "programme-summer",
    label: "Summer camps",
    author: "Davidvraju",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Davidraju_Himachal_Pradesh_(29).jpg",
    illustrative: true
  },
  {
    id: "programme-adventure",
    label: "Adventure camps",
    author: "Riana.sujan",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Trail_to_Tranquility.jpg",
    illustrative: true
  },
  {
    id: "programme-wildlife",
    label: "Wildlife and nature camps",
    author: "Dinesh Valke",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:..._along_Kas_Waghali_Road_(50705169776).jpg",
    illustrative: true
  },
  {
    id: "programme-school",
    label: "School educational trips",
    author: "Vhgb",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Fort_wall,Pratapgad.jpg",
    illustrative: true
  },
  {
    id: "programme-leadership",
    label: "Leadership camps",
    author: "Ashish Gupta",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_scenic_view_of_Sangla_valley_Kamru_fort_forests_in_Himachal_India_2015.jpg",
    illustrative: true
  }
];
