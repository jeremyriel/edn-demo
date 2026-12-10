/* Prototype catalog data. Hours and prices are placeholders for review.
   Copyright 2026 the authors. All rights reserved. */
window.EDN_DISCIPLINES = [
  { id: "science", name: "Early Science Matters", short: "Science", color: "esm",
    blurb: "Nine courses help teachers guide young children to observe, wonder and test ideas." },
  { id: "math", name: "Early Math Counts", short: "Math", color: "emc",
    blurb: "Eight courses help teachers build number sense, patterns and shapes into play." },
  { id: "ct", name: "Computational Thinking", short: "Computational Thinking", color: "bundle", soon: true,
    blurb: "A future library on sequencing, patterns and problem solving for preschoolers." }
];

window.EDN_COURSES = [
  { id: "ESM01", d: "science", title: "Introduction to Early Science Matters", hours: 1, price: 0, mins: 9, year: 2022, quiz: false,
    topics: ["inquiry", "overview"], desc: "Meet the Early Science Matters approach. Learn how science fits the everyday preschool day." },
  { id: "ESM02", d: "science", title: "Curiosity and Wonder", hours: 2, price: 25, mins: 25, year: 2022, quiz: true,
    topics: ["inquiry", "questions", "dispositions"], desc: "Notice children's questions. Turn wonder into simple investigations." },
  { id: "ESM03", d: "science", title: "Engineering", hours: 2, price: 25, mins: 26, year: 2022, quiz: true,
    topics: ["engineering", "design", "building"], desc: "Plan building challenges. Guide children to design, test and improve." },
  { id: "ESM04", d: "science", title: "Beginning Skills, Processes and Tools", hours: 2, price: 25, mins: 24, year: 2022, quiz: true,
    topics: ["process skills", "tools", "observation"], desc: "Teach observing, measuring and recording with child-sized tools." },
  { id: "ESM05", d: "science", title: "Force and Motion", hours: 2, price: 25, mins: 27, year: 2022, quiz: true,
    topics: ["physics", "ramps", "motion"], desc: "Explore pushes, pulls and ramps with active play." },
  { id: "ESM06", d: "science", title: "Physical Properties", hours: 2, price: 25, mins: 18, year: 2022, quiz: true,
    topics: ["materials", "sorting", "properties"], desc: "Help children describe and sort objects by texture, size and more." },
  { id: "ESM07", d: "science", title: "Growth and Change", hours: 2, price: 25, sale: 19, mins: 26, year: 2022, quiz: true,
    topics: ["life science", "plants", "animals"], desc: "Watch seeds, bodies and animals grow. Track change over time." },
  { id: "ESM08", d: "science", title: "Earth, Water, and Air", hours: 2, price: 25, mins: 33, year: 2022, quiz: true,
    topics: ["earth science", "water", "air"], desc: "Investigate rocks, water play and moving air with young learners." },
  { id: "ESM09", d: "science", title: "Weather and Seasons", hours: 2, price: 25, mins: 25, year: 2022, quiz: true,
    topics: ["earth science", "weather", "seasons"], desc: "Observe the sky, chart the weather and talk about seasons." },
  { id: "EMC01", d: "math", title: "Introduction to Early Math Counts", hours: 1, price: 0, mins: 30, year: 2024, quiz: true,
    topics: ["overview", "math talk"], desc: "Discover how math lives in play, routines and conversation." },
  { id: "EMC02", d: "math", title: "Number Sense", hours: 2, price: 25, mins: 40, year: 2024, quiz: true,
    topics: ["counting", "number", "quantity"], desc: "Build counting, cardinality and comparing with hands-on games." },
  { id: "EMC03", d: "math", title: "Patterns", hours: 2, price: 25, mins: 35, year: 2024, quiz: true,
    topics: ["patterns", "algebra", "music"], desc: "Find and extend patterns in songs, blocks and daily life." },
  { id: "EMC04", d: "math", title: "Geometry", hours: 2, price: 25, mins: 35, year: 2024, quiz: true,
    topics: ["shapes", "spatial sense"], desc: "Explore shapes and spatial words through building and movement." },
  { id: "EMC05", d: "math", title: "Measurement", hours: 2, price: 25, sale: 19, mins: 35, year: 2024, quiz: true,
    topics: ["measurement", "comparing", "tools"], desc: "Compare length, weight and capacity with everyday objects." },
  { id: "EMC06", d: "math", title: "Data Collection", hours: 2, price: 25, mins: 35, year: 2024, quiz: true,
    topics: ["data", "graphing", "sorting"], desc: "Ask questions, sort answers and make simple graphs together." },
  { id: "EMC07", d: "math", title: "Math Processes", hours: 2, price: 25, mins: 35, year: 2024, quiz: true,
    topics: ["problem solving", "reasoning", "math talk"], desc: "Support problem solving, reasoning and math talk in the classroom." },
  { id: "EMC08", d: "math", title: "Math Environments", hours: 2, price: 25, mins: 35, year: 2024, quiz: true,
    topics: ["environment", "centers", "materials"], desc: "Set up rooms and centers that invite math all day long." }
];

window.EDN_BUNDLES = [
  { id: "B-SCI", title: "All Science Pass", items: ["ESM01", "ESM02", "ESM03", "ESM04", "ESM05", "ESM06", "ESM07", "ESM08", "ESM09"], price: 99, hours: 17,
    desc: "Every Early Science Matters course with a discipline certificate." },
  { id: "B-MATH", title: "All Math Pass", items: ["EMC01", "EMC02", "EMC03", "EMC04", "EMC05", "EMC06", "EMC07", "EMC08"], price: 89, hours: 15,
    desc: "Every Early Math Counts course with a discipline certificate." },
  { id: "B-ALL", title: "All Access Year", items: "all", price: 129, sale: 99, hours: 32,
    desc: "Every course for 12 months plus new courses as they launch." }
];

window.EDN_ART = {
  science: `<svg class="art" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="none" stroke="#fff" stroke-width="5"/><path d="M40 62 V34" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M40 40 C26 40 20 30 22 18 C34 18 40 28 40 40Z" fill="#ffc94a"/><path d="M40 36 C52 36 58 26 56 14 C44 14 40 24 40 36Z" fill="#fff"/></svg>`,
  math: `<svg class="art" viewBox="0 0 80 80" aria-hidden="true"><rect x="8" y="40" width="28" height="28" rx="6" fill="#fff"/><circle cx="58" cy="54" r="14" fill="#ffc94a"/><path d="M26 10 L44 36 H8Z" fill="#fff" opacity=".8"/><path d="M58 8 v24 M46 20 h24" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`,
  bundle: `<svg class="art" viewBox="0 0 80 80" aria-hidden="true"><rect x="10" y="30" width="60" height="40" rx="8" fill="#fff"/><rect x="18" y="20" width="44" height="14" rx="5" fill="#ffc94a"/><rect x="26" y="10" width="28" height="12" rx="4" fill="#fff" opacity=".7"/></svg>`
};
