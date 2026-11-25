/* CBSE Class 10 blueprint (80-mark theory papers).
   Unit weightage follows the CBSE curriculum; chapter splits within a unit are
   editorial estimates and can be tuned by admins in the Curriculum screen.
   Topic pyq = share of recent board papers where the topic was examined. */

type T = [name: string, importance: "core" | "important" | "supplementary", pyq: number];
type C = {
  name: string;
  unit: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  hours: number;
  topics: T[];
};
export type SubjectSeed = { code: string; name: string; shortName: string; colorSlot: number; chapters: C[] };

export const CURRICULUM: SubjectSeed[] = [
  {
    code: "MATH",
    name: "Mathematics",
    shortName: "Maths",
    colorSlot: 1,
    chapters: [
      { name: "Real Numbers", unit: "Number Systems", marks: 6, difficulty: "easy", hours: 6, topics: [["Fundamental Theorem of Arithmetic", "core", 0.9], ["HCF & LCM by prime factorisation", "core", 0.9], ["Proofs of irrationality", "important", 0.7]] },
      { name: "Polynomials", unit: "Algebra", marks: 4, difficulty: "easy", hours: 5, topics: [["Zeroes of a polynomial", "core", 0.8], ["Relation between zeroes and coefficients", "core", 0.9]] },
      { name: "Pair of Linear Equations in Two Variables", unit: "Algebra", marks: 6, difficulty: "medium", hours: 8, topics: [["Graphical method & consistency", "important", 0.6], ["Substitution & elimination", "core", 0.9], ["Word problems", "core", 0.8]] },
      { name: "Quadratic Equations", unit: "Algebra", marks: 6, difficulty: "medium", hours: 8, topics: [["Factorisation method", "core", 0.8], ["Quadratic formula", "core", 0.8], ["Nature of roots (discriminant)", "core", 0.9], ["Word problems", "important", 0.7]] },
      { name: "Arithmetic Progressions", unit: "Algebra", marks: 4, difficulty: "easy", hours: 6, topics: [["nth term", "core", 0.9], ["Sum of first n terms", "core", 0.9]] },
      { name: "Coordinate Geometry", unit: "Coordinate Geometry", marks: 6, difficulty: "medium", hours: 7, topics: [["Distance formula", "core", 0.9], ["Section formula", "core", 0.9], ["Midpoint & collinearity", "important", 0.6]] },
      { name: "Triangles", unit: "Geometry", marks: 9, difficulty: "hard", hours: 10, topics: [["Basic Proportionality Theorem", "core", 0.9], ["Criteria for similarity", "core", 0.8], ["Areas of similar triangles", "important", 0.5]] },
      { name: "Circles", unit: "Geometry", marks: 6, difficulty: "medium", hours: 6, topics: [["Tangent perpendicular to radius", "core", 0.9], ["Lengths of tangents from an external point", "core", 0.9]] },
      { name: "Introduction to Trigonometry", unit: "Trigonometry", marks: 7, difficulty: "medium", hours: 9, topics: [["Trigonometric ratios", "core", 0.9], ["Ratios of specific angles", "core", 0.8], ["Trigonometric identities", "core", 0.9]] },
      { name: "Some Applications of Trigonometry", unit: "Trigonometry", marks: 5, difficulty: "hard", hours: 6, topics: [["Heights and distances", "core", 0.9], ["Angles of elevation & depression", "core", 0.8]] },
      { name: "Areas Related to Circles", unit: "Mensuration", marks: 4, difficulty: "medium", hours: 5, topics: [["Area of sector & segment", "core", 0.9], ["Length of an arc", "important", 0.6]] },
      { name: "Surface Areas and Volumes", unit: "Mensuration", marks: 6, difficulty: "medium", hours: 7, topics: [["Combination of solids: surface area", "core", 0.9], ["Combination of solids: volume", "core", 0.8]] },
      { name: "Statistics", unit: "Statistics & Probability", marks: 6, difficulty: "easy", hours: 7, topics: [["Mean of grouped data", "core", 0.9], ["Mode of grouped data", "core", 0.8], ["Median of grouped data", "core", 0.8]] },
      { name: "Probability", unit: "Statistics & Probability", marks: 5, difficulty: "easy", hours: 4, topics: [["Classical probability", "core", 0.9], ["Cards, dice & coins", "core", 0.8]] },
    ],
  },
  {
    code: "SCI",
    name: "Science",
    shortName: "Science",
    colorSlot: 2,
    chapters: [
      { name: "Chemical Reactions and Equations", unit: "Chemical Substances", marks: 6, difficulty: "easy", hours: 5, topics: [["Balancing chemical equations", "core", 0.8], ["Types of chemical reactions", "core", 0.9], ["Oxidation & reduction", "important", 0.7]] },
      { name: "Acids, Bases and Salts", unit: "Chemical Substances", marks: 7, difficulty: "medium", hours: 7, topics: [["pH scale & indicators", "core", 0.9], ["Reactions of acids and bases", "core", 0.8], ["Important salts (baking soda, bleaching powder…)", "core", 0.8]] },
      { name: "Metals and Non-metals", unit: "Chemical Substances", marks: 6, difficulty: "medium", hours: 7, topics: [["Reactivity series", "core", 0.8], ["Ionic compounds", "important", 0.6], ["Extraction of metals & corrosion", "important", 0.7]] },
      { name: "Carbon and its Compounds", unit: "Chemical Substances", marks: 6, difficulty: "hard", hours: 8, topics: [["Covalent bonding", "core", 0.7], ["Homologous series & nomenclature", "core", 0.8], ["Ethanol & ethanoic acid", "important", 0.7], ["Soaps and detergents", "important", 0.6]] },
      { name: "Life Processes", unit: "World of Living", marks: 8, difficulty: "hard", hours: 10, topics: [["Nutrition", "core", 0.8], ["Respiration", "core", 0.8], ["Transportation", "core", 0.9], ["Excretion", "important", 0.7]] },
      { name: "Control and Coordination", unit: "World of Living", marks: 6, difficulty: "medium", hours: 7, topics: [["Nervous system & reflex arc", "core", 0.8], ["Plant hormones", "important", 0.7], ["Endocrine glands", "core", 0.8]] },
      { name: "How do Organisms Reproduce?", unit: "World of Living", marks: 6, difficulty: "medium", hours: 7, topics: [["Asexual reproduction", "important", 0.7], ["Sexual reproduction in flowering plants", "core", 0.8], ["Human reproductive system", "core", 0.7]] },
      { name: "Heredity", unit: "World of Living", marks: 5, difficulty: "hard", hours: 6, topics: [["Mendel's experiments", "core", 0.9], ["Sex determination", "important", 0.6]] },
      { name: "Light: Reflection and Refraction", unit: "Natural Phenomena", marks: 7, difficulty: "hard", hours: 10, topics: [["Spherical mirrors & ray diagrams", "core", 0.9], ["Mirror formula & magnification", "core", 0.9], ["Refraction & refractive index", "core", 0.8], ["Lens formula & power", "core", 0.9]] },
      { name: "The Human Eye and the Colourful World", unit: "Natural Phenomena", marks: 5, difficulty: "medium", hours: 5, topics: [["Defects of vision", "core", 0.9], ["Dispersion & scattering", "important", 0.7]] },
      { name: "Electricity", unit: "Effects of Current", marks: 7, difficulty: "hard", hours: 10, topics: [["Ohm's law", "core", 0.9], ["Resistors in series & parallel", "core", 0.9], ["Heating effect & power", "core", 0.8]] },
      { name: "Magnetic Effects of Electric Current", unit: "Effects of Current", marks: 6, difficulty: "medium", hours: 6, topics: [["Field lines & right-hand rule", "core", 0.8], ["Force on a conductor (Fleming's LHR)", "important", 0.7], ["Domestic circuits", "important", 0.6]] },
      { name: "Our Environment", unit: "Natural Resources", marks: 5, difficulty: "easy", hours: 3, topics: [["Food chains & trophic levels", "core", 0.9], ["Ozone depletion & waste management", "important", 0.6]] },
    ],
  },
  {
    code: "SST",
    name: "Social Science",
    shortName: "SST",
    colorSlot: 3,
    chapters: [
      { name: "The Rise of Nationalism in Europe", unit: "History", marks: 4, difficulty: "medium", hours: 6, topics: [["French Revolution & nation", "core", 0.8], ["Unification of Germany & Italy", "core", 0.8], ["Visualising the nation", "supplementary", 0.4]] },
      { name: "Nationalism in India", unit: "History", marks: 6, difficulty: "medium", hours: 7, topics: [["Non-Cooperation Movement", "core", 0.9], ["Civil Disobedience Movement", "core", 0.9], ["Sense of collective belonging", "important", 0.6]] },
      { name: "The Making of a Global World", unit: "History", marks: 4, difficulty: "hard", hours: 6, topics: [["Silk routes & food travels", "important", 0.5], ["The inter-war economy", "core", 0.7], ["Bretton Woods", "important", 0.6]] },
      { name: "The Age of Industrialisation", unit: "History", marks: 3, difficulty: "medium", hours: 5, topics: [["Proto-industrialisation", "core", 0.7], ["Industrialisation in the colonies", "important", 0.6]] },
      { name: "Print Culture and the Modern World", unit: "History", marks: 3, difficulty: "easy", hours: 4, topics: [["Print revolution in Europe", "important", 0.6], ["Print in India", "core", 0.7]] },
      { name: "Resources and Development", unit: "Geography", marks: 4, difficulty: "easy", hours: 4, topics: [["Resource planning", "core", 0.8], ["Soil types & conservation", "core", 0.8]] },
      { name: "Forest and Wildlife Resources", unit: "Geography", marks: 2, difficulty: "easy", hours: 2, topics: [["Conservation of forests & wildlife", "important", 0.6]] },
      { name: "Water Resources", unit: "Geography", marks: 2, difficulty: "easy", hours: 3, topics: [["Multipurpose river projects", "core", 0.7], ["Rainwater harvesting", "important", 0.6]] },
      { name: "Agriculture", unit: "Geography", marks: 4, difficulty: "medium", hours: 5, topics: [["Types of farming", "core", 0.8], ["Cropping seasons & major crops", "core", 0.8]] },
      { name: "Minerals and Energy Resources", unit: "Geography", marks: 3, difficulty: "medium", hours: 4, topics: [["Mode of occurrence of minerals", "important", 0.6], ["Conventional & non-conventional energy", "core", 0.8]] },
      { name: "Manufacturing Industries", unit: "Geography", marks: 3, difficulty: "medium", hours: 4, topics: [["Classification of industries", "core", 0.7], ["Industrial pollution", "important", 0.6]] },
      { name: "Lifelines of National Economy", unit: "Geography", marks: 2, difficulty: "easy", hours: 3, topics: [["Transport & communication", "important", 0.6], ["International trade", "important", 0.5]] },
      { name: "Power-sharing", unit: "Political Science", marks: 4, difficulty: "easy", hours: 4, topics: [["Belgium & Sri Lanka case studies", "core", 0.9], ["Forms of power-sharing", "core", 0.8]] },
      { name: "Federalism", unit: "Political Science", marks: 5, difficulty: "medium", hours: 5, topics: [["Features of federalism", "core", 0.9], ["Decentralisation in India", "core", 0.8]] },
      { name: "Gender, Religion and Caste", unit: "Political Science", marks: 4, difficulty: "easy", hours: 4, topics: [["Gender & politics", "core", 0.7], ["Communalism & secular state", "core", 0.7]] },
      { name: "Political Parties", unit: "Political Science", marks: 4, difficulty: "easy", hours: 4, topics: [["Functions of political parties", "core", 0.8], ["Challenges to political parties", "important", 0.7]] },
      { name: "Outcomes of Democracy", unit: "Political Science", marks: 3, difficulty: "easy", hours: 3, topics: [["Accountable & legitimate government", "core", 0.7]] },
      { name: "Development", unit: "Economics", marks: 4, difficulty: "easy", hours: 4, topics: [["Income & other goals", "core", 0.7], ["Per capita income & HDI", "core", 0.8]] },
      { name: "Sectors of the Indian Economy", unit: "Economics", marks: 6, difficulty: "medium", hours: 6, topics: [["Primary, secondary & tertiary sectors", "core", 0.9], ["Organised vs unorganised sector", "core", 0.8], ["Public vs private sector", "important", 0.6]] },
      { name: "Money and Credit", unit: "Economics", marks: 5, difficulty: "medium", hours: 5, topics: [["Double coincidence of wants", "core", 0.7], ["Formal vs informal credit", "core", 0.9], ["Self-help groups", "important", 0.6]] },
      { name: "Globalisation and the Indian Economy", unit: "Economics", marks: 5, difficulty: "medium", hours: 5, topics: [["MNCs & foreign trade", "core", 0.8], ["Liberalisation & WTO", "important", 0.7]] },
    ],
  },
  {
    code: "ENG",
    name: "English Language & Literature",
    shortName: "English",
    colorSlot: 4,
    chapters: [
      { name: "Reading: Discursive & Case-based Passages", unit: "Reading", marks: 20, difficulty: "medium", hours: 10, topics: [["Inference & interpretation", "core", 1], ["Vocabulary in context", "core", 0.9], ["Data/case-based passage", "core", 0.9]] },
      { name: "Grammar", unit: "Writing & Grammar", marks: 10, difficulty: "easy", hours: 6, topics: [["Tenses & modals", "core", 0.9], ["Subject–verb agreement", "core", 0.8], ["Reported speech", "core", 0.8], ["Determiners", "important", 0.6]] },
      { name: "Writing: Letter & Analytical Paragraph", unit: "Writing & Grammar", marks: 10, difficulty: "medium", hours: 8, topics: [["Formal letter format", "core", 1], ["Analytical paragraph from data", "core", 1]] },
      { name: "First Flight: Prose", unit: "Literature", marks: 15, difficulty: "medium", hours: 12, topics: [["A Letter to God / Nelson Mandela", "important", 0.7], ["Two Stories about Flying / Anne Frank", "important", 0.7], ["Glimpses of India / Mijbil the Otter", "important", 0.6], ["Madam Rides the Bus / The Sermon at Benares", "important", 0.6]] },
      { name: "First Flight: Poetry", unit: "Literature", marks: 10, difficulty: "medium", hours: 8, topics: [["Poetic devices", "core", 0.9], ["Extract-based questions", "core", 0.9]] },
      { name: "Footprints without Feet", unit: "Literature", marks: 15, difficulty: "easy", hours: 10, topics: [["Character sketches", "core", 0.8], ["Theme-based long answers", "core", 0.8]] },
    ],
  },
  {
    code: "HIN",
    name: "Hindi (Course B)",
    shortName: "Hindi",
    colorSlot: 5,
    chapters: [
      { name: "अपठित गद्यांश व पद्यांश (Unseen passages)", unit: "पठन", marks: 14, difficulty: "medium", hours: 8, topics: [["गद्यांश बोध", "core", 1], ["पद्यांश बोध", "core", 0.9]] },
      { name: "व्याकरण (Grammar)", unit: "व्याकरण", marks: 16, difficulty: "medium", hours: 10, topics: [["पदबंध", "core", 0.8], ["रचना के आधार पर वाक्य भेद", "core", 0.9], ["समास", "core", 0.8], ["मुहावरे", "core", 0.9]] },
      { name: "स्पर्श व संचयन (Textbooks)", unit: "पाठ्यपुस्तक", marks: 30, difficulty: "medium", hours: 16, topics: [["गद्य खंड", "core", 0.9], ["काव्य खंड", "core", 0.9], ["पूरक पाठ्यपुस्तक", "important", 0.7]] },
      { name: "लेखन (Writing)", unit: "लेखन", marks: 20, difficulty: "medium", hours: 10, topics: [["अनुच्छेद लेखन", "core", 1], ["पत्र / ईमेल लेखन", "core", 1], ["विज्ञापन / संदेश लेखन", "important", 0.8]] },
    ],
  },
];
