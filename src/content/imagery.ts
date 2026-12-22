export type ImageContent = { src: string; alt: string; subject: string; illustrative?: boolean };

export const heroImage: ImageContent = {
  src: "/photos/hero-background.jpg",
  alt: "Warm sunlit Himalayan ridge rising above misty blue valleys in Shangarh, Himachal Pradesh",
  subject: "Mountain or Sahyadri landscape with open sky"
};

export const contactImage: ImageContent = {
  src: "/photos/contact-backdrop.jpg",
  alt: "Amber sunset over the Western Ghats ridge seen from Table Land, Panchgani",
  subject: "Warm dusk landscape for the closing contact scene"
};

// Replace any src and alt with approved Leaders Eco Tours photography. An empty src shows the SVG terrain placeholder.
export const destinationImages: Record<string, ImageContent> = {
  "Manali": {
    src: "/photos/destination-manali.jpg",
    alt: "Snow-dusted Himalayan peaks and drifting mist above pine slopes from Solang Valley near Manali",
    subject: "Manali, Himachal Pradesh"
  },
  "Dharamshala": {
    src: "/photos/destination-dharamshala.jpg",
    alt: "Green alpine meadow and wooded ridges at Triund above Dharamshala",
    subject: "Dharamshala, Himachal Pradesh"
  },
  "Shimla": {
    src: "/photos/destination-shimla.jpg",
    alt: "Hillside homes and cedar forests across the ridges of Shimla under morning clouds",
    subject: "Shimla, Himachal Pradesh"
  },
  "Mount Abu": {
    src: "/photos/destination-mount-abu.jpg",
    alt: "Golden sunset reflected across Nakki Lake and surrounding hills in Mount Abu",
    subject: "Mount Abu, Rajasthan"
  },
  "Panchgani": {
    src: "/photos/destination-panchgani.jpg",
    alt: "Layered green valleys of the Western Ghats near Panchgani under monsoon clouds",
    subject: "Panchgani, Maharashtra"
  },
  "Koyna": {
    src: "/photos/destination-koyna.jpg",
    alt: "Sunlit forested riverbank reflected in calm water at Koynanagar, Koyna",
    subject: "Koyna, Maharashtra"
  },
  "Pawankhind": {
    src: "/photos/destination-pawankhind.jpg",
    alt: "Sunlight filtering through forest canopy into the rocky historic pass of Pavan Khind",
    subject: "Pawankhind, Maharashtra"
  }
};

// Illustrative Indian outdoor landscapes with no identifiable people. Do not depict Leaders Eco Tours camps.
export const programmeImages: Record<string, ImageContent> = {
  "Summer camps": {
    src: "/photos/programme-summer.jpg",
    alt: "Illustrative sunlit mountain meadow and flowering tree facing snow peaks in Himachal Pradesh",
    subject: "Illustrative landscape for Summer camps",
    illustrative: true
  },
  "Adventure camps": {
    src: "/photos/programme-adventure.jpg",
    alt: "Illustrative high-altitude mountain trail curving toward distant Himalayan peaks",
    subject: "Illustrative landscape for Adventure camps",
    illustrative: true
  },
  "Wildlife and nature camps": {
    src: "/photos/programme-wildlife.jpg",
    alt: "Illustrative forest trail overlooking hills and a quiet lake in the Western Ghats",
    subject: "Illustrative landscape for Wildlife and nature camps",
    illustrative: true
  },
  "School educational trips": {
    src: "/photos/programme-school.jpg",
    alt: "Illustrative stone ramparts of a historic Sahyadri hill fort above forested slopes",
    subject: "Illustrative landscape for School educational trips",
    illustrative: true
  },
  "Leadership and personality development camps": {
    src: "/photos/programme-leadership.jpg",
    alt: "Illustrative misty mountain valley surrounded by dense Himalayan forests",
    subject: "Illustrative landscape for Leadership and personality development camps",
    illustrative: true
  }
};

export function destinationImage(name: string): ImageContent {
  return destinationImages[name] ?? { src: "", alt: name, subject: name };
}

export function programmeImage(name: string): ImageContent {
  return programmeImages[name] ?? { src: "", alt: name, subject: name };
}
