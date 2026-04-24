/* ═══════════════════════════════════════════════════════════════════
   config.js — BACKEND CONFIGURATION FILE
   ───────────────────────────────────────────────────────────────────
   This file is designed to be easily edited by a backend developer.
   To connect live data:
     1. Replace COURSE_LIST with a fetch() from your API endpoint
     2. Replace COURSE_COMPANIES with a fetch() from your API endpoint
     3. Example API shape expected:
        GET /api/courses         → string[]
        GET /api/course-companies?course=<name> → string[]

   For now all data is hardcoded here for frontend demo.
   ═══════════════════════════════════════════════════════════════════ */

// ── STEP 1: Edit this list to add/remove courses ──────────────────
const COURSE_LIST = [
  // Sciences
  "Biochemistry",
  "Biology",
  "Botany",
  "Chemistry",
  "Computer Science",
  "Data Science",
  "Environmental Science",
  "Geography",
  "Geology",
  "Mathematics",
  "Microbiology",
  "Physics",
  "Statistics",
  "Zoology",

  // Engineering & Technology
  "Agricultural Engineering",
  "Chemical Engineering",
  "Civil Engineering",
  "Computer Engineering",
  "Cybersecurity",
  "Electrical Engineering",
  "Electronic Engineering",
  "Food Science & Technology",
  "Industrial Engineering",
  "Information Technology",
  "Mechanical Engineering",
  "Petroleum Engineering",
  "Software Engineering",
  "Systems Engineering",
  "Telecommunication Engineering",

  // Medicine & Health
  "Dentistry",
  "Medicine & Surgery",
  "Medical Laboratory Science",
  "Nursing",
  "Optometry",
  "Pharmacy",
  "Physiotherapy",
  "Public Health",
  "Radiography",
  "Veterinary Medicine",

  // Business & Management
  "Accounting",
  "Actuarial Science",
  "Banking & Finance",
  "Business Administration",
  "Business Information Management",
  "Economics",
  "Entrepreneurship",
  "Finance",
  "Human Resource Management",
  "Insurance",
  "International Business",
  "Management",
  "Marketing",
  "Project Management",
  "Supply Chain Management",

  // Social Sciences & Humanities
  "Anthropology",
  "Architecture",
  "Communication & Language Arts",
  "Criminology",
  "Development Studies",
  "Education",
  "English Language",
  "Fine Arts",
  "History",
  "Industrial Relations",
  "International Relations",
  "Islamic Studies",
  "Journalism",
  "Law",
  "Library Science",
  "Linguistics",
  "Mass Communication",
  "Philosophy",
  "Political Science",
  "Psychology",
  "Public Administration",
  "Religious Studies",
  "Social Work",
  "Sociology",
  "Theatre Arts",
  "Urban & Regional Planning",

  // Agriculture
  "Agricultural Economics",
  "Agriculture",
  "Animal Science",
  "Crop Science",
  "Fisheries",
  "Forestry",
  "Home Economics",
  "Horticulture",
  "Soil Science",
  "Wildlife Management",

  // Other
  "Other",
];

// ── UNIVERSITY LIST ───────────────────────────────────────────────
const UNIVERSITY_LIST = [
  // Federal Universities
  "Ahmadu Bello University, Zaria",
  "Abubakar Tafawa Balewa University, Bauchi",
  "Bayero University, Kano",
  "Federal University of Agriculture, Abeokuta (FUNAAB)",
  "Federal University of Petroleum Resources, Effurun",
  "Federal University of Technology, Akure (FUTA)",
  "Federal University of Technology, Minna",
  "Federal University of Technology, Owerri (FUTO)",
  "Federal University, Dutse",
  "Federal University, Lafia",
  "Federal University, Lokoja",
  "Federal University, Ndufu-Alike (FUNAI)",
  "Federal University, Oye-Ekiti (FUOYE)",
  "Federal University, Wukari",
  "Michael Okpara University of Agriculture, Umudike",
  "National Open University of Nigeria (NOUN)",
  "Nnamdi Azikiwe University, Awka",
  "Obafemi Awolowo University, Ile-Ife (OAU)",
  "University of Abuja",
  "University of Benin (UNIBEN)",
  "University of Calabar (UNICAL)",
  "University of Ibadan (UI)",
  "University of Ilorin (UNILORIN)",
  "University of Jos (UNIJOS)",
  "University of Lagos (UNILAG)",
  "University of Maiduguri (UNIMAID)",
  "University of Nigeria, Nsukka (UNN)",
  "University of Port Harcourt (UNIPORT)",
  "University of Uyo (UNIUYO)",
  "Usmanu Danfodiyo University, Sokoto",

  // State Universities
  "Adekunle Ajasin University, Akungba-Akoko",
  "Akwa Ibom State University",
  "Ambrose Alli University, Ekpoma",
  "Benue State University",
  "Cross River University of Technology (CRUTECH)",
  "Delta State University, Abraka",
  "Ebonyi State University",
  "Ekiti State University (EKSU)",
  "Enugu State University of Science and Technology (ESUT)",
  "Gombe State University",
  "Imo State University (IMSU)",
  "Kaduna State University (KASU)",
  "Kogi State University",
  "Kwara State University, Malete",
  "Lagos State University (LASU)",
  "Nasarawa State University, Keffi",
  "Niger Delta University",
  "Osun State University",
  "Plateau State University",
  "Rivers State University",
  "Tai Solarin University of Education",
  "Taraba State University",
  "Yobe State University",

  // Private Universities
  "Achievers University, Owo",
  "Afe Babalola University, Ado-Ekiti (ABUAD)",
  "African University of Science and Technology, Abuja",
  "Al-Hikmah University, Ilorin",
  "American University of Nigeria, Yola",
  "Augustine University",
  "Babcock University, Ilisan-Remo",
  "Baze University",
  "Bells University of Technology",
  "Benson Idahosa University",
  "Bowen University, Iwo",
  "Caleb University",
  "Covenant University, Ota",
  "Crawford University",
  "Edwin Clark University",
  "Elizade University",
  "Fountain University",
  "Igbinedion University, Okada",
  "Kwararafa University",
  "Landmark University",
  "Lead City University",
  "Madonna University",
  "Mcpherson University",
  "Novena University",
  "Pan-Atlantic University",
  "Redeemer's University",
  "Salem University",
  "Southwestern University Nigeria",
  "Tansian University",
  "Veritas University",
  "Wesley University",
  "Wellspring University",
  "Western Delta University",

  "Other",
];

// ── STEP 2: Map each course to relevant companies ─────────────────
// Add as many companies as needed per course.
// To connect to a backend, replace this with a dynamic fetch.
const COURSE_COMPANIES = {
  "Computer Science":       ["Google","Meta","Microsoft","Apple","Andela","Flutterwave","Paystack","Amazon","IBM","Oracle"],
  "Software Engineering":   ["Google","Microsoft","Andela","Flutterwave","Interswitch","Paystack","Kuda Bank","Cowrywise"],
  "Data Science":           ["Google","Amazon","Microsoft","McKinsey","Deloitte","PiggyVest","Carbon","Stanbic IBTC"],
  "Computer Engineering":   ["Microsoft","Intel","Qualcomm","Samsung","Andela","Ericsson","Nokia","MTN Nigeria"],
  "Information Technology": ["Microsoft","IBM","Oracle","MTN Nigeria","Airtel","NITDA","Andela","HCL Technologies"],
  "Cybersecurity":          ["Palo Alto Networks","CrowdStrike","Microsoft","IBM","Deloitte","Access Bank","GTBank"],
  "Electrical Engineering": ["Siemens","ABB","GE","Shell","Chevron","AEDC","Schneider Electric","Innoson"],
  "Mechanical Engineering": ["Shell","Chevron","Schlumberger","Dangote","Julius Berger","Baker Hughes","GE"],
  "Chemical Engineering":   ["Shell","Chevron","BASF","Dangote","Seplat","Nigerian Breweries","Nestle"],
  "Civil Engineering":      ["Julius Berger","AECOM","Arup","Dangote","FCDA","Lagos State Government","RCC"],
  "Petroleum Engineering":  ["Shell","Chevron","ExxonMobil","TotalEnergies","Seplat","NNPC","Baker Hughes"],
  "Telecommunication Engineering": ["Ericsson","Nokia","MTN","Airtel","Glo","Huawei","Samsung"],
  "Accounting":             ["PwC","Deloitte","KPMG","Ernst & Young","BDO","ICAN","Zenith Bank","GTBank"],
  "Finance":                ["Goldman Sachs","JPMorgan","Citibank","Deloitte","KPMG","Access Bank","Stanbic IBTC"],
  "Banking & Finance":      ["Access Bank","GTBank","Zenith Bank","First Bank","UBA","CBN","World Bank"],
  "Economics":              ["World Bank","IMF","CBN","Goldman Sachs","PwC","Stanbic IBTC","African Development Bank"],
  "Business Administration":["McKinsey","Deloitte","PwC","KPMG","Access Bank","GTBank","Unilever","Dangote"],
  "Marketing":              ["Unilever","Nestlé","MTN Nigeria","Google","Meta","Flutterwave","Procter & Gamble"],
  "Law":                    ["Banwo & Ighodalo","AELEX","Aluko & Oyebode","Baker McKenzie","Templars","NBA","EFCC"],
  "Medicine & Surgery":     ["WHO","USAID","GSK","Pfizer","LUTH","NCDC","MSF","Roche"],
  "Pharmacy":               ["GSK","Pfizer","May & Baker","Fidson","EMZOR","WHO","Swipha"],
  "Nursing":                ["WHO","USAID","MSF","LUTH","NHS","NCDC","UNICEF"],
  "Mass Communication":     ["BBC","CNN","NTA","Channels TV","The Punch","Guardian Nigeria","TechCabal"],
  "Journalism":             ["BBC","Reuters","AP","The Punch","Premium Times","TechCabal","Stears"],
  "Psychology":             ["WHO","USAID","Andela (HR)","Microsoft (UX Research)","NGOs","Headspace"],
  "Architecture":           ["Atkins","Arup","AECOM","HOK","Julius Berger","FCDA","Perkins+Will"],
  "Agriculture":            ["Dangote","ADC","FADAMA","World Bank","AfDB","Olam Group","Notore Chemical"],
  "Education":              ["UNESCO","UNICEF","Teach For Nigeria","British Council","WAEC","NECO"],
  "Public Health":          ["WHO","USAID","NCDC","MSF","Gates Foundation","World Bank"],
  "Biochemistry":           ["Pfizer","GSK","Novartis","Roche","NAFDAC","Nigerian Institute of Medical Research"],
  "Microbiology":           ["WHO","Pfizer","GSK","NAFDAC","NCDC","Nigerian Institute of Medical Research"],
  "Statistics":             ["CBN","NBS","World Bank","PwC","Deloitte","KPMG","Google"],
  "Political Science":      ["UNDP","USAID","World Bank","Foreign Affairs","NTA","The Punch"],
  "Sociology":              ["UNICEF","USAID","NGOs","World Bank","UN agencies","NBS"],
  "International Relations":["UNDP","AU","ECOWAS","World Bank","Nigerian Foreign Service","UN"],
  "Urban & Regional Planning":["FCDA","Lagos State Government","AECOM","Arup","Julius Berger"],
  "default":                ["Google","Microsoft","Deloitte","McKinsey","Dangote Group","MTN Nigeria","Andela"],
};

// ── API helpers (swap these for real fetch calls when backend is ready) ── ;)

/**
 * Get all available courses.
 * BACKEND: Replace with fetch('/api/courses').then(r => r.json())
 */
async function fetchCourses() {
  return Promise.resolve(COURSE_LIST);
}

/**
 * Get suggested companies for a given course.
 * BACKEND: Replace with fetch(`/api/course-companies?course=${encodeURIComponent(course)}`).then(r => r.json())
 */
async function fetchCompaniesForCourse(course) {
  const key = Object.keys(COURSE_COMPANIES).find(k =>
    k.toLowerCase() === course.toLowerCase()
  );
  return Promise.resolve(key ? COURSE_COMPANIES[key] : COURSE_COMPANIES["default"]);
}

// Sync helper used by State
function getCompanies(course) {
  if (!course) return COURSE_COMPANIES["default"];
  const key = Object.keys(COURSE_COMPANIES).find(k =>
    k.toLowerCase() === course.toLowerCase()
  );
  return key ? COURSE_COMPANIES[key] : COURSE_COMPANIES["default"];
}