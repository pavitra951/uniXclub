// ── Import logo images (Vite resolves these at build time) ───────────────
import nccLogo      from "../images/clubs/ncc2.jpeg";
import nssLogo      from "../images/clubs/nss2.jpeg";
import rotaractLogo from "../images/clubs/rotaract2.jpeg";
import culturalLogo from "../images/clubs/cultural2.jpeg";
import councilLogo  from "../images/clubs/studentcouncil2.jpeg";
import itclubLogo   from "../images/clubs/itclub.jpeg";

export const clubs = [
  {
    id: "ncc", code: "NC", name: "NCC",
    fullName: "National Cadet Corps",
    tagline: "Unity & Discipline",
    logo: nccLogo, icon: "⚔️",
    color: "#2C3E50", accent: "#6bb8c4",
    members: 120, events: 24, years: 18,
    description: "The National Cadet Corps is India's premier youth organization that builds disciplined, patriotic citizens through military training and community service.",
    longDescription: "NCC shapes students into confident, disciplined, and patriotic young leaders. Through rigorous military training, adventure activities, and community outreach, cadets develop resilience, teamwork, and a deep sense of national service. Our wing has produced multiple NCC 'C' certificate holders and national camp participants.",
    advisor: { name: "Lt. Col. Ramesh Verma", title: "NCC Officer & Associate Professor", email: "unixclub.noreply@gmail.com" },
    benefits: ["Priority in government job applications","Adventure camps & trekking expeditions","Republic Day parade opportunities","Leadership & discipline training","Certificate recognized nationwide"],
    pastEvents: [
      { name: "Annual Drill Competition",  date: "January 2025",  description: "Inter-college drill competition where our cadets won second place." },
      { name: "Republic Day Camp",         date: "November 2024", description: "Selected cadets attended the prestigious national-level Republic Day camp." },
      { name: "Community Service Drive",   date: "October 2024",  description: "Blood donation camp and cleanliness drive across 5 local villages." },
    ],
    upcomingEvents: [
      { name: "Summer Training Camp",    date: "April 15, 2025",  description: "10-day intensive camp covering map reading, first aid, and weapon training.", badge: "Registrations Open" },
      { name: "Independence Day Parade", date: "August 15, 2025", description: "Representing the college at the district-level independence day parade.",    badge: "Selections Soon"   },
    ],
  },
  {
    id: "nss", code: "NS", name: "NSS",
    fullName: "National Service Scheme",
    tagline: "Not Me But You",
    logo: nssLogo, icon: "🌿",
    color: "#4A7C7E", accent: "#e09a5a",
    members: 200, events: 36, years: 22,
    description: "NSS instills the spirit of voluntary community service in students, making them socially responsible citizens who actively contribute to society.",
    longDescription: "NSS volunteers work tirelessly for community welfare — from organizing health camps to environmental drives and digital literacy programs. Our unit has completed over 500 volunteer hours this academic year alone, touching thousands of lives across rural and urban areas.",
    advisor: { name: "Dr. Priya Nair", title: "NSS Program Officer & HOD Social Sciences", email: "unixclub.noreply@gmail.com" },
    benefits: ["NSS certificate for academic credits","Priority in scholarship applications","Networking with NGOs & government bodies","Leadership & event management skills","National service award eligibility"],
    pastEvents: [
      { name: "Rural Digital Literacy Drive", date: "February 2025",  description: "Taught 300+ villagers basic smartphone usage and digital payments." },
      { name: "Annual Social Camp",           date: "December 2024",  description: "7-day special camp in Wayanad focused on environmental conservation." },
      { name: "Health & Hygiene Awareness",   date: "September 2024", description: "Free health checkups and hygiene workshops for urban slum communities." },
    ],
    upcomingEvents: [
      { name: "Tree Plantation Drive",   date: "June 5, 2025",  description: "World Environment Day special — planting 1000 saplings across campus.", badge: "Open to All"  },
      { name: "Youth Leadership Summit", date: "July 20, 2025", description: "2-day summit featuring speakers from NGOs, government, and social enterprises.", badge: "Coming Soon" },
    ],
  },
  {
    id: "rotaract", code: "RA", name: "Rotaract",
    fullName: "Rotaract Club",
    tagline: "Service Above Self",
    logo: rotaractLogo, icon: "🌐",
    color: "#1A2F4A", accent: "#b07fd4",
    members: 85, events: 18, years: 12,
    description: "Rotaract is a global network of young leaders committed to service projects, professional development, and international fellowship.",
    longDescription: "As part of Rotary International's global network, our Rotaract club connects students with a worldwide community of change-makers. Members undertake professional development workshops, community service projects, and international exchange programs that build global citizenship and leadership.",
    advisor: { name: "Prof. Arjun Sharma", title: "Faculty Advisor & Rotarian Member", email: "unixclub.noreply@gmail.com" },
    benefits: ["Global Rotary International network access","International exchange opportunities","Professional development workshops","District & national conference access","Lifetime fellowship connections"],
    pastEvents: [
      { name: "Interact Leadership Conclave", date: "March 2025",    description: "Hosted 15 clubs for a 2-day leadership and networking event." },
      { name: "Fundraiser Gala Night",        date: "January 2025",  description: "Raised ₹2.5 lakhs for local orphanage renovation through a charity dinner." },
      { name: "Professional Skills Workshop", date: "November 2024", description: "3-day workshop on public speaking, resume building, and interview skills." },
    ],
    upcomingEvents: [
      { name: "District Conference 2025", date: "May 10-12, 2025", description: "Annual district conference bringing together 50+ Rotaract clubs.", badge: "Register Now"      },
      { name: "Global Grant Project",     date: "August 2025",     description: "International collaborative project with clubs from 3 countries.",   badge: "Applications Open" },
    ],
  },
  {
    id: "cultural", code: "CU", name: "Cultural",
    fullName: "Cultural Club",
    tagline: "Art. Music. Expression.",
    logo: culturalLogo, icon: "🎭",
    color: "#8B4513", accent: "#e87d7d",
    members: 300, events: 45, years: 25,
    description: "The Cultural Club is the creative heartbeat of the campus, celebrating art, music, dance, drama, and every form of human expression.",
    longDescription: "From grand annual fests to intimate art showcases, the Cultural Club nurtures every form of creative expression. Our diverse community of artists, musicians, dancers, and performers collaborate to produce events that transform the campus into a vibrant cultural hub.",
    advisor: { name: "Ms. Kavya Reddy", title: "Faculty Coordinator & Fine Arts Lecturer", email: "unixclub.noreply@gmail.com" },
    benefits: ["Stage time at major college festivals","Professional mentorship from artists","Inter-college fest participation","Portfolio building opportunities","Access to recording & rehearsal spaces"],
    pastEvents: [
      { name: "Utsav 2025 — Annual Fest", date: "February 2025", description: "3-day mega cultural fest with 2000+ attendees and 50+ performances." },
      { name: "Open Mic Night",           date: "December 2024", description: "Monthly open mic series featuring original music, poetry, and stand-up." },
      { name: "Art & Craft Exhibition",   date: "October 2024",  description: "Showcased 100+ student artworks in a gallery-style exhibition." },
    ],
    upcomingEvents: [
      { name: "Dance Battle Championship", date: "April 28, 2025", description: "Inter-department dance competition with categories from classical to hip-hop.", badge: "Entries Open"   },
      { name: "Utsav 2026 Planning",       date: "Ongoing",        description: "Core team recruitment for the biggest fest of the year.",                      badge: "Join Core Team" },
    ],
  },
  {
    id: "student-council", code: "SC", name: "Student Council",
    fullName: "Student Council",
    tagline: "Your Voice, Our Action",
    logo: councilLogo, icon: "🏛️",
    color: "#2C3E50", accent: "#7db87d",
    members: 50, events: 30, years: 30,
    description: "The Student Council is the official governing body representing all students, bridging the gap between the student community and administration.",
    longDescription: "The Student Council serves as the democratic voice of every student in the college. From negotiating policy changes with the administration to organizing campus-wide initiatives, council members are at the forefront of shaping the student experience.",
    advisor: { name: "Dr. Suresh Kumar", title: "Dean of Student Affairs", email: "unixclub.noreply@gmail.com" },
    benefits: ["Direct interaction with college administration","Official recognition & leadership certificate","Budget management experience","Policy-making & advocacy skills","Priority placement references"],
    pastEvents: [
      { name: "Student Union Elections",       date: "March 2025",    description: "Successfully organized campus-wide democratic elections with 85% voter turnout." },
      { name: "Grievance Redressal Camp",      date: "January 2025",  description: "Resolved 120+ student issues related to fees, facilities, and academics." },
      { name: "Campus Development Initiative", date: "November 2024", description: "Lobbied successfully for new study spaces and upgraded Wi-Fi infrastructure." },
    ],
    upcomingEvents: [
      { name: "Student Budget Presentation", date: "April 5, 2025", description: "Annual presentation of student welfare fund allocation to college board.", badge: "Open Session"     },
      { name: "Freshers' Welcome 2025",      date: "July 2025",     description: "Grand welcome event for the new batch — volunteers needed.",               badge: "Volunteers Needed" },
    ],
  },
  {
    id: "itclub", code: "IT", name: "IT Club",
    fullName: "Information Technology Club",
    tagline: "Build. Break. Innovate.",
    logo: itclubLogo,
    icon: "💻",
    color: "#0D1F2D", accent: "#00E5FF",
    members: 180, events: 40, years: 15,
    description: "The IT Club is where tech enthusiasts collaborate, learn, and build — from hackathons and open-source projects to workshops and startup ideation.",
    longDescription: "The IT Club is the innovation engine of the campus. Whether you're a coder, designer, data scientist, or just curious about tech, you belong here. We run weekly workshops, host hackathons, mentor open-source contributors, and connect students with the tech industry.",
    advisor: { name: "Prof. Anil Mehta", title: "HOD Computer Science & AI Researcher", email: "unixclub.noreply@gmail.com" },
    benefits: ["Access to premium dev tools & cloud credits","Hackathon participation & mentorship","Industry connections & internship referrals","Open-source project experience","Technical workshops every week"],
    pastEvents: [
      { name: "HackX 2025",                      date: "February 2025", description: "48-hour hackathon with 80 participants and ₹1 lakh in prizes." },
      { name: "AI & ML Bootcamp",                date: "January 2025",  description: "5-day intensive bootcamp on machine learning fundamentals and projects." },
      { name: "Open Source Contribution Sprint",  date: "October 2024",  description: "Contributed to 15+ GitHub repositories during Hacktoberfest." },
    ],
    upcomingEvents: [
      { name: "HackX 2025 Season 2",        date: "May 3-4, 2025",  description: "Theme: AI for Social Good. Open to all branches. Cash prizes + internship offers.", badge: "Register Now" },
      { name: "Web3 & Blockchain Workshop", date: "April 20, 2025", description: "Hands-on workshop on building dApps and understanding blockchain fundamentals.",  badge: "Free Entry"   },
    ],
  },
];
