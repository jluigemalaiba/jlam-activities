(function initializeSeasonEngine(scope) {
  "use strict";
  const FORMATS = {
    premiere: [
      "Normal Premiere",
      "Normal Premiere (Non-Elimination)",
      "Double Premiere",
      "Double Premiere (Non-Elimination)",
    ],
    season: ["Regular", "Lipsync For Your Legacy", "All Winners"],
    returning: ["None", "Choose who returns", "LaLaPaRuZa", "Remaining Queens Vote"],
    finale: ["Top 4", "Top 3"],
    doubleShantay: ["None", "Double Shantay"],
    doubleSashay: ["None", "Double Sashay"],
  };
  const RETURN_LALAPARUZA_TITLE = "LaLaPaRuZa: The Last Bira!";
  function optionAllowed(season, key, value, castSize) {
    if (!FORMATS[key]?.includes(value)) return false;
    if (season === "All Winners" && key === "premiere" && value.includes("Non-Elimination"))
      return false;
    if (
      key === "returning" &&
      value !== "None" &&
      (season === "All Winners" || (Number.isInteger(castSize) && (castSize < 8 || castSize > 20)))
    )
      return false;
    if (season !== "Regular" && ["doubleShantay", "doubleSashay"].includes(key) && value !== "None")
      return false;
    return true;
  }
  function normalizeOptions(options = {}, castSize) {
    const normalized = Object.fromEntries(
      Object.entries(FORMATS).map(([key, values]) => [
        key,
        values.includes(options?.[key]) ? options[key] : values[0],
      ]),
    );
    if (normalized.season === "All Winners") {
      normalized.premiere = normalized.premiere.replace(" (Non-Elimination)", "");
      normalized.returning = "None";
    }
    if (!optionAllowed(normalized.season, "returning", normalized.returning, castSize))
      normalized.returning = "None";
    if (normalized.season !== "Regular") {
      normalized.doubleShantay = "None";
      normalized.doubleSashay = "None";
    }
    return normalized;
  }
  const PPE = { WIN: 5, TOP2: 4.5, HIGH: 4, SAFE: 3, LOW: 2, BTM2: 1, ELIM: 0 };
  const RELATIONSHIPS = [
    { id: "showmance", label: "Showmance", short: "Show", score: 90, min: 75 },
    { id: "friend", label: "Friend", short: "Frnd", score: 55, min: 40 },
    { id: "ally", label: "Ally", short: "Ally", score: 25, min: 15 },
    { id: "neutral", label: "Neutral", short: "--", score: 0, min: -14 },
    { id: "tense", label: "Tense", short: "Tense", score: -30, min: -44 },
    { id: "enemy", label: "Enemy", short: "Enemy", score: -65, min: -100 },
  ];
  const SONGS = [
    ["Tala", "Sarah Geronimo", "6C6F2oA7cmZKqq26FPGl0J", "PH S1 E1"],
    ["I'm Feeling Sexy Tonight", "Chona Cruz", "5P4yRSlEXCzWSBHJzjE1Zq", "PH S1 E2"],
    ["Glamazon", "RuPaul", "31Ugwrt7tEmrWUImVdx8Lp", "PH S1 E3"],
    ["Shine", "Regine Velasquez", "4zlehmTtbHMeT2XNPxtJwr", "PH S1 E4"],
    ["Ate Sandali", "Maris Racal", "4j1FZK4CwYAux7Aq2PjVtU", "PH S1 E5"],
    ["Amakabogera", "Maymay Entrata", "0s3blMulBSWhJoA6Cezb6Z", "PH S1 E6"],
    ["Born Naked", "RuPaul feat. Clairy Browne", "20GNVIllZWk2vF8p6Cz7uP", "PH S1 E7"],
    ["Dyosa", "Yumi Lacsamana", "2GqgQZImZMNaA5JVkRTrde", "PH S1 E8"],
    ["You'll Always Be My Number One", "Vernie Varga", "3etbIiG9glnPM6lWQ0XJRF", "PH S1 E9"],
    ["Sissy That Walk", "RuPaul", "4KvHJkVdQQrskjVfGoYedT", "PH S1 E10"],
    ["Call Me Mother", "RuPaul", "0SENYBHXBj0TI1ZygWwxee", "PH S1 E10"],
    ["Sirena", "Gloc-9 feat. Ebe Dancel", "4rwC4wRfMtTigUckV2vBxe", "PH S1 E10"],
    ["Here We Go", "4th Impact", "76rUYrGjL6FBFpmYaKdROt", "PH S2 E1"],
    ["Unleash the Diva", "4th Impact", "3aABBsAlyw8CwAmCFDsE0i", "PH S2 E2"],
    ["Kitty Girl", "RuPaul", "6A5I5RQsGLAgVU2GAWZCJv", "PH S2 E3"],
    ["Bongga Ka 'Day", "Kim Molina", "5jSshLFVxVXsOjB9rsKz1P", "PH S2 E4"],
    ["Gusto Ko Nang Bumitaw", "Morissette", "5IIWMpj17kuk0KVjkAL6Ju", "PH S2 E5"],
    ["I Bring the Beat", "RuPaul", "7Fdax3Xr58eY1jIxtgKQls", "PH S2 E6"],
    ["A Little Kiss, a Little Hug", "Vernie Varga", "62cHyLrg98u2FusCqhqHPI", "PH S2 E7"],
    ["The Power", "Ann Raniel", "756YWkvx1EIVXT0ZO3F9PT", "PH S2 E8"],
    ["Dati", "Sam Concepcion & Tippy Dos Santos feat. Quest", "6IMiW1ZynVwShkCiuB9wkQ", "PH S2 E9"],
    ["Just What They Want", "RuPaul", "0jq1oPbJ8seaxmHURGYlde", "PH S2 E10"],
    ["Who Is She?", "RuPaul", "7odqeM75nzWkJhKlLjQrh5", "PH S2 E10"],
    ["Kapangyarihan", "iDolls", "0yx0F6RLp0BQRjFLproEYh", "PH S2 E10"],
    ["Puede Ba", "Maymay Entrata, Viktoria", "5bQUDiC6X3tDQqN3lFocVL", "PH S3 E1"],
    ["Nosi Balasi", "Sampaguita", "0qsyF8rhSxSl1wHANNK6kE", "PH S3 E2"],
    ["Miss Manila", "Angeline Quinto", "1D89J3ic4YeIwzaOITj1Yq", "PH S3 E3"],
    ["Wag Kang Pabebe", "Vice Ganda", "1pzhOi8DekuplU6rDkwY5y", "PH S3 E4"],
    ["Geronimo", "RuPaul", "2kCaQhXYvSErQxtizvo01c", "PH S3 E5"],
    ["Dadalhin", "Regine Velasquez", "6o2cvZvFIb41ukeSds6m1B", "PH S3 E6"],
    ["Get Your Rebel On", "RuPaul", "4yWhlpg2Pew3lAHOYMmOLC", "PH S3 E7"],
    ["Adrenaline (feat. Myah Marie)", "RuPaul, Myah Marie", "1gM6c6WMFnzdzKuR4L9WWf", "PH S3 E8"],
    ["Loka Loka", "Queen Manica Money", "20yweHMYbPzbZG4N2xSQrl", "PH S3 E8"],
    ["Hush", "Yassi Pressman, Nadine Lustre", "62GH7JEeulGakUIeCcDFmR", "PH S3 E8"],
    ["Ligaw-Tingin", "Leah Navarro", "60SLgHnf1RS8VuwllkAiVM", "PH S3 E8"],
    ["Isa Pang Araw", "Sarah Geronimo", "1KbQcIJWNlL0e9a81k1Fls", "PH S3 E9"],
    [
      "Lipad Ng Pangarap (feat. Regine Velasquez)",
      "Angeline Quinto, Regine Velasquez",
      "4f6nLGwAhgDKGLgYFLXg4v",
      "PH S3 E10",
    ],
    ["No Apology (Wala Akong Paki)", "Karencitta", "6G3tTLzjROxw2KpZjUvICy", "PH S4 E1"],
    ["Dilaw", "Maki", "2ADSh3Mp744n2586tpUtIW", "PH S4 E2"],
    ["Salamin, Salamin", "BINI", "1iIJtD9hkzw4ZHfR7ND9yb", "PH S4 E3"],
    ["Boomerang", "G22", "3N6SFaFJWGirRC5nWIDLvD", "PH S4 E4"],
    ["Mano Po Ninong", "Pilita Corrales", "6QtYrEFngEuUvxyvrVMJtZ", "PH S4 E5"],
    ["Halata", "Paul Pablo", "0ZwBCCBVcEzaDWGcnqF9sY", "PH S4 E6"],
    ["Masunog Man", "Maymay Entrata", "1DlJsnh0xE51pkSAWXz4W3", "PH S4 E7"],
    ["Bakit Ako Mahihiya", "K Brosas", "0PriueAjif78ZjoAtZ2ars", "PH S4 E8"],
    ["Ganda Gandahan", "Dia Maté", "7z0v3qOhT5DxMJIDdOsDb3", "PH S4 E9"],
    ["Walang Kaba", "Marina Summers", "2aO8Cafbo9Fqv4WH3Kb1vY", "PH S4 E10"],
    ["Halika Na, Lika Na", "Maxie Andreison", "3lT2jcmbOgFFI3X74wkrCK", "PH S4 E10"],
    ["DUNGKA!", "SB19", "7mqsPvhSR1CtY6PkTf1YVy", "PH S4 E10"],
    ["Debut", "KATSEYE", "58AZXyKRlsMBMcrRjpJpVG", "PH Slaysian Royale S1 E1"],
    ["XL", "SILVY", "2i9ZcmScwt0fsSfL4fU41h", "PH Slaysian Royale S1 E2"],
    ["Winna Winna", "Pangina Heals, Moophs", "4TFbIwZ7CYscd2rW0zr351", "PH Slaysian Royale S1 E3"],
    ["Cartoon Heroes - Radio Edit", "Aqua", "7vJgjjXD9spt5fgaSPox9z", "PH Slaysian Royale S1 E4"],
    ["Room", "Stell", "3WJo7bV3Hi9BgwnVq13SK6", "PH Slaysian Royale S1 E5"],
    ["Out Of My Head", "BINI", "6SKjhbUSGDjTPCEGYYonWO", "PH Slaysian Royale S1 E6"],
    [
      "GODDESS (Sasha Colby)",
      "The Cast of RuPaul's Drag Race",
      "42jPoFu8yTZreuk5yCF204",
      "PH Slaysian Royale S1 E7",
    ],
    ["The Queendom (JROB Remix)", "RuPaul", "0IWVRwPxXBXbsL1XlwRZd8", "PH Slaysian Royale S1 E7"],
    ["Boom, Boom, Boom, Boom!!", "Vengaboys", "5N6M8yDiMV32T6Rkzh8EbW", "PH Slaysian Royale S1 E7"],
    ["Queen", "SILVY", "2df4oD2HSV1nC6A3140zhS", "PH Slaysian Royale S1 E7"],
    ["Misbehave", "Lola Amour", "4kdK6ElvEvHh3MaD2sBAOh", "PH Slaysian Royale S1 E7"],
    ["Race Car", "Calista", "5UhQBEV8sUkc2wuokFRuHd", "PH Slaysian Royale S1 E8"],
    [
      "Power (Miss Universe Philippines 2022)",
      "Morissette, Empire.PH Music",
      "0WNF8xRRuzppwpHPDouUTs",
      "PH Slaysian Royale S1 E9",
    ],
    [
      "BORN TO DO DRAG",
      "Marina Summers, Moophs",
      "6yMrZIuwJsn1HH7kaseXLH",
      "PH Slaysian Royale S1 E10",
    ],
  ].map(([title, artist, spotify, source]) => ({
    title,
    artist,
    spotify,
    source,
    ...(title === "Isa Pang Araw" ? { spotifyAlternates: ["6XVqiwwC0mHAMIzctUZWkK"] } : {}),
    spotifySearch: `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`,
  }));
  const CHALLENGES = [
    {
      id: "girlgroup",
      label: "Girl Groups",
      min: 8,
      max: 12,
      skill: "dance",
      core: true,
      titles: ["Bida Ka, Beks", "A Round of Haplos", "Alarma!"],
      brief:
        "Two groups of queens bring a Filipino pop concept to life through choreography, stage presence, and teamwork.",
    },
    {
      id: "snatch",
      label: "Snatch Game",
      min: 8,
      skill: "comedy",
      core: true,
      titles: ["Snatch Game, Enebe?"],
      brief:
        "Bring a celebrity impersonation to life with quick answers, sharp timing, and a character that stays funny.",
    },
    {
      id: "rusical",
      label: "Rusical",
      min: 8,
      skill: "acting",
      core: true,
      titles: ["Dragna", "Bongga Ka Gay!", "Ang Unang Zsa-Zsa: The Rusical"],
      brief:
        "Sing, dance, and act through an original camp musical about a small-town diva chasing the spotlight.",
    },
    {
      id: "design",
      label: "Design / Ball",
      min: 3,
      skill: "fashion",
      core: true,
      titles: ["The Sari-Sari Store Ball", "Recycled Royalty", "Happy Fiesta!"],
      brief:
        "Present two styled looks and construct a final outfit from unexpected materials. Construction, silhouette, and storytelling count.",
    },
    {
      id: "roast",
      label: "Roast",
      min: 3,
      skill: "comedy",
      titles: ["The Roast of Mamwa Pao", "Porkchop Roast", "Queen of the Roast"],
      brief:
        "Deliver an original roast of the imaginary Barangay Glam Council. Keep the jokes sharp and the delivery warmer than the lights.",
    },
    {
      id: "acting",
      label: "Acting",
      min: 3,
      skill: "acting",
      titles: ["Kambal sa Dressing Room", "Ang Nawawalang Korona", "Bituin, Bawal ang Flat Shoes"],
      brief:
        "Star in a camp teleserye parody. Commit to the character, land the punchlines, and share the scene.",
    },
    {
      id: "advert",
      label: "Branding / Commercial",
      min: 3,
      skill: "comedy",
      titles: ["Budol Beauty Network", "Sell Me That Fantasy"],
      brief:
        "Create a ridiculous beauty product and sell it in an original commercial with a clear brand and a memorable joke.",
    },
    {
      id: "makeover",
      label: "Makeover",
      min: 3,
      skill: "fashion",
      titles: ["Chosen Family Resemblance", "Drag Sister, Drag Daughter"],
      brief:
        "Transform a fictional guest into a member of your drag family. Show resemblance without losing either personality.",
    },
    {
      id: "dance",
      label: "Choreography",
      min: 3,
      skill: "dance",
      titles: ["Sayaw sa Kanto", "Afterparty Aerobics"],
      brief:
        "Learn a fast routine and make every count look effortless. Musicality matters as much as precision.",
    },
    {
      id: "talent",
      label: "Talent Show",
      min: 2,
      skill: "performance",
      titles: ["Talent Show Extrabagansya"],
      brief: "Introduce your drag through a one-minute signature talent performance.",
    },
    {
      id: "improv",
      label: "Improv / Hosting",
      min: 3,
      skill: "comedy",
      titles: ["Chika Hotline Live", "Good Morning, Mga Beks!"],
      brief: "Host an unpredictable live segment and turn every surprise into a punchline.",
    },
    {
      id: "lalaparuza",
      label: "LaLaPaRuZa",
      min: 8,
      skill: "lipsync",
      titles: ["LaLaPaRuZa: Todo Na Twooh!"],
      brief:
        "A survival lip-sync tournament. Match winners become safe; losing queens continue until the final elimination lip sync.",
    },
  ];
  const CELEBRITIES = [
    "Regine Velasquez",
    "Kris Aquino",
    "Vice Ganda",
    "Nora Aunor",
    "Vilma Santos",
    "Jessica Soho",
    "Melai Cantiveros",
    "Ruffa Gutierrez",
    "Maricel Soriano",
    "Dolly Parton",
    "Cher",
    "Lady Gaga",
    "Sharon Cuneta",
    "Sarah Geronimo",
    "Marian Rivera",
    "Heart Evangelista",
    "Lea Salonga",
    "Anne Curtis",
    "Ai-Ai delas Alas",
    "Jolina Magdangal",
    "KZ Tandingan",
    "Moira Dela Torre",
    "Regine Tolentino",
    "Aga Muhlach",
    "Piolo Pascual",
    "John Lloyd Cruz",
    "Coco Martin",
    "Dingdong Dantes",
    "Sam Milby",
    "James Reid",
    "Daniel Padilla",
    "Enchong Dee",
    "Jericho Rosales",
    "Alden Richards",
    "Billy Crawford",
    "Gary Valenciano",
    "Ogie Alcasid",
    "Martin Nievera",
    "Jaya",
    "Zsa Zsa Padilla",
    "Kyla",
    "Jona",
    "Yeng Constantino",
    "Rufa Mae Quinto",
    "Eugene Domingo",
    "Pokwang",
    "Gina Pare\u00f1o",
    "Chanda Romero",
    "Cherry Pie Picache",
    "Angelica Panganiban",
    "Angel Locsin",
    "Bea Alonzo",
    "Mimiyuuuh",
    "Sassa Gurl",
    "Pio Dumayas",
  ];
  const CELEBRITY_ALIASES = {
    "Regine Velasquez-Alcasid": "Regine Velasquez",
    "Sarah Geronimo-Guidicelli": "Sarah Geronimo",
    "Anne Curtis-Smith": "Anne Curtis",
    "Jolina Magdangal-Escueta": "Jolina Magdangal",
  };
  const RUNWAYS = [
    "Terno After Midnight",
    "Pearlas ng Pilipinas",
    "Jeepney Jewel Box",
    "Neon sa Kanto",
    "Flores de Mayo Fantasy",
    "Barong, But Make It Drag",
    "Filipiniana of the Future",
    "Sampaguita Eleganza",
    "Banig Couture",
    "Pamaypay Extravaganza",
    "Parol After Dark",
    "Pista sa Barangay",
    "Sarimanok in Flight",
    "Maria Clara Reimagined",
    "OPM Music Video Vixen",
    "Reyna ng Santacruzan",
    "Manila Disco Nights",
    "Bahay Kubo Botanicals",
    "Halo-Halo Haute Couture",
    "Alamat: Mythical Majesty",
    "LuzViMinda Island Goddess",
    "Ukay-Ukay to Runway",
    "Ginto ng Kapuluan",
    "Perlas ng Palengke",
  ];
  function scheduleRunway(s, design) {
    const used = new Set(s.episodes.map((ep) => ep.runwayTheme || ep.runway));
    let available = RUNWAYS.filter((theme) => !used.has(theme));
    if (!available.length)
      available = RUNWAYS.flatMap((first, i) =>
        RUNWAYS.slice(i + 1).map((second) => `${first} meets ${second}`),
      ).filter((theme) => !used.has(theme));
    const theme = pick(s, available);
    return {
      runwayTheme: theme,
      runway: design
        ? `${theme} Ball: Hometown Muse / Fiesta After Dark / Made in the Werk Room`
        : theme,
    };
  }
  const ROLES = [
    "The Terminal Diva",
    "The Mayor of Glam",
    "The Lost Heiress",
    "The Karaoke Queen",
    "The Fierce Conductor",
    "The Beauty Queen Next Door",
    "The Tindera of Dreams",
    "The Chismosa Narrator",
    "The Disco Auntie",
    "The Pageant Coach",
    "The Secret Superstar",
    "The Midnight Dancer",
    "The Glam Inspector",
    "The Heartbroken Host",
    "The Festival Muse",
    "The Rookie Diva",
    "The Reunion Singer",
    "The Royal Stylist",
    "The Hometown Hero",
    "The Last Passenger",
    "The Runaway Bride",
    "The Beauty-Parlor Owner",
    "The Barangay Announcer",
    "The Pop-Star Rival",
  ];
  const GIRL_GROUP_TEAMS = {
    "Bida Ka, Beks": ["La Bida Loca", "Bida-bits", "Bida-Bida", "Baby Sturzz"],
    "A Round of Haplos": ["Haplashhh", "Pa-kwak", "Touch Me Nut", "RampamPam"],
    "Alarma!": ["Girlaloos", "Wembewem", "WengWeng", "Kweenacha"],
  };
  function girlGroupTeams(title) {
    const key = Object.keys(GIRL_GROUP_TEAMS).find(
      (key) =>
        key.toLowerCase().replace(/[^a-z]/g, "") === title.toLowerCase().replace(/[^a-z]/g, ""),
    );
    return GIRL_GROUP_TEAMS[key] || GIRL_GROUP_TEAMS["Bida Ka, Beks"];
  }
  const READS = [
    "Your runway had a plot twist: the outfit was still in rehearsal.",
    "I admire your confidence. It survives every piece of evidence.",
    "Your wig has more unfinished business than a canceled soap opera.",
    "You called that a reveal? I have seen curtains with better timing.",
    "Your sewing machine filed a request to work remotely.",
    "You dress like every fitting ended with 'we will fix it in post.'",
    "Your brand is luxury, but your zipper keeps asking for a refund.",
    "The judges asked for a signature look. You brought a rejected draft.",
    "Your contour is so dramatic it should be billing by the episode.",
    "You serve face like the Wi-Fi: strong signal, no connection.",
    "Your performance had layers. Unfortunately, none of them were rehearsed.",
    "That outfit is a conversation starter. Mostly, 'what happened?'",
    "You are a conceptual queen. One day, the concept might arrive.",
    "Your entrance promised a main character. Your runway delivered a loading screen.",
    "You bring so much to the stage. Timing just never makes the trip.",
    "Your fashion references are impressive. Shame they keep denying the connection.",
    "You say you work best under pressure. Your hems have asked for a second opinion.",
    "Your dress has more loose ends than your explanation for it.",
    "You are proof that a spotlight cannot do all the work.",
    "Your choreography is very exclusive. Even the beat was not invited.",
    "You have a face for every occasion, and the same unfinished lash for all of them.",
    "Your lip sync was an interpretation. The lyrics would like their lawyer present.",
    "You keep saying 'watch this space.' We are still waiting for something to happen.",
    "Your taste is expensive. Fortunately, you never seem to use it.",
    "You call it a capsule wardrobe. I call it the same mistake in different lighting.",
    "Your look took courage. Wearing it twice would take a publicist.",
    "You said the outfit tells a story. I would like to skip this chapter.",
    "You arrived fully booked. Apparently, none of those bookings were fittings.",
    "That runway walk has so many stops, it needs its own transit map.",
    "Your makeup is a collaboration between ambition and poor lighting.",
    "You bring the drama, the suspense, and absolutely no finished seams.",
    "Your reveal had a reveal: there was less planning underneath.",
    "You are always ahead of the curve. Sadly, the curve is your eyeliner.",
    "Your talent is keeping a straight face while calling that couture.",
    "You said you came to break the internet. Start by connecting to the beat.",
    "Your runway is a limited edition. The designer has promised not to repeat it.",
    "You give every challenge one hundred percent. We are still checking the math.",
    "Your outfit says 'creative freedom.' The fabric says 'hostage situation.'",
    "Your stage presence is unforgettable. The judges have tried.",
    "You call yourself a polished queen. So far, I have only seen the packaging.",
  ];
  function random(s) {
    let x = s.rng >>> 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    s.rng = x >>> 0;
    return s.rng / 4294967296;
  }
  const pick = (s, values) => values[Math.floor(random(s) * values.length)];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function shuffle(s, values) {
    const a = [...values];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random(s) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const key = (a, b) => [a, b].sort().join("::");
  const relationship = (s, a, b) => s.relationships[key(a, b)] || 0;
  const relationshipType = (score) =>
    RELATIONSHIPS.find((type) => score >= type.min) || RELATIONSHIPS.at(-1);
  const canEditRelationships = (s) =>
    s.uiStep === "relationships" && (!s.current || s.current.completed);
  function setRelationship(s, a, b, typeId) {
    const type = RELATIONSHIPS.find((type) => type.id === typeId);
    if (
      !canEditRelationships(s) ||
      !type ||
      a === b ||
      !s.queens.some((q) => q.id === a) ||
      !s.queens.some((q) => q.id === b)
    )
      return false;
    s.relationships[key(a, b)] = type.score;
    s.initialRelationships[key(a, b)] = type.score;
    return true;
  }
  function resetRelationships(s, ids = s.queens.map((q) => q.id), randomized = false) {
    if (!canEditRelationships(s)) return false;
    const members = [...new Set(ids)].filter((id) => s.queens.some((q) => q.id === id));
    const partners = new Set();
    let showmances = 0;
    const limit = Math.max(1, Math.floor(members.length / 8));
    for (let a = 0; a < members.length; a++)
      for (let b = a + 1; b < members.length; b++) {
        let type = "neutral";
        if (randomized) {
          const roll = random(s);
          if (
            roll < 0.015 &&
            showmances < limit &&
            !partners.has(members[a]) &&
            !partners.has(members[b])
          ) {
            type = "showmance";
            showmances++;
            partners.add(members[a]);
            partners.add(members[b]);
          } else
            type =
              roll < 0.15
                ? "friend"
                : roll < 0.35
                  ? "ally"
                  : roll < 0.72
                    ? "neutral"
                    : roll < 0.91
                      ? "tense"
                      : "enemy";
        }
        setRelationship(s, members[a], members[b], type);
      }
    return true;
  }
  const clearRelationships = (s, ids) => resetRelationships(s, ids);
  const randomizeRelationships = (s, ids) => resetRelationships(s, ids, true);
  const queen = (s, id) => s.queens.find((q) => q.id === id);
  function ppe(s, id) {
    const results = s.episodes
      .filter((e) => e.kind === "competition")
      .map((e) => e.placements[id])
      .filter((status) => PPE[status] !== undefined);
    return results.length
      ? results.reduce((sum, status) => sum + PPE[status], 0) / results.length
      : 0;
  }
  function wins(s, id) {
    return s.episodes.filter((e) => e.kind === "competition" && e.placements[id] === "WIN").length;
  }
  function createSeason(cast, options, seed = Date.now()) {
    if (
      !Array.isArray(cast) ||
      cast.length < 4 ||
      cast.length > 20 ||
      new Set(cast.map((q) => q.id)).size !== cast.length
    )
      throw new Error("Choose 4 to 20 different queens.");
    const normalized = normalizeOptions(options, cast.length);
    const s = {
      version: 1,
      rng: seed >>> 0 || 1234567,
      seed,
      options: normalized,
      queens: cast.map((q) => ({ ...q })),
      active: cast.map((q) => q.id),
      eliminated: [],
      episodes: [],
      current: null,
      relationships: {},
      initialRelationships: {},
      stars: {},
      blocked: null,
      coreDone: [],
      readingDone: false,
      returnDone: false,
      status: "playing",
      uiStep: "relationships",
      usedSongs: [],
      winner: null,
      missCongeniality: null,
      mcVotes: [],
      standings: [],
      competitionCount: 0,
      girlGroupPerformed: [],
    };
    s.finaleSize = normalized.finale === "Top 3" ? 3 : 4;
    s.returnAtEliminated = normalized.returning === "None" ? null : chooseReturnSlot(s);
    s.groups = normalized.premiere.startsWith("Double")
      ? [
          s.active.slice(0, Math.ceil(s.active.length / 2)),
          s.active.slice(Math.ceil(s.active.length / 2)),
        ]
      : [s.active.slice()];
    for (const q of s.queens) {
      q.skills = Object.fromEntries(
        ["fashion", "comedy", "acting", "dance", "performance", "lipsync"].map((skill) => [
          skill,
          45 + random(s) * 40,
        ]),
      );
      s.stars[q.id] = 0;
    }
    randomizeRelationships(s);
    s.twists = {
      shantay: normalized.doubleShantay === "Double Shantay",
      sashay: normalized.doubleSashay === "Double Sashay",
      usedShantay: false,
      usedSashay: false,
    };
    s.allWinnersRounds = Math.max(8, Math.min(12, cast.length + 2));
    return s;
  }
  function song(s, excluded = []) {
    const trackKey = (track) => track.spotify || track.spotifySearch;
    const excludedKeys = new Set(excluded.map(trackKey));
    const candidates = SONGS.filter((track) => !excludedKeys.has(trackKey(track)));
    const available = candidates.filter(
      (track) =>
        ![trackKey(track), ...(track.spotifyAlternates || [])].some((id) =>
          s.usedSongs.includes(id),
        ),
    );
    const track = pick(s, available.length ? available : candidates);
    if (!available.length) s.usedSongs = [];
    s.usedSongs.push(trackKey(track));
    return { ...track };
  }
  function battle(s, ids, type, ep, selectedSong = null) {
    const scores = ids.map((id) => ({
      id,
      score: queen(s, id).skills.lipsync * 0.4 + random(s) * 60,
    }));
    scores.sort((a, b) => b.score - a.score);
    const match = {
      type,
      participants: [...ids],
      winners: [scores[0].id],
      losers: scores.slice(1).map((q) => q.id),
      song: selectedSong ? { ...selectedSong } : song(s),
      scores,
      outcome: "win",
    };
    ep.lipSyncs.push(match);
    return match;
  }
  function tournamentSongCount(size, mode) {
    let count = 0;
    while (size > 3) {
      const matches = Math.floor(size / 2);
      count += matches;
      size = mode === "return" ? matches : size - matches;
    }
    return count + (size > 1 ? 1 : 0);
  }
  function createTournament(s, ep, entrants, mode) {
    const pool = [];
    const count = tournamentSongCount(entrants.length, mode);
    while (pool.length < count) pool.push(song(s, pool));
    const availableSongs = pool.map((_, index) => index);
    const rounds = [];
    let remaining = [...entrants];
    while (remaining.length > 1) {
      const final = remaining.length <= 3;
      const round = {
        number: rounds.length + 1,
        entrants: [...remaining],
        matchIndexes: [],
        final,
        byes: [],
      };
      const unpaired = [...remaining];
      while (unpaired.length) {
        const availableQueens = [...unpaired];
        const drawn = pick(s, unpaired);
        unpaired.splice(unpaired.indexOf(drawn), 1);
        const opponent = unpaired
          .map((id) => ({
            id,
            preference:
              -relationship(s, drawn, id) * 0.25 -
              queen(s, id).skills.lipsync * 0.45 +
              random(s) * 100,
          }))
          .sort((a, b) => b.preference - a.preference)[0].id;
        unpaired.splice(unpaired.indexOf(opponent), 1);
        const participants = [drawn, opponent];
        if (final || unpaired.length === 1) participants.push(...unpaired.splice(0));
        const poolIndex = pick(s, availableSongs);
        const type = final
          ? mode === "return"
            ? "Ultimate Lip Sync For Your Return"
            : "Ultimate Lip Sync For Your Life"
          : `LaLaPaRuZa / Round ${round.number}`;
        const match = battle(s, participants, type, ep, pool[poolIndex]);
        if (final && mode === "survival" && participants.length === 3) {
          match.winners = match.scores.slice(0, 2).map((row) => row.id);
          match.losers = [match.scores.at(-1).id];
        }
        match.tournamentRound = round.number;
        match.isTournamentFinal = final;
        match.poolIndex = poolIndex;
        match.selection = { drawn, opponent, songChooser: opponent, availableQueens };
        availableSongs.splice(availableSongs.indexOf(poolIndex), 1);
        round.matchIndexes.push(ep.lipSyncs.length - 1);
      }
      const matches = round.matchIndexes.map((index) => ep.lipSyncs[index]);
      round.winners = matches.flatMap((match) => match.winners);
      round.losers = matches.flatMap((match) => match.losers);
      round.advance = final ? [] : mode === "return" ? round.winners : round.losers;
      rounds.push(round);
      if (final) break;
      remaining = [...round.advance];
    }
    ep.tournament = { version: 1, mode, pool, rounds };
    return ep.tournament;
  }
  function ensureTournament(s, ep) {
    if (ep.kind === "return" && ep.method === "LaLaPaRuZa") ep.title = RETURN_LALAPARUZA_TITLE;
    ensureReturnSwap(s, ep);
    if (ep.tournament) return ep.tournament;
    const returning = ep.kind === "return" && ep.method === "LaLaPaRuZa";
    if (!returning && !(ep.kind === "competition" && ep.challenge?.id === "lalaparuza"))
      return null;
    if (!ep.lipSyncs.length) return null;
    const grouped = new Map();
    for (const { match, round, final } of tournamentMatches(ep)) {
      if (!grouped.has(round))
        grouped.set(round, { number: round, matchIndexes: [], final: false, byes: [] });
      const row = grouped.get(round);
      const index = ep.lipSyncs.indexOf(match);
      row.matchIndexes.push(index);
      row.final ||= final;
      match.poolIndex = index;
      match.selection ||= {
        drawn: match.participants[0],
        opponent: match.participants[1],
        songChooser: match.participants[1],
        availableQueens: [],
      };
    }
    const rounds = [...grouped.values()];
    let entrants = returning ? ep.returnEntrants || ep.candidates : ep.participants;
    for (const round of rounds) {
      round.entrants = [...entrants];
      const matches = round.matchIndexes.map((index) => ep.lipSyncs[index]);
      const played = new Set(matches.flatMap((match) => match.participants));
      round.byes = entrants.filter((id) => !played.has(id));
      const unpaired = [...entrants];
      for (const match of matches) {
        match.selection.availableQueens = [...unpaired];
        match.participants.forEach((id) => {
          const index = unpaired.indexOf(id);
          if (index !== -1) unpaired.splice(index, 1);
        });
      }
      round.winners = [...matches.flatMap((match) => match.winners), ...round.byes];
      round.losers = matches.flatMap((match) => match.losers);
      round.advance = round.final ? [] : returning ? round.winners : round.losers;
      entrants = round.advance;
    }
    ep.tournament = {
      version: 1,
      mode: returning ? "return" : "survival",
      pool: ep.lipSyncs.map((match) => ({ ...match.song })),
      rounds,
    };
    return ep.tournament;
  }
  function prepareSurvivalTournament(s, ep) {
    const tournament = createTournament(s, ep, ep.participants, "survival");
    const final = ep.lipSyncs.at(-1);
    ep.participants.forEach((id) => {
      ep.placements[id] = "SAFE";
    });
    final.winners.forEach((id) => {
      ep.placements[id] = "BTM2";
    });
    ep.eliminated = [...final.losers];
    ep.eliminated.forEach((id) => {
      ep.placements[id] = "ELIM";
    });
    ep.scores = ep.participants.map((id) => {
      const scores = ep.lipSyncs.flatMap((match) => match.scores.filter((row) => row.id === id));
      const total = scores.reduce((sum, row) => sum + row.score, 0) / scores.length;
      return { id, performance: Math.round(total), runway: null, total };
    });
    ep.ranking = [...ep.scores].sort((a, b) => b.total - a.total).map((row) => row.id);
    const winner = ep.ranking.find((id) => tournament.rounds[0].winners.includes(id));
    if (winner && ep.placements[winner] === "SAFE") ep.placements[winner] = "WIN";
    ep.survivalByes = [];
  }
  const UNTUCKED_LINES = {
    showmance: [
      [
        "I saved you the seat next to me. Tonight feels less frightening with you here.",
        "Keep holding my hand, but remind me to keep my eyes on the crown.",
      ],
      [
        "You looked at me during the runway and nearly made me forget my pose.",
        "Then I owe you a distraction-free rehearsal tomorrow.",
      ],
      [
        "If we end up competing against each other, can we leave the feelings backstage?",
        "I can care about you and still give you the performance of my life.",
      ],
      [
        "The room keeps asking about our chemistry. I would rather hear how you are feeling.",
        "Nervous, honestly. Having you here helps, but I still have to earn my place.",
      ],
      [
        "I came here for a crown. I did not expect you to make the quiet moments matter.",
        "Let us enjoy the spark without letting it decide our competition.",
      ],
    ],
    friend: [
      [
        "That critique was hard to hear. Do you want advice or just someone to listen?",
        "Just listen for a minute. Then we can work out how I come back stronger.",
      ],
      [
        "You do not have to pretend you are fine with me.",
        "Thank you. I can take a critique; I just needed a friend afterward.",
      ],
      [
        "If your confidence slips tonight, borrow some of mine.",
        "Only if you promise to ask for it back when you need it.",
      ],
      [
        "We can want the same crown without making each other feel small.",
        "Exactly. Your success does not cancel out my talent.",
      ],
      [
        "I will help you rehearse, but I am still trying to beat you next week.",
        "That is why I trust you. Support me, challenge me, and keep it honest.",
      ],
    ],
    ally: [
      [
        "Let us compare the notes we received and stop making the same mistakes.",
        "Agreed. Better preparation helps both of us, even when the judging is individual.",
      ],
      [
        "If a strategic choice comes up, I want us to talk before making promises.",
        "Fair. An alliance works better when neither of us invents the rules afterward.",
      ],
      [
        "We cover each other in rehearsal, but the runway is our own responsibility.",
        "That is the deal. We share the work, not the credit for someone else's performance.",
      ],
      [
        "People notice that we work together. We should be clear about what that means.",
        "It means useful feedback and honest conversations, not a guaranteed rescue.",
      ],
      [
        "I would rather hear a difficult truth from you than a convenient compliment.",
        "Then here is the truth: we both need to sharpen our choices next time.",
      ],
    ],
    neutral: [
      [
        "We have barely had a proper conversation since we arrived. How are you settling in?",
        "Still finding my rhythm. It is good to talk without a rehearsal clock running.",
      ],
      [
        "What part of the challenge felt most different from what you expected?",
        "The pressure. Everything sounds simpler until it is your turn to perform.",
      ],
      [
        "I do not know your drag very well yet. What should I watch for next time?",
        "A stronger point of view. I want the work to introduce me properly.",
      ],
      [
        "Would you mind if I sat here? I need a quiet minute.",
        "Of course. We can take a breath before the next announcement.",
      ],
      [
        "Everyone seems to have an opinion tonight. I am still making up my own mind.",
        "Same here. One conversation does not tell us everything about a person.",
      ],
    ],
    tense: [
      [
        "Your rehearsal comment sounded more personal than helpful.",
        "I meant the performance. I can be clearer without making it about you.",
      ],
      [
        "I heard you questioned my effort when I was not in the room.",
        "I questioned a choice, not your effort. We should discuss it directly.",
      ],
      [
        "I am finding it difficult to tell whether that was advice or a warning.",
        "It was criticism. You can disagree with it, but I should have said it more carefully.",
      ],
      [
        "We keep talking past each other, and it is making this room uncomfortable.",
        "Then let us deal with the actual disagreement instead of guessing each other's motives.",
      ],
      [
        "I can respect your drag without agreeing with everything you say about mine.",
        "Good. We do not need to be close to keep this conversation civil.",
      ],
    ],
    enemy: [
      [
        "You keep discussing my drag. Tell me what you mean while I am sitting here.",
        "I think your choices missed the assignment. I would say the same thing to your face.",
      ],
      [
        "Your opinion is loud, but it does not get an extra vote at the judging panel.",
        "Neither does your confidence. We both have to prove ourselves onstage.",
      ],
      [
        "I am not going to shrink my drag to make you more comfortable.",
        "Then stop treating every disagreement as an attempt to silence you.",
      ],
      [
        "If you want me out of this competition, you will have to outlast me.",
        "That is the plan. I am concentrating on my performance, not asking for your approval.",
      ],
      [
        "We are not going to settle this by exchanging another set of insults.",
        "Agreed. Keep your distance, and let the next performance speak for itself.",
      ],
    ],
  };
  const CONFESSIONAL_LINES = {
    showmance: [
      "I feel a spark with {other}, but chemistry cannot make my competition decisions for me.",
      "{other} makes the room feel warmer. I still need to protect my focus when the stakes rise.",
      "I want another quiet moment with {other}, and I also want that crown. Those feelings can coexist.",
      "If I have to compete against {other}, I will give everything. Affection is not a reason to hold back.",
      "People can speculate about me and {other}. I would rather let our performances earn the attention.",
    ],
    friend: [
      "{other} knows when I need honest advice and when I just need someone to sit beside me.",
      "I can celebrate {other} without forgetting my own ambition. Friendship is not a consolation prize.",
      "Having {other} here gives me support, not immunity. I still have to deliver every week.",
      "If {other} struggles, I will help with rehearsal. Onstage, we each have to carry our own work.",
      "I trust {other} to tell me the truth instead of giving me a compliment I cannot use.",
    ],
    ally: [
      "Working with {other} is useful because we exchange real feedback, not empty promises.",
      "{other} and I have an understanding. Any strategic decision still needs a proper conversation.",
      "I value my alliance with {other}, but I am not signing away my own place in the competition.",
      "{other} sees details I miss in rehearsal. That is a practical reason to keep working together.",
      "If the rules force a difficult choice involving {other}, I will weigh loyalty against the actual stakes.",
    ],
    neutral: [
      "I am still getting to know {other}. I am not going to invent a friendship or a feud for the cameras.",
      "{other} and I had a calm conversation. That is a start, not a lifelong alliance.",
      "I want to see more of {other}'s work before I decide where we stand.",
      "There is no issue between me and {other}. Right now, my attention is on my own performance.",
      "I do not know what {other} is thinking, so I would rather ask than build a story out of rumors.",
    ],
    tense: [
      "The conversation with {other} felt pointed. I am listening, but my guard is up.",
      "I can take feedback from {other}. I would appreciate it arriving without the extra attitude.",
      "{other} and I are not on the same page, and pretending otherwise will not improve the situation.",
      "I want some space from {other} before we turn a disagreement into something bigger.",
      "I will keep things civil with {other}. Trust will take more than one careful conversation.",
    ],
    enemy: [
      "{other} has plenty to say about my drag. None of it is a reason for me to give up my place.",
      "I am not looking for approval from {other}. I am looking for a stronger performance next week.",
      "There is no alliance between me and {other}. Any strategic choice will reflect that reality.",
      "I would rather spend my energy rehearsing than have the same argument with {other} again.",
      "{other} wants to outlast me. That makes two of us with a very clear goal.",
    ],
  };
  function dialogueChoice(s, section, type, choices) {
    const previous = s.episodes
      .flatMap((ep) => ep.dialogue?.[section] || [])
      .filter((row) => row.relationshipType === type);
    const used = new Set(previous.map((row) => row.variant));
    let available = choices
      .map((value, variant) => ({ value, variant }))
      .filter((row) => !used.has(row.variant));
    if (!available.length)
      available = choices
        .map((value, variant) => ({ value, variant }))
        .filter((row) => row.variant !== previous.at(-1)?.variant);
    return pick(s, available);
  }
  function dialogue(s, participants) {
    const shuffled = shuffle(s, participants),
      scenes = [],
      used = new Set(),
      pairs = [];
    for (let a = 0; a < shuffled.length; a++)
      for (let b = a + 1; b < shuffled.length; b++)
        pairs.push({
          a: shuffled[a],
          b: shuffled[b],
          priority: Math.abs(relationship(s, shuffled[a], shuffled[b])) + random(s) * 65,
        });
    pairs.sort((a, b) => b.priority - a.priority);
    for (const pair of pairs) {
      if (used.has(pair.a) || used.has(pair.b)) continue;
      const { a, b } = pair,
        rel = relationship(s, a, b),
        type = relationshipType(rel);
      const choice = dialogueChoice(s, "scenes", type.id, UNTUCKED_LINES[type.id]);
      scenes.push({
        a,
        b,
        tone: type.label,
        relationshipType: type.id,
        lines: [...choice.value],
        variant: choice.variant,
        delta: rel >= 15 ? 3 : rel <= -15 ? -3 : 1,
      });
      used.add(a);
      used.add(b);
      if (scenes.length >= Math.min(3, Math.floor(shuffled.length / 2))) break;
    }
    const confessionals = shuffled.slice(0, 2).map((id, index) => {
      const scene = scenes.find((scene) => scene.a === id || scene.b === id);
      const target = scene
        ? scene.a === id
          ? scene.b
          : scene.a
        : shuffled[(index + 1) % shuffled.length];
      const type = relationshipType(relationship(s, id, target));
      const choice = dialogueChoice(s, "confessionals", type.id, CONFESSIONAL_LINES[type.id]);
      return {
        id,
        target,
        relationshipType: type.id,
        variant: choice.variant,
        line: choice.value.replaceAll("{other}", queen(s, target).name),
      };
    });
    return { version: 2, scenes, confessionals };
  }
  function ensureDialogue(s, ep) {
    if (ep.dialogue?.version !== 2) {
      const rng = s.rng;
      ep.dialogue = dialogue(s, ep.participants);
      s.rng = rng;
    }
    return ep.dialogue;
  }
  const MINI_CHALLENGES = [
    {
      title: "The Reading Challenge",
      description:
        "The library is now officially open! Take turns delivering clever, playful insults about your fellow queens as if trading quips at a neighborhood gathering. Original punchlines and comic timing win. Keep the reads in English.",
    },
    {
      title: "Quick Drag: Tindera of the Year",
      description:
        "Become a public-market vendor in quick drag and sell an everyday market item as a luxury must-have. Invent a catchy sales call, handle a surprise haggler, and close with a punchline.",
    },
    {
      title: "Palarong Pakak",
      description:
        "Turn a barangay sports day into a drag relay with spoon-and-calamansi balancing, sack-race poses, and a dramatic finish. Coordination, character, and comic reactions decide the winner.",
    },
    {
      title: "Santacruzan Snapshot",
      description:
        "Create a floral procession-inspired fashion portrait using paper flowers and a handheld arch. You get one photograph to show a graceful silhouette, a strong expression, and your own drag personality.",
    },
    {
      title: "Pinoy Henyo: Drag Edition",
      description:
        "Guess the Filipino food, household item, or drag accessory on your card by asking questions answered only with yes, no, or maybe. The queen who identifies the most cards before time runs out wins.",
    },
    {
      title: "Sari-Sari Store Memory Game",
      description:
        "Study a miniature sari-sari store display before it is covered. Recall the products and their positions, then deliver your answers as an impatient customer placing an order.",
    },
    {
      title: "Parlor Queen Speed Styling",
      description:
        "Transform a mystery wig into the signature hairstyle of your neighborhood beauty-parlor character. Work against the clock, then introduce your salon with a confident pose and a quick sales pitch.",
    },
    {
      title: "Marites Puppet Hotline",
      description:
        "Turn a puppet into a fellow queen and stage a playful neighborhood gossip call. Capture her signature mannerisms, invent a harmless rumor about her drag, and finish with a witty punchline.",
    },
    {
      title: "Teleserye Without Words",
      description:
        "Perform a classic teleserye twist without speaking: a surprise heir, a switched identity, or a dramatic family reunion. Use readable facial expressions and exaggerated movement to tell the story.",
    },
    {
      title: "Budol Beauty Counter",
      description:
        "Invent a fictional Filipino beauty product, draw its packaging, and pitch it like an enthusiastic livestream seller. Give it a memorable name, an outrageous promise, and a ten-second slogan.",
    },
    {
      title: "Pinoy Showbiz Speed Impressions",
      description:
        "Switch between surprise Filipino celebrity impressions in timed rounds. Use recognizable mannerisms, a clear character, and original jokes rather than repeating another queen.",
    },
    {
      title: "Electric Fan Eleganza",
      description:
        "Pose for a glamorous neighborhood photo-studio portrait while an electric fan changes direction. Keep your expression and wig under control, then turn a surprise interruption into a cover-worthy moment.",
    },
    {
      title: "Perya Makeover Booth",
      description:
        "Apply makeup to a mannequin while blindfolded at a fictional town-fair beauty booth. Reveal the result, name your look, and convince the crowd that every unexpected detail was intentional.",
    },
    {
      title: "Jeepney Barya Relay",
      description:
        "Act out passing the fare along a pretend jeepney while balancing a bag and reacting to surprise stops. Get the correct prop coins to the driver without dropping your commuter character.",
    },
    {
      title: "Barangay Awards Night",
      description:
        "Accept an absurd neighborhood award with no preparation. Thank an unexpected guest, explain why you deserved the title, and end with a dramatic, funny final line.",
    },
    {
      title: "Family Group Chat Drama",
      description:
        "Turn a sequence of emojis from a fictional Filipino family group chat into a short scene. Make the misunderstanding clear, play the reactions, and resolve it with a comic twist.",
    },
    {
      title: "Ukay-Ukay Sales Pitch",
      description:
        "Pick a mystery secondhand accessory and present it as the greatest ukay-ukay discovery ever. Invent its glamorous backstory, demonstrate three uses, and win over a skeptical shopper.",
    },
    {
      title: "Barangay Weather Bulletin",
      description:
        "Deliver a quick-drag neighborhood weather report while receiving surprise updates about the fiesta, laundry, and outdoor videoke. Keep the forecast clear and turn each interruption into a joke.",
    },
    {
      title: "Fiesta Stop Dance",
      description:
        "Perform at an imaginary barangay fiesta and freeze in a character pose whenever the music stops. Keep each pose distinct while selling the excitement of a neighborhood dance contest.",
    },
    {
      title: "Balikbayan Box Surprise",
      description:
        "Draw three unexpected objects from a fictional balikbayan box and turn them into a short homecoming comedy scene. Use every prop and build toward one clear punchline.",
    },
    {
      title: "Miss Barangay Q and A",
      description:
        "Answer ridiculous community-pageant questions with complete confidence. Deliver a poised introduction, give a clever answer, and finish with a memorable statement worthy of a sash.",
    },
    {
      title: "OPM Album Cover Divas",
      description:
        "Create the cover of a fictional Original Pilipino Music album using your body and simple props. Invent an artist persona, name the album, and perform a dramatic promotional pose.",
    },
    {
      title: "Barangay Announcer Takeover",
      description:
        "Read increasingly tricky fictional neighborhood announcements as a confident barangay host. Keep the details clear while handling surprise name changes, repeated announcements, and an impatient audience.",
    },
    {
      title: "Radyo Drama Sound Booth",
      description:
        "Create live sound effects for a fictional Filipino radio drama using only your voice. Follow the narrator through a market, a jeepney ride, and a dramatic homecoming without missing a cue.",
    },
    {
      title: "Teleserye Door Slam",
      description:
        "Perform three different teleserye exits through the Werk Room door: betrayed heiress, triumphant rival, and heartbroken star. Make every departure readable, distinct, and funny.",
    },
    {
      title: "Barangay Fashion Hearing",
      description:
        "Defend a questionable fiesta outfit at a fictional neighborhood hearing. Explain your design choices, improvise answers to complaints, and deliver a persuasive closing punchline.",
    },
    {
      title: "Videoke Grand Finals",
      description:
        "Invent a dramatic videoke contestant and perform an original short chorus for the imaginary neighborhood finals. Introduce your song dedication, sell the emotion, and react to a surprise score.",
    },
    {
      title: "Flores de Mayo Paper Crown",
      description:
        "Build a floral headpiece from paper and craft supplies for a fictional neighborhood flower parade. Present a clear silhouette, name your look, and introduce your character with a confident walk.",
    },
    {
      title: "Taho Jingle Takeover",
      description:
        "Create an original advertising jingle for a fictional taho stall. Include the product name, a catchy neighborhood sales call, and one unexpected joke in a short live pitch.",
    },
    {
      title: "Fiesta Host Emergency",
      description:
        "Host an imaginary barangay fiesta while the talent act is late and the program keeps changing. Introduce surprise guests, keep the crowd entertained, and smoothly announce the next event.",
    },
  ];
  function mini(s, ids) {
    const used = new Set(s.episodes.map((ep) => ep.mini?.title));
    const choices = MINI_CHALLENGES.filter(
      (challenge) => challenge.title !== "The Reading Challenge",
    );
    const unused = choices.filter((challenge) => !used.has(challenge.title));
    const previous = s.episodes.at(-1)?.mini?.title;
    const challenge = pick(
      s,
      unused.length ? unused : choices.filter((challenge) => challenge.title !== previous),
    );
    return { ...challenge, winner: pick(s, ids), reading: false, reads: [] };
  }
  function scheduleReading(s, ep) {
    if (s.readingDone) return;
    const anotherPremiere = ep.split && ep.premiere === 1;
    const lastRound =
      !anotherPremiere &&
      (s.options.season === "All Winners"
        ? s.competitionCount + 1 >= s.allWinnersRounds
        : s.active.length - ep.eliminated.length <= s.finaleSize);
    const remainingRounds =
      s.options.season === "All Winners"
        ? s.allWinnersRounds - s.competitionCount
        : Math.max(2, s.active.length - s.finaleSize);
    if (!lastRound && random(s) >= 1 / remainingRounds) return;
    const lines = shuffle(s, READS),
      readers = shuffle(s, ep.participants);
    ep.mini.title = "The Reading Challenge";
    ep.mini.description = MINI_CHALLENGES[0].description;
    ep.mini.reading = true;
    ep.mini.reads = readers.map((id, index) => ({
      id,
      target: readers[(index + 1) % readers.length],
      line: lines[index],
    }));
  }
  function eligibleChallenges(s, ids) {
    return CHALLENGES.filter(
      (c) =>
        ids.length >= c.min &&
        (!c.max ||
          ids.length <= c.max ||
          (c.id === "girlgroup" &&
            s.options.season === "All Winners" &&
            !s.coreDone.includes("girlgroup"))) &&
        (c.id !== "lalaparuza" ||
          (s.options.season === "Regular" &&
            !s.episodes.some(
              (episode) => episode.kind === "competition" && episode.challenge?.id === "lalaparuza",
            ) &&
            !(
              s.options.premiere.includes("Non-Elimination") &&
              s.competitionCount < (s.groups.length === 2 ? 2 : 1)
            ))),
    );
  }
  function scheduleChallenge(s, ids, split) {
    const episodes = s.episodes.filter((ep) => ep.kind === "competition");
    const used = new Set(episodes.map((ep) => ep.challenge.id));
    const eligible = eligibleChallenges(s, ids);
    if (split && s.competitionCount === 0 && !used.has("talent"))
      return eligible.find((c) => c.id === "talent");
    const unused = eligible.filter((c) => !used.has(c.id));
    const pending = unused.filter((c) => c.core && !s.coreDone.includes(c.id));
    const tight = pending.filter((c) => c.min >= 8);
    if (tight.length) return pick(s, tight);
    if (pending.length) return pick(s, pending);
    if (unused.length) return pick(s, unused);
    const unfinished = eligible.filter((c) => c.core && !s.coreDone.includes(c.id));
    if (unfinished.length) return pick(s, unfinished);
    const last = episodes.at(-1)?.challenge.id;
    const choices = eligible.filter((c) => c.id !== last);
    const candidates = choices.length ? choices : eligible;
    const counts = candidates.map((c) => ({
      challenge: c,
      count: episodes.filter((ep) => ep.challenge.id === c.id).length,
    }));
    const lowest = Math.min(...counts.map((row) => row.count));
    return pick(
      s,
      counts.filter((row) => row.count === lowest),
    ).challenge;
  }
  function challengeTitle(s, challenge) {
    const previous = s.episodes
      .filter((ep) => ep.challenge?.id === challenge.id)
      .map((ep) => ep.title);
    const unused = challenge.titles.filter((title) => !previous.includes(title));
    const choices = challenge.titles.filter((title) => title !== previous.at(-1));
    return pick(s, unused.length ? unused : choices.length ? choices : challenge.titles);
  }
  const CHALLENGE_ASSIGNMENTS = {
    acting: [
      "The Secret Heiress",
      "The Scheming Aunt",
      "The Missing Twin",
      "The Family Lawyer",
      "The Overdramatic Neighbor",
      "The Disguised Tycoon",
      "The Runaway Bride",
      "The Loyal Housekeeper",
      "The Ambitious Stepsister",
      "The Jealous Best Friend",
      "The Unexpected Witness",
      "The Fortune Teller",
      "The Secret Boyfriend",
      "The Wedding Planner",
      "The Investigating Reporter",
      "The Forgotten Daughter",
      "The Protective Grandmother",
      "The Rival Actress",
      "The Family Doctor",
      "The Surprise Benefactor",
      "The Pageant Organizer",
      "The Estranged Father",
      "The Late-Night Radio Host",
      "The Suspicious Landlord",
    ],
    advert: [
      "Sampaguita Setting Spray",
      "Jeepney-Proof Lashes",
      "Tindera Touch-Up Kit",
      "Bongga Brow Balm",
      "Perya Glitter Palette",
      "Harana Lip Tint",
      "Fiesta-Proof Foundation",
      "Taho Glow Drops",
      "Palengke Pocket Mirror",
      "Pamaypay Blush",
      "Merienda Makeup Sponge",
      "Parol Highlighter",
      "Videoke Volume Mascara",
      "Sari-Sari Lip Gloss",
      "Ukay-Ukay Brush Set",
      "Marites Concealer",
      "Santacruzan Sunscreen",
      "Manila Midnight Eyeliner",
      "Banig Beauty Bag",
      "Birit Lip Liner",
      "Calamansi Cuticle Oil",
      "Terno Travel Steamer",
      "Bayanihan Body Shimmer",
      "Purok Powder Puff",
    ],
    design: [
      "Woven-Paper Terno",
      "Bottle-Cap Bolero",
      "Banig Mermaid Gown",
      "Sachet Fringe Dress",
      "Paper-Parol Cape",
      "Jeepney Chrome Corset",
      "Sampaguita Shoulder Piece",
      "Magazine-Pleat Gown",
      "Rice-Sack Ball Gown",
      "Bamboo-Fan Headpiece",
      "Festival Bunting Mini",
      "Recycled Denim Filipiniana",
      "Sinamay Sculpted Dress",
      "Tinsel Fiesta Coat",
      "Packaging-Foil Jumpsuit",
      "Ribbon-Weave Cocktail Dress",
      "Plastic-Flower Opera Coat",
      "Cardboard Terno Sleeves",
      "Bottle-Label Ruffle Skirt",
      "Scrap-Fabric Train",
      "Sinamay Fan Skirt",
      "Foil Sarimanok Cape",
      "Coffee-Sachet Opera Gloves",
      "Paper-Lace Barong Coat",
    ],
    makeover: [
      "House of Sampaguita",
      "The Harana Sisters",
      "House of Perlas",
      "The Manila Muses",
      "The Parol Family",
      "House of Birit",
      "The Terno Twins",
      "The Fiesta Sisters",
      "House of Sinta",
      "The Kanto Queens",
      "House of Sinag",
      "The Maynila Dolls",
      "The Banig Beauties",
      "House of Tala",
      "The Bayani Sisters",
      "The Sampaloc Sweethearts",
      "The Divisoria Divas",
      "House of Mutya",
      "The Dalisay Dolls",
      "The Sari-Sari Sisters",
      "House of Amihan",
      "The Harana Honeys",
      "House of Habagat",
      "The Reyna Sisters",
    ],
    dance: [
      "Fiesta Opening Number",
      "Manila Disco Break",
      "Jeepney Stop-and-Go",
      "Perya Dance Break",
      "Barangay Street Party",
      "OPM Concert Encore",
      "Festival Fan Formation",
      "Afterparty Floorwork",
      "Terno-Inspired Armwork",
      "Videoke Backup Dancer",
      "Merienda Dance Break",
      "Birit Power Ballad",
      "Sampaguita Slow Groove",
      "Midnight Club Routine",
      "Santacruzan Procession",
      "Palengke Hustle",
      "Sunset Beach Routine",
      "Pop-Star Dance Practice",
      "Neon Kanto Footwork",
      "Grand Finale Eight-Count",
      "Bamboo-Pole Footwork",
      "Parol Lantern Formation",
      "School-Reunion Dance-Off",
      "Barrio Disco Finale",
    ],
    talent: [
      "Live Vocals",
      "Comedy Magic",
      "Spoken-Word Poetry",
      "Fan Dance",
      "Drum Performance",
      "Quick-Change Act",
      "Stand-Up Comedy",
      "Dance Medley",
      "Puppet Comedy",
      "Piano and Vocals",
      "Original Rap",
      "Drag Aerobics",
      "Fashion Reveal",
      "Character Monologue",
      "Percussion with Props",
      "Acrobatic Dance",
      "Comedy Cooking Demo",
      "Ukulele Serenade",
      "Theatrical Lip Sync",
      "Ballroom Showcase",
      "Shadow-Puppet Storytelling",
      "Beatbox and Rap",
      "Violin and Dance",
      "Comedy Ventriloquism",
    ],
    improv: [
      "Barangay Advice Hotline",
      "Missing Crown News Report",
      "Palengke Shopping Channel",
      "Late-Night Videoke Host",
      "Fiesta Talent Interview",
      "Teleserye Reunion Special",
      "Sari-Sari Store Debate",
      "Showbiz Press Conference",
      "Traffic Report from EDSA",
      "Beauty-Parlor Confessions",
      "Morning Merienda Show",
      "Pageant Backstage Interview",
      "Perya Prize Announcement",
      "Wedding Reception Host",
      "Celebrity Cooking Segment",
      "Midnight Dedication Hour",
      "Ukay-Ukay Fashion Report",
      "Neighborhood Talent Search",
      "Commuter Complaint Hotline",
      "The Surprise Guest Interview",
      "The Lost Balikbayan Box",
      "The Overbooked Resort Desk",
      "Fiesta Cooking Commentary",
      "The Barangay Radio Quiz",
    ],
    roast: [
      "The Opening Monologue",
      "The Fashion Files",
      "The Pageant Receipts",
      "The Backstage Stories",
      "The Crown Inspection",
      "The Wig Department",
      "The Reunion Report",
      "The Roast Toast",
      "The Entrance-Line Review",
      "The Judge's Chair",
      "The Lip-Sync Commentary",
      "The Runway Recap",
      "The Talent Show Report",
      "The Workroom Minutes",
      "The Elimination Diary",
      "The Makeup Audit",
      "The Rehearsal Report",
      "The Sash Inspection",
      "The Afterparty Speech",
      "The Closing Roast",
      "The Pageant Q and A Review",
      "The Choreography Check",
      "The Costume Closet Report",
      "The Grand Finale Toast",
    ],
  };
  const RUSICAL_ROLES = {
    Dragna: [
      "Dragna, the Reluctant Hero",
      "Ding, the Quick-Witted Sidekick",
      "The Shape-Shifting Villain",
      "The Jeepney Driver with a Secret",
      "The Retired Superhero",
      "The Mayor of Mayhem",
      "The Street-Market Witness",
      "The Missing Stone Keeper",
      "The Newsroom Anchor",
      "The Neighborhood Lookout",
      "The Villain's Wardrobe Assistant",
      "The Rooftop Singer",
      "The Runaway Scientist",
      "The Masked Rival",
      "The Barangay Captain",
      "The Rescue Hotline Operator",
      "The Power-Hungry Socialite",
      "The Superhero Superfan",
      "The Mysterious Grandmother",
      "The Disco-Ball Inventor",
      "The Villain's Nervous Guard",
      "The City Hall Insider",
      "The Midnight Radio DJ",
      "The Final-Battle Narrator",
    ],
    "Bongga Ka Gay!": [
      "The First-Time Pageant Queen",
      "The Reigning Barangay Queen",
      "The Backstage Makeup Artist",
      "The Overbooked Pageant Host",
      "The Rival from the Next Purok",
      "The Runaway Gown Designer",
      "The Karaoke Champion",
      "The Proud Stage Mother",
      "The Strict Dance Captain",
      "The Sash Maker",
      "The Secret Balladeer",
      "The Nervous Escort",
      "The Crown Sponsor",
      "The Comeback Contestant",
      "The Beauty-Parlor Owner",
      "The Neighborhood Choreographer",
      "The Fan-Club President",
      "The Talent-Show Emcee",
      "The Local Radio Reporter",
      "The Flower-Stall Vendor",
      "The Pageant Photographer",
      "The Retired Beauty Queen",
      "The Late-Arriving Judge",
      "The Curtain-Call Diva",
    ],
    "Ang Unang Zsa-Zsa: The Rusical": [
      "Zsa-Zsa, the New Heroine",
      "The Salon Apprentice",
      "The Cosmic Beauty Queen",
      "The Alien Commander",
      "The Loyal Best Friend",
      "The Neighborhood Heartthrob",
      "The Magical Stone Guardian",
      "The Fortune-Telling Aunt",
      "The Disco-Planet Ambassador",
      "The Salon Landlord",
      "The Intergalactic Broadcaster",
      "The Reluctant Royal Guard",
      "The Glitter-Fueled Inventor",
      "The Cosmic Fashion Critic",
      "The Barangay Rescue Volunteer",
      "The Alien Dance Captain",
      "The Beauty-School Rival",
      "The Lost Space Tourist",
      "The Emergency Videoke Host",
      "The Suspicious Client",
      "The Galactic Crown Collector",
      "The Neighborhood Storyteller",
      "The Time-Traveling Stylist",
      "The Finale Showgirl",
    ],
  };
  function assignmentPool(challenge, title) {
    if (challenge.id === "snatch") return CELEBRITIES;
    if (challenge.id === "lalaparuza")
      return SONGS.map((track) => `${track.title} / ${track.artist}`);
    if (challenge.id === "rusical") return RUSICAL_ROLES[title] || ROLES;
    if (challenge.id === "girlgroup") return girlGroupTeams(title);
    return CHALLENGE_ASSIGNMENTS[challenge.id] || ROLES;
  }
  function drawAssignments(s, challenge, title, count) {
    const pool = [...new Set(assignmentPool(challenge, title))];
    const canonical = (value) =>
      challenge.id === "snatch" ? CELEBRITY_ALIASES[value] || value : value;
    const used = new Set();
    for (const ep of s.episodes.filter((ep) => ep.challenge?.id === challenge.id)) {
      const roles = ep.casting.map((row) => canonical(row.role));
      for (const role of challenge.id === "girlgroup" ? [...new Set(roles)] : roles) {
        if (!pool.includes(role)) continue;
        if (used.size === pool.length) used.clear();
        used.add(role);
      }
    }
    const selected = [];
    while (selected.length < count) {
      let available = pool.filter((role) => !used.has(role) && !selected.includes(role));
      if (!available.length) {
        used.clear();
        available = pool.filter((role) => !selected.includes(role));
      }
      const role = pick(s, available.length ? available : pool);
      selected.push(role);
      used.add(role);
    }
    return selected;
  }
  function casting(s, challenge, ids, title) {
    if (challenge.id === "girlgroup") {
      const order = shuffle(s, ids),
        cut = Math.ceil(ids.length / 2),
        teams = drawAssignments(s, challenge, title, 2);
      return order.map((id, i) => ({ id, role: teams[i < cut ? 0 : 1] }));
    }
    if (challenge.id === "lalaparuza") return ids.map((id) => ({ id, role: "Survival Lip Sync" }));
    const choices = drawAssignments(s, challenge, title, ids.length);
    return ids.map((id, index) => ({ id, role: choices[index] }));
  }
  function makeEpisode(s, kind, participants) {
    return {
      number: s.episodes.length + 1,
      kind,
      participants: [...participants],
      activeBefore: [...s.active],
      placements: {},
      lipSyncs: [],
      eliminated: [],
      returned: [],
      starAwards: [],
      blocked: null,
      dialogue: dialogue(s, participants),
      completed: false,
    };
  }
  function chooseReturnSlot(s) {
    if (s.queens.length < 8 || s.queens.length > 20) return null;
    const latest = s.queens.length - s.finaleSize;
    if (latest < 3) return null;
    const scheduling = { rng: (Math.imul(s.seed >>> 0, 2654435761) ^ 0x3a915bd7) >>> 0 || 1234567 };
    return 3 + Math.floor(random(scheduling) * (latest - 2));
  }
  function returnEligible(s) {
    return (
      !s.returnDone &&
      s.options.returning !== "None" &&
      optionAllowed(s.options.season, "returning", s.options.returning, s.queens.length) &&
      returnCandidates(s).length >= 3 &&
      !(s.groups.length === 2 && s.competitionCount < 2)
    );
  }
  function returnDue(s) {
    if (!returnEligible(s)) return false;
    const eliminated = returnCandidates(s).length;
    if (eliminated < 3) return false;
    if (
      !Number.isInteger(s.returnAtEliminated) ||
      s.returnAtEliminated < 3 ||
      s.returnAtEliminated > s.queens.length - s.finaleSize
    )
      s.returnAtEliminated = chooseReturnSlot(s);
    return s.returnAtEliminated !== null && eliminated >= s.returnAtEliminated;
  }
  function returnCandidates(s) {
    const known = new Set(s.queens.map((q) => q.id));
    const history = [...s.episodes].reverse().flatMap((ep) => [...ep.eliminated].reverse());
    return [...new Set([...history, ...[...s.eliminated].reverse()])].filter(
      (id) => known.has(id) && !s.active.includes(id),
    );
  }
  function ensureReturnSwap(s, ep) {
    if (ep.kind !== "return" || ep.method !== "LaLaPaRuZa" || ep.completed || !ep.returnWinner)
      return null;
    if (ep.returnSwap) return ep.returnSwap;
    const participants = new Set(ep.returnEntrants || ep.tournament?.rounds[0]?.entrants || []);
    const candidates = ep.activeBefore.filter(
      (id) => s.active.includes(id) && !participants.has(id),
    );
    if (!candidates.length) return null;
    const selection = {
      rng: ((s.seed >>> 0) ^ Math.imul(ep.number, 2246822519) ^ 0x4f1bbcdc) >>> 0 || 1234567,
    };
    const choice = candidates
      .map((id) => ({
        id,
        preference:
          -relationship(s, ep.returnWinner, id) * 0.65 + ppe(s, id) * 7 + random(selection) * 35,
      }))
      .sort((a, b) => b.preference - a.preference)[0].id;
    ep.returnSwap = { chooser: ep.returnWinner, candidates, choice, phase: "intro" };
    ep.eliminated = [choice];
    ep.placements[choice] = "ELIM";
    return ep.returnSwap;
  }
  function prepareReturn(s) {
    const ep = makeEpisode(
      s,
      "return",
      s.queens.map((q) => q.id),
    );
    ep.method = s.options.returning;
    ep.candidates = returnCandidates(s);
    const latest = [...s.episodes]
      .reverse()
      .find((ep) => ep.kind === "competition" && ep.eliminated.length);
    ep.latestEliminated = (latest?.eliminated || []).filter((id) => ep.candidates.includes(id));
    ep.votes = [];
    if (ep.method === "Choose who returns") {
      ep.title = "The Comeback Pass";
      ep.returnMode = "choice";
      ep.needsChoice = true;
      ep.returnWinner = null;
    } else if (ep.method === "Remaining Queens Vote") {
      ep.title = "The Werk Room Ballot";
      ep.returnMode = "vote";
      for (const voter of s.active) {
        const preference = ep.candidates
          .map((id) => ({ id, score: relationship(s, voter, id) + random(s) * 35 }))
          .sort((a, b) => b.score - a.score);
        ep.votes.push({ voter, choice: preference[0].id });
      }
      const counts = Object.fromEntries(
        ep.candidates.map((id) => [id, ep.votes.filter((v) => v.choice === id).length]),
      );
      ep.returnWinner = shuffle(s, ep.candidates).sort((a, b) => counts[b] - counts[a])[0];
    } else {
      ep.title = RETURN_LALAPARUZA_TITLE;
      ep.returnRulesVersion = 2;
      ep.returnMode = s.queens.length >= 8 ? "bracket" : "showdown";
      const defenders = shuffle(s, s.active).slice(
        0,
        Math.min(Math.max(0, 8 - ep.candidates.length), s.active.length - 1),
      );
      ep.returnEntrants = shuffle(
        s,
        ep.returnMode === "bracket" ? [...ep.candidates, ...defenders] : ep.candidates,
      );
      ep.defenders = ep.returnEntrants.filter((id) => s.active.includes(id));
      ep.openingMatches = [];
      ep.openingByes = [];
      if (ep.returnEntrants.length === 1) {
        ep.returnWinner = ep.returnEntrants[0];
        ep.soloReturn = true;
      } else {
        const tournament = createTournament(s, ep, ep.returnEntrants, "return");
        ep.openingMatches = tournament.rounds[0].matchIndexes.map((index) => [
          ...ep.lipSyncs[index].participants,
        ]);
        const winner = ep.lipSyncs.at(-1).winners[0];
        ep.returnWinner = ep.candidates.includes(winner) ? winner : null;
        ep.defendingWinner = ep.returnWinner ? null : winner;
      }
      ensureReturnSwap(s, ep);
    }
    return ep;
  }
  function chooseReturn(s, id) {
    const ep = s.current;
    if (
      !ep ||
      ep.kind !== "return" ||
      !ep.needsChoice ||
      !ep.candidates.includes(id) ||
      !returnCandidates(s).includes(id)
    )
      throw new Error("Choose an eligible eliminated queen.");
    ep.returnWinner = id;
    ep.needsChoice = false;
  }
  function chooseEpisodeTwist(s, ep) {
    if (
      s.options.season !== "Regular" ||
      ep.kind !== "competition" ||
      ep.nonElimination ||
      ep.challenge.id === "lalaparuza"
    )
      return null;
    const remainingEliminations = s.active.length - s.finaleSize;
    if (remainingEliminations < 1) return null;
    const shantay = s.options.doubleShantay === "Double Shantay" && !s.twists.usedShantay;
    const sashay =
      s.options.doubleSashay === "Double Sashay" &&
      !s.twists.usedSashay &&
      remainingEliminations >= 2;
    if (shantay && sashay && remainingEliminations === 2) return "Double shantay";
    const candidates = [];
    if (shantay && random(s) < 1 / remainingEliminations) candidates.push("Double shantay");
    if (sashay && random(s) < 1 / (remainingEliminations - 1)) candidates.push("Double sashay");
    if (candidates.length === 0) return null;
    return candidates.length === 1 ? candidates[0] : pick(s, candidates);
  }
  function scoreCompetition(s, ep) {
    const c = ep.challenge;
    if (c.id === "lalaparuza") {
      prepareSurvivalTournament(s, ep);
      return;
    }
    ep.scores = ep.participants.map((id) => {
      const q = queen(s, id);
      const performance =
        q.skills[c.skill] * 0.38 + random(s) * 62 + (ep.mini.winner === id ? 2 : 0);
      const runway = q.skills.fashion * 0.38 + random(s) * 62;
      return {
        id,
        performance: Math.round(performance),
        runway: Math.round(runway),
        total: performance * 0.8 + runway * 0.2,
      };
    });
    if (c.id === "girlgroup") {
      const groups = [...new Set(ep.casting.map((cast) => cast.role))];
      ep.teamScores = groups
        .map((name) => {
          const ids = ep.casting.filter((cast) => cast.role === name).map((cast) => cast.id);
          return {
            name,
            ids,
            score:
              ep.scores.filter((row) => ids.includes(row.id)).reduce((a, row) => a + row.total, 0) /
              ids.length,
          };
        })
        .sort((a, b) => b.score - a.score);
      ep.scores.forEach((row) => {
        if (ep.teamScores[0].ids.includes(row.id)) row.total += 4;
      });
    }
    ep.ranking = ep.scores
      .filter((row) => !(ep.guestIds || []).includes(row.id))
      .sort((a, b) => b.total - a.total)
      .map((row) => row.id);
    for (const id of ep.participants)
      ep.placements[id] = (ep.guestIds || []).includes(id) ? "GUEST" : "SAFE";
    const top = ep.ranking[0];
    const forWin = s.options.season !== "Regular" || ep.nonElimination;
    const highCount = ep.ranking.length >= 7 && !forWin ? 2 : ep.ranking.length >= 5 ? 1 : 0;
    if (
      s.options.season === "All Winners" ||
      ep.nonElimination ||
      s.options.season === "Lipsync For Your Legacy"
    ) {
      const topTwo = ep.ranking.slice(0, 2);
      const match = battle(s, topTwo, "Lip Sync for the Win", ep);
      ep.placements[match.winners[0]] = "WIN";
      ep.placements[match.losers[0]] = "TOP2";
      for (const id of ep.ranking.slice(2, 2 + highCount)) ep.placements[id] = "HIGH";
      if (s.options.season === "All Winners") {
        ensureStarAwards(s, ep);
        const targets =
          s.competitionCount + 1 < s.allWinnersRounds
            ? ep.participants.filter((id) => !topTwo.includes(id))
            : [];
        ep.blocked = targets.length
          ? targets
              .map((id) => ({
                id,
                score:
                  -relationship(s, match.winners[0], id) * 0.65 + s.stars[id] * 12 + random(s) * 40,
              }))
              .sort((a, b) => b.score - a.score)[0].id
          : null;
        ep.note =
          "The top two earn a star unless blocked. An unblocked lip-sync winner earns one additional star. A block applies at the queen's next scored appearance. Nobody is eliminated.";
      } else if (!ep.nonElimination) {
        const bottom = ep.ranking.slice(-2);
        const chooser = match.winners[0];
        const preference = bottom.map((id) => ({
          id,
          score: -relationship(s, chooser, id) + ppe(s, id) * 7 + random(s) * 35,
        }));
        ep.eliminated = [preference.sort((a, b) => b.score - a.score)[0].id];
        bottom.forEach((id) => {
          ep.placements[id] = "BTM2";
        });
        ep.placements[ep.eliminated[0]] = "ELIM";
        ep.lipstick = { chooser, choice: ep.eliminated[0], candidates: bottom };
        ep.note =
          "The top-two lip-sync winner chooses one of the bottom two to eliminate. Relationships and strategy influence the lipstick.";
      }
    } else {
      ep.placements[top] = "WIN";
      ep.ranking.slice(1, 1 + highCount).forEach((id) => {
        ep.placements[id] = "HIGH";
      });
      const bottom = ep.ranking.slice(-2),
        match = battle(s, bottom, "Lip Sync for Your Life", ep);
      bottom.forEach((id) => {
        ep.placements[id] = "BTM2";
      });
      const twist = chooseEpisodeTwist(s, ep);
      if (twist === "Double shantay") {
        ep.twist = "Double shantay";
        match.winners = [...bottom];
        match.losers = [];
        match.outcome = "double-shantay";
      } else if (twist === "Double sashay") {
        ep.twist = "Double sashay";
        ep.eliminated = [...bottom];
        match.winners = [];
        match.losers = [...bottom];
        match.outcome = "double-sashay";
        bottom.forEach((id) => {
          ep.placements[id] = "ELIM";
        });
      } else {
        ep.eliminated = [...match.losers];
        ep.placements[match.losers[0]] = "ELIM";
      }
    }
    if (s.options.season !== "All Winners" && c.id !== "lalaparuza") {
      const hasBottomTwo = ep.ranking.some((id) => ["BTM2", "ELIM"].includes(ep.placements[id]));
      const low = ep.ranking.at(hasBottomTwo ? -3 : -1);
      if (low && ep.placements[low] === "SAFE") ep.placements[low] = "LOW";
    }
  }
  function ensureFinaleJudging(s, ep) {
    if (
      ep.completed ||
      ep.kind !== "competition" ||
      ep.split ||
      s.options.season === "All Winners" ||
      ep.challenge?.id === "lalaparuza"
    )
      return;
    const castSize = ep.activeBefore?.length ?? s.active.length;
    const beforeFinale =
      castSize <= s.finaleSize + 1 || castSize - ep.eliminated.length === s.finaleSize;
    if (!beforeFinale) return;
    ep.participants.forEach((id) => {
      if (["SAFE", "LOW"].includes(ep.placements[id])) ep.placements[id] = "HIGH";
    });
  }
  function tournamentMatches(ep) {
    let round = 1;
    const seen = new Set();
    return ep.lipSyncs.map((match, index) => {
      if (match.participants.some((id) => seen.has(id))) {
        round++;
        seen.clear();
      }
      match.participants.forEach((id) => seen.add(id));
      return {
        match,
        round: match.tournamentRound || match.returnRound || round,
        final: Boolean(match.isTournamentFinal || index === ep.lipSyncs.length - 1),
      };
    });
  }
  function survivalByes(ep, rounds) {
    if (ep.survivalByes) return ep.survivalByes;
    let unsafe = [...ep.participants];
    const byes = [];
    for (const round of [...new Set(rounds.map((row) => row.round))]) {
      const matches = rounds.filter((row) => row.round === round).map((row) => row.match);
      const played = new Set(matches.flatMap((match) => match.participants));
      unsafe.filter((id) => !played.has(id)).forEach((id) => byes.push({ id, round }));
      unsafe = matches.flatMap((match) => match.losers);
    }
    return byes;
  }
  function trackPlacement(ep, id) {
    const status = ep.placements[id];
    const returning = ep.kind === "return" && ep.method === "LaLaPaRuZa";
    const challenge =
      ep.kind === "competition" &&
      ep.challenge?.id === "lalaparuza" &&
      ep.lipSyncs.some((match) => match.tournamentRound || /lalaparuza/i.test(match.type));
    if (returning || challenge) {
      const rounds = tournamentMatches(ep);
      const last = [...rounds].reverse().find(({ match }) => match.participants.includes(id));
      const ordinal = (number) =>
        `${number}${number % 100 >= 11 && number % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[number % 10] || "th"}`;
      const bye = challenge ? survivalByes(ep, rounds).find((bye) => bye.id === id) : null;
      if (bye && (!last || bye.round > last.round))
        return {
          status: "WIN-RND",
          label: `WIN ${ordinal(bye.round)} RND`,
          note: "Advanced With A Bye",
        };
      if (returning && ep.returnWinner === id)
        return {
          status: "WIN/RTRN",
          note: "Won The Comeback; This Special Episode Does Not Affect PPE",
        };
      if (returning && ep.defendingWinner === id)
        return {
          status: "WIN",
          note: "Defended Her Place; This Special Episode Does Not Affect PPE",
        };
      if (last) {
        if (returning && last.match.losers.includes(id))
          return {
            status: "LOST-RND",
            label: last.final ? "Lost Final RND" : `Lost ${ordinal(last.round)} RND`,
            note: ep.candidates.includes(id)
              ? "The Comeback Ends Here; PPE Unchanged"
              : "Lost This Match But Remains In The Race; PPE Unchanged",
          };
        if (challenge) {
          if (ep.eliminated.includes(id)) return { status: "ELIM" };
          if (last.match.winners.includes(id))
            return {
              status: last.final ? "WIN-LAST-BTM2" : "WIN-RND",
              label: last.final ? "WIN Last RND/BTM 2" : `WIN ${ordinal(last.round)} RND`,
            };
        }
      }
    }
    return { status: status || (ep.activeBefore?.includes(id) ? "RUN" : null) };
  }
  function starAward(ep, id) {
    if (!ep.starAwards?.includes(id)) return 0;
    return ep.starAwardAmounts?.[id] ?? 1;
  }
  function scoredQueens(ep) {
    return new Set(ep.ranking || ep.participants.filter((id) => !ep.guestIds?.includes(id)));
  }
  function pendingBlockIds(s, ep) {
    const pending = new Set();
    const previous = s.episodes.filter(
      (episode) => episode.kind === "competition" && episode.number < ep.number,
    );
    for (const episode of previous) {
      for (const id of scoredQueens(episode)) pending.delete(id);
      if (episode.blocked) pending.add(episode.blocked);
    }
    const scored = scoredQueens(ep);
    return [...pending].filter((id) => scored.has(id));
  }
  function blockedQueens(s, ep) {
    if (s.options.season !== "All Winners" || ep.kind !== "competition") return [];
    const scored = scoredQueens(ep);
    if (ep.blockedAtStartIds) return ep.blockedAtStartIds.filter((id) => scored.has(id));
    if (ep.blockedAtStart !== undefined)
      return ep.blockedAtStart && scored.has(ep.blockedAtStart) ? [ep.blockedAtStart] : [];
    return pendingBlockIds(s, ep);
  }
  function ensureStarAwards(s, ep) {
    if (s.options.season !== "All Winners" || ep.kind !== "competition" || ep.completed) return;
    if (ep.starBlockVersion !== 1) {
      const topTwo = ep.ranking.slice(0, 2);
      ep.blockedAtStartIds = pendingBlockIds(s, ep);
      ep.blockedAtStart = ep.blockedAtStartIds[0] || null;
      ep.deniedStars = topTwo.filter((id) => ep.blockedAtStartIds.includes(id));
      ep.deniedStar = ep.deniedStars[0] || null;
      ep.starAwards = topTwo.filter((id) => !ep.blockedAtStartIds.includes(id));
      ep.starAwardAmounts = null;
      ep.starBlockVersion = 1;
    }
    if (ep.starAwardAmounts) return;
    const winner = ep.lipSyncs.find((match) => /for the win/i.test(match.type))?.winners[0];
    ep.starAwardAmounts = Object.fromEntries(
      ep.starAwards.map((id) => [id, id === winner ? 2 : 1]),
    );
  }
  function ensureLipstickChoices(s, ep) {
    if (!ep.lipstick || ep.completed) return ep.lipstick || null;
    const lipstick = ep.lipstick;
    if (lipstick.loserChooser && lipstick.candidates.includes(lipstick.loserChoice))
      return lipstick;
    const match = ep.lipSyncs.find(
      (match) => match.winners.includes(lipstick.chooser) && /for the win/i.test(match.type),
    );
    const chooser = match?.losers[0];
    if (!chooser) return lipstick;
    const selection = {
      rng: ((s.seed >>> 0) ^ Math.imul(ep.number, 2246822519) ^ 0x3c6ef372) >>> 0 || 1234567,
    };
    const choices = lipstick.candidates.map((id) => ({
      id,
      score: -relationship(s, chooser, id) + ppe(s, id) * 7 + random(selection) * 35,
    }));
    lipstick.loserChooser = chooser;
    lipstick.loserChoice = choices.sort((a, b) => b.score - a.score)[0].id;
    return lipstick;
  }
  const CRITIQUE_FOCUS = {
    girlgroup: {
      focus: "musicality and group chemistry",
      strength: "Your musicality, choreography, and connection with the group came together.",
      refinement: "Make the transitions cleaner and keep your energy consistent.",
      weakness: "Uneven timing and energy kept the group performance from feeling cohesive.",
    },
    snatch: {
      focus: "character and comic timing",
      strength: "The character was clear, the timing was sharp, and the jokes landed.",
      refinement: "Make the character more specific and give the punchlines more room to land.",
      weakness: "The character lost definition, and the jokes struggled to land.",
    },
    rusical: {
      focus: "character work and stage presence",
      strength: "Your character choices and stage presence carried the number.",
      refinement: "Keep the character clear through the movement and transitions.",
      weakness: "The character and movement did not come together cleanly.",
    },
    design: {
      focus: "construction and styling",
      strength:
        "The construction supported your idea, and the styling gave it a clear point of view.",
      refinement: "Refine the fit and finish so the details support the silhouette.",
      weakness: "The construction and finish kept the design from looking resolved.",
    },
    acting: {
      focus: "character and scene work",
      strength: "Your character felt specific, and your choices worked with the scene.",
      refinement: "Stay in character between lines and make your reactions more deliberate.",
      weakness: "The character and reactions were inconsistent, which weakened the scene.",
    },
    advert: {
      focus: "concept and delivery",
      strength: "The concept was clear, and your delivery made the product memorable.",
      refinement: "Keep the message focused and tighten the delivery.",
      weakness: "The message became unclear, and the delivery did not sell the concept.",
    },
    makeover: {
      focus: "family resemblance and styling",
      strength: "The family resemblance was clear, and the styling connected both looks.",
      refinement: "Make the shared details more deliberate and refine the finish on both looks.",
      weakness: "The connection between the looks was unclear, and the finish needed work.",
    },
    dance: {
      focus: "timing and choreography",
      strength: "Your timing and movement made the choreography look confident.",
      refinement: "Clean up the transitions and carry the same energy through every count.",
      weakness: "Uneven timing and transitions made the choreography look uncertain.",
    },
    talent: {
      focus: "talent and presentation",
      strength: "The act showed a clear skill, and you knew how to present it.",
      refinement: "Tighten the pacing and give the act a stronger finish.",
      weakness: "The act needed clearer structure and more control in the execution.",
    },
    improv: {
      focus: "improvisation and timing",
      strength: "You listened, reacted, and built on the scene without losing the joke.",
      refinement: "Commit to the choices and make the reactions quicker.",
      weakness: "The reactions were hesitant, and the scene lost momentum.",
    },
    roast: {
      focus: "joke writing and delivery",
      strength: "The jokes had clear setups, and your delivery let the punchlines land.",
      refinement: "Tighten the setups and give the strongest jokes more room.",
      weakness: "Long setups and uneven delivery kept the punchlines from landing.",
    },
    lalaparuza: {
      focus: "musicality and stage presence",
      strength: "Your musicality and stage presence gave the performance a clear shape.",
      refinement: "Make the movement more deliberate and stay connected to the music.",
      weakness: "The movement and musicality did not connect consistently.",
    },
  };
  function critique(ep, id) {
    const row = ep.scores?.find((score) => score.id === id);
    if (!row)
      return {
        performance: "No challenge performance was scored for this appearance.",
        runway: "No runway score was recorded for this appearance.",
        overall: "",
      };
    const focus = CRITIQUE_FOCUS[ep.challenge?.id] || {
      focus: "challenge delivery",
      strength: "Your choices were clear, and the delivery felt controlled.",
      refinement: "Make the choices more specific and refine the execution.",
      weakness: "The idea needed clearer choices and more controlled execution.",
    };
    const field = ep.scores.filter((score) => ep.placements[score.id] !== "GUEST");
    const lower = field.filter((score) => score.performance < row.performance).length;
    const equal = field.filter((score) => score.performance === row.performance).length;
    const percentile =
      field.length > 1 ? (lower + Math.max(0, equal - 1) / 2) / (field.length - 1) : 1;
    const strongOverall =
      ep.challenge?.id !== "lalaparuza" && ["WIN", "TOP2", "HIGH"].includes(ep.placements[id]);
    const weakerOverall = ["LOW", "BTM2", "ELIM"].includes(ep.placements[id]);
    let performance;
    if (row.performance >= 85)
      performance = `${focus.strength} It felt fully realized from start to finish.`;
    else if (row.performance >= 70)
      performance = `${focus.strength} A little more detail would make it even sharper.`;
    else if (strongOverall && percentile >= 0.6)
      performance = `Your work on ${focus.focus} stood out within this cast. ${focus.refinement}`;
    else if (row.performance >= 60)
      performance = `Your work on ${focus.focus} gave this a solid foundation. ${focus.refinement}`;
    else if (row.performance >= 45)
      performance = `There was a clear idea, but the execution was uneven. ${focus.refinement}`;
    else performance = `${focus.weakness} ${focus.refinement}`;
    const runway =
      row.runway >= 85
        ? "This is a complete look. The silhouette, styling, and finish all work together."
        : row.runway >= 70
          ? "The styling is confident and the look reads clearly. A few finishing details could be cleaner."
          : row.runway >= 50
            ? "The look is coherent, though the styling and finish could go further."
            : "The silhouette and finish need work. The look does not feel fully resolved.";
    let overall = "";
    if (ep.challenge?.id !== "lalaparuza") {
      if (ep.placements[id] === "GUEST")
        overall = "This encore receives feedback only; it does not add PPE points or stars.";
      else if (strongOverall && row.performance >= 60 && row.runway < 50)
        overall =
          "Your challenge work carried the stronger part of the package and outweighed the weaker runway in the combined result.";
      else if (strongOverall && row.performance < 60 && row.runway >= 70)
        overall =
          "Your runway lifted your combined result, while the challenge performance still has room to grow.";
      else if (strongOverall && row.performance < 70 && row.runway < 70)
        overall =
          "There is still room to polish this package, but your combined showing held up strongly within this cast.";
      else if (strongOverall)
        overall =
          "Taken together, your challenge and runway were among the stronger overall showings tonight.";
      else if (weakerOverall && row.performance >= 70 && row.runway < 50)
        overall = "Your runway lowered the combined result despite the stronger challenge work.";
      else if (weakerOverall && row.runway >= 70 && row.performance < 60)
        overall =
          "The runway was the stronger part of the presentation, but the challenge carries more weight in the combined result.";
      else if (weakerOverall && row.performance >= 60 && row.runway >= 50)
        overall =
          "There were strengths here, but other queens delivered stronger combined showings tonight.";
      else if (weakerOverall)
        overall = "The gaps in the challenge and runway added up in your combined result.";
      else
        overall =
          "There were clear strengths, with room to bring the challenge and runway together more consistently.";
      if (
        ep.challenge?.id === "girlgroup" &&
        row.total - (row.performance * 0.8 + row.runway * 0.2) > 1
      )
        overall += " Your team's stronger group result also contributed to your overall standing.";
    }
    return { performance, runway, overall };
  }
  function ensureCritiqueOrder(s, ep) {
    const valid =
      Array.isArray(ep.critiqueOrder) &&
      ep.critiqueOrder.length === ep.participants.length &&
      new Set(ep.critiqueOrder).size === ep.participants.length &&
      ep.critiqueOrder.every((id) => ep.participants.includes(id));
    if (!valid) {
      const presentation = {
        rng: ((s.seed >>> 0) ^ Math.imul(ep.number, 2654435761) ^ 0x6d2b79f5) >>> 0 || 1234567,
      };
      ep.critiqueOrder = shuffle(presentation, ep.participants);
    }
    return ep.critiqueOrder;
  }
  function prepareFinale(s) {
    const ep = makeEpisode(s, "finale", s.active);
    ep.title = `The Grand Finale: Top ${s.finaleSize}`;
    ep.mini = null;
    ep.runway = "Coronation Eleganza";
    ep.scores = ep.participants.map((id) => ({
      id,
      runway: Math.round(queen(s, id).skills.fashion * 0.38 + random(s) * 62),
    }));
    let finalTwo;
    if (ep.participants.length === 4) {
      const seeds = shuffle(s, ep.participants);
      finalTwo = [
        battle(s, seeds.slice(0, 2), "Round 1 Finale", ep).winners[0],
        battle(s, seeds.slice(2), "Round 2 Finale", ep).winners[0],
      ];
    } else {
      const match = battle(s, ep.participants, "Top 3 Showdown", ep);
      finalTwo = match.scores.slice(0, 2).map((q) => q.id);
      match.winners = [...finalTwo];
      match.losers = match.scores.slice(2).map((q) => q.id);
    }
    const crown = battle(s, finalTwo, "Lip Sync for the Crown", ep);
    ep.winner = crown.winners[0];
    ep.runnerUp = crown.losers[0];
    ep.participants.forEach((id) => {
      ep.placements[id] =
        id === ep.winner ? "WINNER" : id === ep.runnerUp ? "RUNNERUP" : "FINALIST";
    });
    const eligible = s.queens.map((q) => q.id).filter((id) => id !== ep.winner);
    ep.mcVotes = s.queens.map((voter) => {
      const candidates = eligible.filter((id) => id !== voter.id);
      const scores = candidates.map((id) => ({
        id,
        score: relationship(s, voter.id, id) + random(s) * 25,
      }));
      return { voter: voter.id, choice: scores.sort((a, b) => b.score - a.score)[0].id };
    });
    const counts = Object.fromEntries(
      eligible.map((id) => [id, ep.mcVotes.filter((v) => v.choice === id).length]),
    );
    ep.missCongeniality = shuffle(s, eligible).sort((a, b) => counts[b] - counts[a])[0];
    return ep;
  }
  function prepareEpisode(s) {
    if (s.status === "complete") return null;
    s.options = normalizeOptions(s.options, s.queens.length);
    if (s.twists) {
      s.twists.shantay = s.options.doubleShantay === "Double Shantay";
      s.twists.sashay = s.options.doubleSashay === "Double Sashay";
    }
    if (s.current && !s.current.completed) {
      if (s.current.kind === "return" && !returnEligible(s)) s.current = null;
      else {
        ensureFinaleJudging(s, s.current);
        ensureStarAwards(s, s.current);
        return s.current;
      }
    }
    let ep;
    if (
      s.options.season === "All Winners" &&
      s.competitionCount >= s.allWinnersRounds &&
      s.active.length > s.finaleSize
    ) {
      ep = makeEpisode(s, "qualifier", s.active);
      ep.title = "The Stars Decide";
      ep.order = shuffle(s, s.active).sort(
        (a, b) => s.stars[b] - s.stars[a] || ppe(s, b) - ppe(s, a) || wins(s, b) - wins(s, a),
      );
      ep.finalists = ep.order.slice(0, s.finaleSize);
      ep.eliminated = ep.order.slice(s.finaleSize);
      ep.note =
        "Stars decide the finalists. Ties use PPE, challenge wins, then a seeded random draw. This qualification is not a scored challenge.";
      ep.participants.forEach((id) => {
        ep.placements[id] = ep.finalists.includes(id) ? "FINALIST" : "CUT";
      });
    } else if (returnDue(s)) ep = prepareReturn(s);
    else if (
      s.readingDone &&
      !(s.groups.length === 2 && s.competitionCount < 2) &&
      s.active.length === s.finaleSize &&
      (s.options.season !== "All Winners" || s.competitionCount >= s.allWinnersRounds)
    )
      ep = prepareFinale(s);
    else {
      const split = s.groups.length === 2 && s.competitionCount < 2;
      let ids = split
        ? s.groups[s.competitionCount].filter((id) => s.active.includes(id))
        : [...s.active];
      const selectedChallenge = scheduleChallenge(s, ids, split);
      const largeGirlGroup =
        !split &&
        s.options.season === "All Winners" &&
        s.active.length > 12 &&
        selectedChallenge.id === "girlgroup" &&
        !s.coreDone.includes("girlgroup");
      let guestIds = [];
      if (largeGirlGroup) {
        const waiting = shuffle(
          s,
          s.active.filter((id) => !s.girlGroupPerformed.includes(id)),
        );
        ids = waiting.slice(0, Math.max(8, Math.ceil(s.active.length / 2)));
        guestIds = shuffle(s, s.girlGroupPerformed).slice(0, Math.max(0, 8 - ids.length));
        ids.push(...guestIds);
      }
      ep = makeEpisode(s, "competition", ids);
      ep.premiere = split ? s.competitionCount + 1 : s.competitionCount === 0 ? 1 : null;
      ep.split = split;
      ep.challenge = { ...selectedChallenge };
      ep.guestIds = guestIds;
      ep.title = challengeTitle(s, ep.challenge);
      ep.casting = casting(s, ep.challenge, ids, ep.title);
      if (ep.challenge.id === "lalaparuza") {
        ep.mini = null;
        ep.runway = null;
      } else {
        Object.assign(ep, scheduleRunway(s, ep.challenge.id === "design"));
        ep.mini = mini(s, ids);
      }
      ep.nonElimination =
        s.options.season === "All Winners" ||
        s.active.length === s.finaleSize ||
        (ep.premiere && s.options.premiere.includes("Non-Elimination")) ||
        ids.length < 4;
      if (ids.length < 4)
        ep.note = "This small premiere group is a top-two showcase; nobody goes home.";
      else if (ep.nonElimination && s.options.season !== "All Winners")
        ep.note = "A top-two lip sync decides the win. No queen is eliminated in this premiere.";
      scoreCompetition(s, ep);
      ensureFinaleJudging(s, ep);
      ensureStarAwards(s, ep);
      ensureLipstickChoices(s, ep);
      if (ep.challenge.id === "lalaparuza")
        ep.casting = ids.map((id) => {
          const match = ep.lipSyncs.find((match) => match.participants.includes(id));
          return {
            id,
            role: match
              ? `${match.type}: ${match.song.title} / ${match.song.artist}`
              : ep.nonElimination
                ? "Safe from the Top-Two Lip Sync"
                : "Opening-Round Bye",
          };
        });
      if (ep.mini) scheduleReading(s, ep);
      if (!ep.tournament) ensureCritiqueOrder(s, ep);
      if (largeGirlGroup)
        ep.note +=
          " This large All Winners cast uses two girl-group showcases. Each queen has one scored appearance; returning guest performers fill any short team and receive no second star or PPE score.";
    }
    s.current = ep;
    return ep;
  }
  function completeEpisode(s) {
    const ep = s.current;
    if (!ep || ep.completed) return ep;
    if (ep.needsChoice) throw new Error("Choose a returning queen before continuing.");
    ensureFinaleJudging(s, ep);
    ensureStarAwards(s, ep);
    if (ep.kind === "return") {
      ensureReturnSwap(s, ep);
      s.returnDone = true;
      if (ep.returnWinner) {
        ep.returned = [ep.returnWinner];
        ep.placements[ep.returnWinner] = "RET";
        s.active.push(ep.returnWinner);
        s.eliminated = s.eliminated.filter((id) => id !== ep.returnWinner);
      }
    } else if (ep.kind === "competition") {
      s.competitionCount++;
      if (ep.challenge.id === "girlgroup")
        s.girlGroupPerformed.push(
          ...ep.participants.filter(
            (id) => !ep.guestIds?.includes(id) && !s.girlGroupPerformed.includes(id),
          ),
        );
      const moreGirlGroups =
        ep.challenge.id === "girlgroup" &&
        s.options.season === "All Winners" &&
        s.active.length > 12 &&
        s.girlGroupPerformed.length < s.active.length;
      if (!moreGirlGroups && !s.coreDone.includes(ep.challenge.id))
        s.coreDone.push(ep.challenge.id);
      ep.starAwards.forEach((id) => {
        s.stars[id] += starAward(ep, id);
      });
      if (s.options.season === "All Winners") s.blocked = ep.blocked;
      if (ep.twist === "Double shantay") s.twists.usedShantay = true;
      if (ep.twist === "Double sashay") s.twists.usedSashay = true;
    }
    if (ep.mini?.reading) s.readingDone = true;
    for (const id of ep.eliminated) {
      s.active = s.active.filter((active) => active !== id);
      if (!s.eliminated.includes(id)) s.eliminated.push(id);
    }
    for (const scene of ep.dialogue.scenes)
      s.relationships[key(scene.a, scene.b)] = clamp(
        relationship(s, scene.a, scene.b) + scene.delta,
        -100,
        100,
      );
    ep.completed = true;
    s.episodes.push(ep);
    if (ep.kind === "finale") {
      s.winner = ep.winner;
      s.missCongeniality = ep.missCongeniality;
      s.mcVotes = ep.mcVotes;
      s.status = "complete";
      const nonFinalists =
        s.options.season === "All Winners"
          ? s.episodes.find((e) => e.kind === "qualifier")?.order.slice(s.finaleSize) || []
          : [...s.eliminated].reverse();
      s.standings = [
        ep.winner,
        ep.runnerUp,
        ...ep.participants.filter((id) => id !== ep.winner && id !== ep.runnerUp),
        ...nonFinalists,
      ];
    }
    return ep;
  }
  function coreNotes(s) {
    return CHALLENGES.filter((c) => c.core && !s.coreDone.includes(c.id)).map(
      (c) =>
        `${c.label}: not scheduled because no eligible round remained (${c.min}${c.max ? "-" + c.max : "+"} queens required).`,
    );
  }
  const api = {
    FORMATS,
    RETURN_LALAPARUZA_TITLE,
    normalizeOptions,
    optionAllowed,
    PPE,
    SONGS,
    CHALLENGES,
    CHALLENGE_ASSIGNMENTS,
    assignmentPool,
    eligibleChallenges,
    MINI_CHALLENGES,
    RUNWAYS,
    UNTUCKED_LINES,
    CONFESSIONAL_LINES,
    ensureDialogue,
    ensureFinaleJudging,
    trackPlacement,
    tournamentMatches,
    ensureTournament,
    ensureReturnSwap,
    starAward,
    blockedQueens,
    ensureStarAwards,
    ensureLipstickChoices,
    ensureCritiqueOrder,
    critique,
    girlGroupTeams,
    RELATIONSHIPS,
    relationshipType,
    setRelationship,
    clearRelationships,
    randomizeRelationships,
    createSeason,
    prepareEpisode,
    completeEpisode,
    returnEligible,
    returnCandidates,
    chooseReturn,
    ppe,
    wins,
    relationship,
    queen,
    coreNotes,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else scope.DRSeason = api;
})(typeof window !== "undefined" ? window : globalThis);
