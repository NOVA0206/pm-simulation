// 7-Industry Scenario Packs for Product Wars 2026.
// Every industry has balanced complexity: 4 metrics, 3 personas, 10 problems,
// 12 customer reviews, 5 stakeholder notes, 3 competitors, and 8 features (120 coins total, 100-coin budget).
// Surprise events for Round 4 live ONLY in the database so students cannot read them in advance.

export type TopicId =
  | "food"
  | "fintech"
  | "education"
  | "travel"
  | "healthcare"
  | "marketplace"
  | "entertainment";

export interface TopicMetric {
  label: string;
  value: string;
}

export interface TopicPersona {
  code: string;
  name: string;
  summary: string;
  needs: string[];
}

export interface TopicProblem {
  code: string;
  title: string;
  detail: string;
}

export interface TopicReview {
  id: string;
  segment: string;
  rating: number;
  text: string;
}

export interface TopicFeedback {
  from: string;
  text: string;
}

export interface TopicCompetitor {
  name: string;
  strength: string;
  weakness: string;
}

export type FeatureIconKey =
  | "map-pin"
  | "clock"
  | "search"
  | "bell"
  | "users"
  | "shield"
  | "wallet"
  | "sparkles"
  | "calendar"
  | "book"
  | "heart"
  | "ticket"
  | "tag"
  | "utensils"
  | "compass"
  | "check";

export interface TopicFeature {
  code: string;
  name: string;
  cost: number;
  detail: string;
  sample: string;
  icon: FeatureIconKey;
  problems: string[];
  personas: string[];
}

export interface TopicScenario {
  id: TopicId;
  name: string;
  shortName: string;
  emoji: string;
  awardTitle: string;
  gradient: string;
  badgeClass: string;
  companyName: string;
  companyTagline: string;
  situation: string;
  challenge: string;
  metrics: TopicMetric[];
  personas: TopicPersona[];
  problems: TopicProblem[];
  reviews: TopicReview[];
  feedback: TopicFeedback[];
  competitors: TopicCompetitor[];
  features: TopicFeature[];
  customProblemPlaceholder: string;
  customFeaturePlaceholder: string;
}

const makeReviews = (
  prefix: string,
  rows: [string, number, string][],
): TopicReview[] =>
  rows.map(([segment, rating, text], i) => ({
    id: `${prefix}R${i + 1}`,
    segment,
    rating,
    text,
  }));

export const TOPICS: TopicScenario[] = [
  // 1. FOOD & QUICK COMMERCE
  {
    id: "food",
    name: "Food & Quick Commerce",
    shortName: "Food",
    emoji: "🍔",
    awardTitle: "Best Food & Quick Commerce Product",
    gradient: "from-orange-500 to-rose-600",
    badgeClass: "border-orange-500/40 bg-orange-500/15 text-orange-200",
    companyName: "SwiftBite",
    companyTagline: "Fast local food & essentials",
    situation:
      "SwiftBite is a fast-growing food delivery and neighborhood grocery app serving 3 mid-sized cities. Downloads are strong thanks to launch discounts, but cart abandonment has spiked to 42% and repeat orders are falling.",
    challenge:
      "Customers abandon orders because of delivery delays and hidden charges.",
    metrics: [
      { label: "Monthly active users", value: "28,000" },
      { label: "Cart abandonment", value: "42%" },
      { label: "On-time delivery", value: "68%" },
      { label: "App rating", value: "3.1 / 5" },
    ],
    personas: [
      {
        code: "BUSY",
        name: "Busy young professional",
        summary: "Orders dinner on weekdays after long shifts and values speed and predictability.",
        needs: ["Accurate delivery ETAs", "Zero surprise fees at checkout", "Quick re-ordering of favorites"],
      },
      {
        code: "STUD",
        name: "Budget-conscious student",
        summary: "Lives in a hostel or shared flat and orders affordable meals or late-night groceries.",
        needs: ["Transparent total prices", "Group orders to split delivery fees", "Reliable budget meal discovery"],
      },
      {
        code: "FAM",
        name: "Household grocery planner",
        summary: "Orders weekly produce and staples for a family of four and cares about freshness.",
        needs: ["Freshness and item quality", "Scheduled delivery slots", "Fast refunds for missing items"],
      },
    ],
    problems: [
      { code: "FD_P01", title: "Hidden fees appear only at final checkout", detail: "Packaging, surge, and platform fees inflate the bill by 25–35% on the last screen." },
      { code: "FD_P02", title: "Delivery ETA keeps shifting after ordering", detail: "Promised 25-minute deliveries regularly stretch to 50+ minutes without explanation." },
      { code: "FD_P03", title: "Cold or spilled food arrives with slow support", detail: "Getting a refund for damaged or wrong items requires a 20-minute chat loop." },
      { code: "FD_P04", title: "Hard to discover trustworthy local restaurants", detail: "Search results are dominated by paid ads rather than genuinely high-rated kitchens." },
      { code: "FD_P05", title: "Missing grocery items replaced without asking", detail: "Out-of-stock vegetables or dairy are silently dropped or swapped for wrong brands." },
      { code: "FD_P06", title: "High delivery fees on small single-person orders", detail: "Students and solo diners abandon carts when delivery costs nearly as much as the meal." },
      { code: "FD_P07", title: "No easy way to coordinate group orders", detail: "Roommates pass one phone around or place separate orders and pay triple delivery fees." },
      { code: "FD_P08", title: "Menus show outdated prices and unavailable dishes", detail: "Restaurants cancel orders 15 minutes in because an item was actually sold out." },
      { code: "FD_P09", title: "Cannot schedule meals or groceries in advance", detail: "Families and commuters cannot lock in a 7 PM delivery slot before leaving work." },
      { code: "FD_P10", title: "Confusing subscription perks and minimum order rules", detail: "Users pay for membership but still get hit with rain fees and distance surcharges." },
    ],
    reviews: makeReviews("FD", [
      ["STUD", 1, "My ₹180 biryani turned into ₹275 on the payment screen because of four random fees. Closed the app immediately."],
      ["BUSY", 2, "App said 22 mins. 48 minutes later the rider was still waiting at the restaurant and nobody updated me."],
      ["FAM", 2, "Ordered milk, bread, and tomatoes for breakfast. Tomatoes were missing and support offered a ₹10 coupon."],
      ["STUD", 2, "Four of us wanted to order from the same place, had to pass one phone around for 15 minutes."],
      ["BUSY", 3, "Food quality is fine when it arrives on time, but every sponsored listing looks identical to top-rated places."],
      ["FAM", 1, "I tried ordering groceries for 6 PM when I get home, but there is no scheduled slot option."],
      ["STUD", 2, "Delivery fee is ₹55 on a ₹120 sandwich. I just walked out and bought snacks instead."],
      ["BUSY", 2, "My order was cancelled by the restaurant 18 minutes after I paid because the dish was out of stock."],
      ["FAM", 3, "Love the local bakery selection, hate that I have to click through 5 screens to see the real total."],
      ["BUSY", 2, "Bought the monthly pass for free delivery, then still got charged a ₹30 'peak demand fee'."],
      ["STUD", 3, "If I could just see honest delivery times and final price upfront, I would order twice a week."],
      ["FAM", 2, "Got spilled curry all over the bag and the automated bot closed my ticket without a refund."],
    ]),
    feedback: [
      { from: "Checkout Analytics", text: "61% of abandoned carts happen within 12 seconds of reaching the final bill breakdown screen." },
      { from: "Delivery Operations", text: "Kitchen prep delays cause 70% of late deliveries, yet riders take the blame in ratings." },
      { from: "Support Lead", text: "Missing-item and cold-food tickets take an average of 19 minutes to resolve manually." },
      { from: "Restaurant Partners", text: "Small local kitchens struggle to update live stock during peak dinner rush." },
      { from: "Growth Team", text: "Hostel and office clusters place 3–5 separate orders to the same building every evening." },
    ],
    competitors: [
      { name: "ZestyGo", strength: "Huge restaurant network and fast 15-min dark-store groceries.", weakness: "Notorious for steep hidden fees and aggressive ad-heavy listings." },
      { name: "QuickCart", strength: "Predictable flat delivery fee and strong family grocery quality.", weakness: "Small hot-food selection and no group ordering." },
      { name: "Direct restaurant calls / WhatsApp", strength: "Zero platform commission and honest menu prices.", weakness: "No live tracking, slow confirmation, and inconsistent delivery." },
    ],
    features: [
      { code: "FD01", name: "Live order tracking", cost: 20, detail: "Real-time kitchen prep + rider GPS with honest ETA updates.", sample: "Kitchen packing · Arriving in 11 min", icon: "map-pin", problems: ["FD_P02", "FD_P08"], personas: ["BUSY", "FAM"] },
      { code: "FD02", name: "Transparent checkout", cost: 15, detail: "All-inclusive price shown upfront on every dish and cart.", sample: "Final total ₹210 · Zero hidden fees", icon: "wallet", problems: ["FD_P01", "FD_P06"], personas: ["STUD", "BUSY"] },
      { code: "FD03", name: "Restaurant discovery", cost: 15, detail: "Verified ratings, hygiene badges, and ad-free local filters.", sample: "4.8★ Spice Kitchen · 96% on-time", icon: "utensils", problems: ["FD_P04", "FD_P08"], personas: ["BUSY", "STUD"] },
      { code: "FD04", name: "Group ordering", cost: 10, detail: "Shared cart link so friends add items and split delivery fees.", sample: "4 friends joined · ₹12 delivery each", icon: "users", problems: ["FD_P06", "FD_P07"], personas: ["STUD"] },
      { code: "FD05", name: "Instant refund & support", cost: 10, detail: "One-tap photo proof for instant wallet refund on issues.", sample: "Missing item refunded in 15 sec", icon: "shield", problems: ["FD_P03", "FD_P05"], personas: ["FAM", "BUSY"] },
      { code: "FD06", name: "Scheduled delivery slots", cost: 15, detail: "Pre-book exact 30-min windows for dinner or groceries.", sample: "Locked slot: Today 7:00–7:30 PM", icon: "calendar", problems: ["FD_P09", "FD_P02"], personas: ["FAM", "BUSY"] },
      { code: "FD07", name: "Clear-perk subscription", cost: 20, detail: "Simple monthly pass with guaranteed zero surge or rain fees.", sample: "SwiftPass · ₹0 delivery & surge", icon: "sparkles", problems: ["FD_P06", "FD_P10"], personas: ["BUSY", "STUD"] },
      { code: "FD08", name: "Smart grocery swap", cost: 15, detail: "Pre-approve backup brands or instant cancel if out of stock.", sample: "Backup selected: FarmFresh Milk", icon: "check", problems: ["FD_P05", "FD_P08"], personas: ["FAM"] },
    ],
    customProblemPlaceholder: "e.g. Late-night delivery stops at 10 PM near hostels",
    customFeaturePlaceholder: "Feature name (e.g. Zero-Waste Packaging Toggle)",
  },

  // 2. FINTECH & PERSONAL FINANCE
  {
    id: "fintech",
    name: "FinTech & Personal Finance",
    shortName: "FinTech",
    emoji: "💳",
    awardTitle: "Best FinTech & Personal Finance Product",
    gradient: "from-emerald-500 to-teal-600",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-200",
    companyName: "PocketPulse",
    companyTagline: "Smarter everyday money habits",
    situation:
      "PocketPulse is a personal finance app aimed at Gen-Z students and early-career earners. Users sign up excited to save money, but 68% stop logging expenses within two weeks and never hit their first savings goal.",
    challenge:
      "Young earners struggle to track expenses and save consistently.",
    metrics: [
      { label: "Registered users", value: "34,000" },
      { label: "30-day retention", value: "22%" },
      { label: "Users hitting savings goal", value: "14%" },
      { label: "App rating", value: "3.2 / 5" },
    ],
    personas: [
      {
        code: "EARN",
        name: "First-job young earner",
        summary: "Just started earning a monthly salary and runs out of cash by the 20th of every month.",
        needs: ["Automatic expense tracking", "Clear monthly spending limits", "Simple automated savings"],
      },
      {
        code: "COLL",
        name: "College student on allowance",
        summary: "Manages a tight weekly allowance and constantly splits snacks, rides, and trips with friends.",
        needs: ["Fast bill splitting with friends", "Daily spending pulse", "Zero intimidating finance jargon"],
      },
      {
        code: "FREE",
        name: "Freelancer / side-hustler",
        summary: "Has irregular income from gigs and struggles to separate spending money from emergency savings.",
        needs: ["Flexible goal buckets", "Subscription & leak detection", "Clear cash-flow overview"],
      },
    ],
    problems: [
      { code: "FN_P01", title: "Manual expense entry feels tedious and gets abandoned", detail: "Users forget to type in small UPI/card spends and give up after three days." },
      { code: "FN_P02", title: "Money disappears on small daily impulse purchases", detail: "Coffee, snacks, and micro-transfers add up silently with no early warning." },
      { code: "FN_P03", title: "Awkward and messy bill splitting with friends", detail: "People forget who paid for dinner or feel uncomfortable sending reminder texts." },
      { code: "FN_P04", title: "Forgotten subscriptions quietly drain accounts", detail: "Free trials and unused streaming or app plans renew automatically." },
      { code: "FN_P05", title: "Savings goals feel too distant and unmotivating", detail: "Users withdraw their savings mid-month because there is no habit loop or milestone." },
      { code: "FN_P06", title: "Financial jargon intimidates beginners", detail: "Charts full of ratios and complex terms confuse people who just want to know 'can I afford this?'" },
      { code: "FN_P07", title: "No warning before overspending a category budget", detail: "Users only find out they overspent on food or shopping at the end of the month." },
      { code: "FN_P08", title: "Irregular income breaks rigid monthly budgets", detail: "Students and freelancers cannot use apps built only for fixed 1st-of-month salaries." },
      { code: "FN_P09", title: "Fear of linking bank accounts or sharing SMS data", detail: "Users hesitate to grant broad permissions because they worry about privacy and safety." },
      { code: "FN_P10", title: "No clear view of upcoming bills and rent", detail: "Rent, phone bills, and EMIs collide unexpectedly with weekend spending." },
    ],
    reviews: makeReviews("FN", [
      ["EARN", 2, "I loved it for 4 days, then missed logging 6 small UPI payments and the whole budget became useless."],
      ["COLL", 2, "Splitting a ₹900 pizza bill with 5 friends shouldn't need a spreadsheet and 10 awkward WhatsApp nudges."],
      ["EARN", 2, "Spent ₹4,500 on food delivery before realizing it. Why didn't the app warn me at ₹3,000?"],
      ["FREE", 3, "My freelance payouts arrive randomly, so a strict monthly budget template never fits my life."],
      ["COLL", 1, "Asked for full SMS read access on screen one without explaining why. Uninstalled immediately."],
      ["EARN", 2, "Just realized I paid for two music apps and a cloud plan for 5 months without using them."],
      ["COLL", 3, "I don't understand half the finance graphs. Just tell me how much I can safely spend today."],
      ["FREE", 2, "I put ₹2,000 into savings every month and end up spending it two weeks later anyway."],
      ["EARN", 3, "Good idea, but setting up 15 budget categories took too long so I quit onboarding."],
      ["COLL", 2, "Forgot my Wi-Fi bill was due on the 18th and spent my last ₹800 at a concert."],
      ["FREE", 2, "Auto-categorization put my client travel refund as 'entertainment spending'."],
      ["EARN", 3, "Round-up saving or automatic payday saving would help me way more than pie charts."],
    ]),
    feedback: [
      { from: "Onboarding Funnel", text: "54% of new users drop off at the bank/SMS permission screen due to trust concerns." },
      { from: "User Interviews", text: "Young earners check their balance daily, but only 1 in 10 looks at monthly pie charts." },
      { from: "Support Logs", text: "Top requested feature from college users is one-tap group split with polite auto-reminders." },
      { from: "Behavioral Coach", text: "Users who save small amounts automatically on payday stick 3x longer than manual savers." },
      { from: "Product Analytics", text: "Average user has 2.4 recurring subscriptions they forgot they were paying for." },
    ],
    competitors: [
      { name: "LedgerPro", strength: "Deep analytics, net-worth tracking, and investment dashboards.", weakness: "Too complex and jargon-heavy for young beginners." },
      { name: "SplitEase", strength: "Fast group expense splitting for trips and roommates.", weakness: "Does not help with personal budgeting or saving habits." },
      { name: "Notes app / spreadsheets", strength: "Total privacy and zero bank linking required.", weakness: "Requires 100% manual effort, so people stop updating within a week." },
    ],
    features: [
      { code: "FN01", name: "Smart expense tracker", cost: 20, detail: "Fast 2-tap logging + optional privacy-first auto-categorization.", sample: "Food: ₹1,850 of ₹3,000 this week", icon: "wallet", problems: ["FN_P01", "FN_P06"], personas: ["EARN", "COLL"] },
      { code: "FN02", name: "Savings goals & streaks", cost: 15, detail: "Visual goal jars with milestones and streak motivation.", sample: "Laptop Fund · 65% · 4-week streak", icon: "sparkles", problems: ["FN_P05", "FN_P08"], personas: ["EARN", "FREE"] },
      { code: "FN03", name: "Bill splitting", cost: 15, detail: "Split group bills in seconds with polite automatic nudges.", sample: "Goa Trip · 2 friends owe ₹450", icon: "users", problems: ["FN_P03"], personas: ["COLL"] },
      { code: "FN04", name: "Safe-to-spend daily pulse", cost: 10, detail: "One simple daily number after subtracting upcoming bills.", sample: "Safe to spend today: ₹340", icon: "clock", problems: ["FN_P02", "FN_P06", "FN_P10"], personas: ["COLL", "EARN"] },
      { code: "FN05", name: "Budget alerts", cost: 10, detail: "Friendly real-time pings at 75% and 95% of any category.", sample: "Heads up: 80% of Dining budget used", icon: "bell", problems: ["FN_P02", "FN_P07"], personas: ["EARN", "COLL"] },
      { code: "FN06", name: "Subscription detector", cost: 15, detail: "Spots recurring charges and warns 3 days before renewal.", sample: "StreamPlus ₹299 renews in 2 days", icon: "search", problems: ["FN_P04", "FN_P10"], personas: ["EARN", "FREE"] },
      { code: "FN07", name: "Auto-save rules", cost: 20, detail: "Payday auto-stash and spare-change round-ups into locked jars.", sample: "Auto-stashed ₹1,500 on payday", icon: "shield", problems: ["FN_P05", "FN_P08"], personas: ["EARN", "FREE"] },
      { code: "FN08", name: "Privacy-first control panel", cost: 15, detail: "Works offline/manual or bank-linked with clear data controls.", sample: "Local-only mode ON · Bank not linked", icon: "check", problems: ["FN_P09"], personas: ["COLL", "FREE"] },
    ],
    customProblemPlaceholder: "e.g. Students fall for buy-now-pay-later traps without realizing interest",
    customFeaturePlaceholder: "Feature name (e.g. Impulse Purchase 24h Cooldown)",
  },

  // 3. EDUCATION & LEARNING
  {
    id: "education",
    name: "Education & Learning",
    shortName: "Education",
    emoji: "🎓",
    awardTitle: "Best Education & Learning Product",
    gradient: "from-sky-500 to-indigo-600",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-200",
    companyName: "SkillForge",
    companyTagline: "Turn learning into real skills",
    situation:
      "SkillForge is an online learning and career-prep platform for college students. Over 40,000 learners watch video tutorials every month, yet only 11% complete courses or build anything they can show in an interview.",
    challenge:
      "Students consume lots of content but struggle to turn it into actual skills.",
    metrics: [
      { label: "Active learners", value: "41,000" },
      { label: "Course completion rate", value: "11%" },
      { label: "Projects published", value: "1,400 / mo" },
      { label: "Learner satisfaction", value: "3.0 / 5" },
    ],
    personas: [
      {
        code: "EXPL",
        name: "Overwhelmed college beginner",
        summary: "Bookmarks dozens of YouTube playlists and courses but doesn't know what to learn first.",
        needs: ["Clear step-by-step roadmap", "Short bite-sized practice", "Instant help when stuck"],
      },
      {
        code: "JOB",
        name: "Final-year job seeker",
        summary: "Preparing for internships and placements in 3 months and needs real portfolio proof.",
        needs: ["Hands-on real-world projects", "Mentor feedback on work", "Interview & skill readiness"],
      },
      {
        code: "SELF",
        name: "Self-paced career switcher",
        summary: "Learns in evenings alongside classes or part-time work and often loses momentum alone.",
        needs: ["Accountability & study peers", "Consistent habit tracking", "Practical skill verification"],
      },
    ],
    problems: [
      { code: "ED_P01", title: "Stuck in 'tutorial hell' without real practice", detail: "Students watch 10 hours of videos but freeze when asked to build from scratch." },
      { code: "ED_P02", title: "No one to ask when stuck on a bug or concept", detail: "A single confusing error makes learners close the course and never come back." },
      { code: "ED_P03", title: "Too many disconnected resources and no clear path", detail: "Learners jump randomly between topics without knowing what employers actually want." },
      { code: "ED_P04", title: "Hard to stay consistent after week one", detail: "Without structure or accountability, busy exam weeks break learning streaks permanently." },
      { code: "ED_P05", title: "Certificates don't prove real skills to recruiters", detail: "Completion badges look identical and give students nothing tangible to demo in interviews." },
      { code: "ED_P06", title: "Long 45-minute lectures cause fatigue on mobile", detail: "Students commuting or between classes cannot sit through hour-long theory videos." },
      { code: "ED_P07", title: "Learning alone feels isolating and boring", detail: "Without peers working on the same goal, motivation drops fast." },
      { code: "ED_P08", title: "No personalized feedback on assignments", detail: "Multiple-choice quizzes don't tell learners why their real work is good or weak." },
      { code: "ED_P09", title: "Good mentors are expensive or unreachable", detail: "Students want 15 minutes of guidance from someone in industry, not generic advice." },
      { code: "ED_P10", title: "Learners can't tell which skills they've actually mastered", detail: "No honest way to measure readiness before applying for internships." },
    ],
    reviews: makeReviews("ED", [
      ["EXPL", 2, "I finished three Python video playlists and still couldn't write a simple script without copying."],
      ["JOB", 2, "Recruiters ignored my 5 course certificates and asked to see one working project instead."],
      ["SELF", 2, "Got stuck on lesson 4 for two days, posted in the forum, and got zero replies. Quit."],
      ["EXPL", 3, "There are 200 courses on the home screen. I spent an hour choosing and learned nothing."],
      ["SELF", 2, "I study great for 5 days, then miss two days and never open the app again."],
      ["JOB", 3, "If a senior or mentor could review my project for 10 minutes, I'd improve 10x faster."],
      ["EXPL", 2, "Watching a 50-minute lecture on my phone on the bus is impossible—I zone out in 5 minutes."],
      ["JOB", 2, "The end-of-module quiz was just 5 easy MCQs. Didn't prepare me for a real interview."],
      ["SELF", 3, "Studying with 3 other people aiming for the same role keeps me way more accountable."],
      ["JOB", 2, "I have no idea if I am actually ready to apply for data analyst internships yet."],
      ["EXPL", 3, "Short 10-minute interactive challenges would help me way more than passive videos."],
      ["SELF", 2, "Every time I switch devices, I lose track of what I should practice next."],
    ]),
    feedback: [
      { from: "Placement Cell", text: "75% of students list courses on resumes, but fewer than 20% can explain a project they built." },
      { from: "Learning Science Team", text: "Learners who complete a hands-on exercise within 15 minutes retain 3x more than video-only watchers." },
      { from: "Alumni Mentors", text: "Professionals are happy to give 15-minute async project reviews, just not 1-hour live lectures." },
      { from: "Engagement Data", text: "82% of dropouts happen right after hitting an unanswered error or a 4-day inactivity gap." },
      { from: "Hiring Partners", text: "We hire based on verified skill demos and problem-solving, not video watch hours." },
    ],
    competitors: [
      { name: "StreamAcademy", strength: "Massive library of university-grade video courses and certificates.", weakness: "Passive video watching with low completion and little hands-on feedback." },
      { name: "YouTube & Blogs", strength: "Free, up-to-date, and covers every niche topic.", weakness: "Zero structure, no accountability, and easy to get distracted." },
      { name: "Live Bootcamps", strength: "High accountability, live mentors, and portfolio projects.", weakness: "Very expensive and rigid schedules that clash with college classes." },
    ],
    features: [
      { code: "ED01", name: "AI tutor", cost: 20, detail: "24/7 step-by-step hints when stuck—explains concepts without giving away answers.", sample: "Hint: Check your loop condition on line 12", icon: "sparkles", problems: ["ED_P02", "ED_P08"], personas: ["EXPL", "SELF"] },
      { code: "ED02", name: "Mentor matching", cost: 15, detail: "Match with industry seniors for 15-min reviews and career advice.", sample: "Matched: Priya (PM @ FinCo) · 1 slot left", icon: "users", problems: ["ED_P08", "ED_P09"], personas: ["JOB", "SELF"] },
      { code: "ED03", name: "Learning tracker", cost: 15, detail: "Daily 15-min micro-goals, streaks, and smart catch-up plans.", sample: "12-day streak · 15 min goal today", icon: "clock", problems: ["ED_P04", "ED_P06"], personas: ["SELF", "EXPL"] },
      { code: "ED04", name: "Career roadmaps", cost: 10, detail: "Clear step-by-step paths from beginner to internship-ready.", sample: "Frontend Path · Step 3 of 8 unlocked", icon: "compass", problems: ["ED_P03"], personas: ["EXPL", "JOB"] },
      { code: "ED05", name: "Peer study pods", cost: 10, detail: "Small 4-person accountability squads working on the same weekly goal.", sample: "Pod #14 · 3/4 finished this week's task", icon: "bell", problems: ["ED_P04", "ED_P07"], personas: ["SELF", "EXPL"] },
      { code: "ED06", name: "Skill assessments", cost: 15, detail: "Practical timed challenges that score real job readiness.", sample: "SQL Readiness: 78% · Ready for internships", icon: "check", problems: ["ED_P10", "ED_P05"], personas: ["JOB"] },
      { code: "ED07", name: "Hands-on mini-projects", cost: 20, detail: "Guided real-world builds after every module instead of passive quizzes.", sample: "Build a Budget API · 60% complete", icon: "book", problems: ["ED_P01", "ED_P05"], personas: ["JOB", "EXPL"] },
      { code: "ED08", name: "Verified portfolio builder", cost: 15, detail: "Auto-turns completed projects into a shareable recruiter link.", sample: "3 verified builds · Shareable link ready", icon: "shield", problems: ["ED_P05", "ED_P10"], personas: ["JOB"] },
    ],
    customProblemPlaceholder: "e.g. College exam weeks force learners to restart entire courses",
    customFeaturePlaceholder: "Feature name (e.g. 5-Minute Mock Interview Coach)",
  },

  // 4. TRAVEL & MOBILITY
  {
    id: "travel",
    name: "Travel & Mobility",
    shortName: "Travel",
    emoji: "✈️",
    awardTitle: "Best Travel & Mobility Product",
    gradient: "from-cyan-500 to-blue-600",
    badgeClass: "border-cyan-500/40 bg-cyan-500/15 text-cyan-200",
    companyName: "RoamSync",
    companyTagline: "Effortless group trips & smart transit",
    situation:
      "RoamSync is a trip-planning and local mobility app for weekend travellers and students. Groups create thousands of trip boards every month, but 71% of planned trips never convert into bookings because coordination falls apart.",
    challenge:
      "Travellers struggle to coordinate affordable journeys with friends.",
    metrics: [
      { label: "Monthly trip planners", value: "22,000" },
      { label: "Trip-to-booking rate", value: "29%" },
      { label: "Avg planning chats/trip", value: "140 msgs" },
      { label: "App rating", value: "3.3 / 5" },
    ],
    personas: [
      {
        code: "GRP",
        name: "Friend-group trip organizer",
        summary: "Usually ends up planning weekend getaways for 4–8 friends and chasing everyone for votes and money.",
        needs: ["Easy group voting on dates & places", "Transparent cost-per-person estimate", "Shared live itinerary"],
      },
      {
        code: "BUDG",
        name: "Budget backpacker / student",
        summary: "Hunts for the cheapest bus, train, or ride-share combinations to travel on a tight budget.",
        needs: ["Multi-mode fare comparison", "Affordable local stays & food", "Offline access to tickets & maps"],
      },
      {
        code: "COMM",
        name: "Daily & intercity commuter",
        summary: "Travels between home, college, or nearby cities every week and hates delays and price spikes.",
        needs: ["Live transit & delay alerts", "Trusted ride-sharing options", "Quick safety check-ins"],
      },
    ],
    problems: [
      { code: "TR_P01", title: "Group trips die in endless chaotic chat threads", detail: "Friends can never agree on dates, destinations, or budgets across messy messages." },
      { code: "TR_P02", title: "Hard to compare total cost across buses, trains, and cabs", detail: "Users open 5 different apps to check which route is actually cheapest and fastest." },
      { code: "TR_P03", title: "One friend pays upfront and struggles to collect money back", detail: "Booking tickets and stays for a group creates stress and unpaid IOUs." },
      { code: "TR_P04", title: "Sudden surge pricing ruins budget weekend plans", detail: "Fares jump 2x right before long weekends with no early price alert." },
      { code: "TR_P05", title: "Tourist traps hide authentic affordable local spots", detail: "Top search results push overpriced spots instead of local gems." },
      { code: "TR_P06", title: "No live updates when buses or trains are delayed", detail: "Travellers wait at stops without knowing if a vehicle is 5 or 45 minutes late." },
      { code: "TR_P07", title: "Tickets, hotel confirmations, and maps are scattered", detail: "In low-network areas, travellers scramble through emails and screenshots." },
      { code: "TR_P08", title: "Safety worries when sharing rides or arriving late at night", detail: "Solo and student travellers want verified co-riders and live location sharing." },
      { code: "TR_P09", title: "Hidden baggage and cancellation charges on budget fares", detail: "Cheap-looking tickets become expensive once seat and cancel fees are added." },
      { code: "TR_P10", title: "Friends have different budgets for the same trip", detail: "High-budget suggestions make quieter friends silently drop out of the trip." },
    ],
    reviews: makeReviews("TR", [
      ["GRP", 2, "We had 180 WhatsApp messages about a 2-day hill trip and still couldn't agree on a date. Trip cancelled."],
      ["BUDG", 2, "Checked 4 apps for bus vs train vs cab. By the time I compared them, the cheap bus sold out."],
      ["GRP", 2, "I booked the homestay for 6 friends and two people still haven't paid me back a month later."],
      ["COMM", 1, "My intercity bus was 50 minutes late at night and the app still said 'On Time'."],
      ["BUDG", 3, "Every 'top 10 places' list just shows expensive cafes. Where do locals actually go?"],
      ["BUDG", 2, "Lost mobile signal at the station and couldn't open my e-ticket or hotel address."],
      ["COMM", 2, "Want to split a cab to the airport with other students, but there's no way to verify who they are."],
      ["GRP", 3, "Wish everyone could privately enter their max budget first so we only see places everyone can afford."],
      ["BUDG", 2, "Ticket said ₹499, then added ₹180 convenience + seat fee at checkout."],
      ["COMM", 3, "A simple price-drop alert for Friday evening routes would save me thousands every semester."],
      ["GRP", 2, "Half the group didn't know the meeting time because the itinerary was buried in someone's notes."],
      ["COMM", 2, "My parents always worry when I take night buses—one-tap live trip sharing would be huge."],
    ]),
    feedback: [
      { from: "Group Planning Study", text: "68% of student group trips fail before booking due to date/budget misalignment." },
      { from: "Transit Data Team", text: "Combining train + local shuttle is 40% cheaper than direct cabs on 60% of weekend routes." },
      { from: "Support Desk", text: "Offline ticket access and delayed-bus alerts are the #1 and #2 complaints during travel." },
      { from: "Safety Survey", text: "79% of young travellers say verified IDs and live ETA sharing are must-haves for ride-sharing." },
      { from: "Partner Network", text: "Local homestays and eco-tours offer 20% off for confirmed groups of 4+, but struggle to reach them." },
    ],
    competitors: [
      { name: "SkyBooker", strength: "Fast flight & hotel booking with huge global inventory.", weakness: "Built for solo bookings; zero group voting or local transit blending." },
      { name: "RideNow", strength: "Instant city cabs and auto booking.", weakness: "Expensive surge pricing and poor for intercity or multi-day trips." },
      { name: "WhatsApp + Google Maps", strength: "Everyone already has them and they are free.", weakness: "Chaotic decisions, no fare comparison, and messy expense tracking." },
    ],
    features: [
      { code: "TR01", name: "Group itinerary & voting", cost: 20, detail: "Shared trip board with anonymous budget slider, date polls, and live plan.", sample: "Coorg Weekend · 5/5 voted · ₹2,400/head", icon: "users", problems: ["TR_P01", "TR_P10"], personas: ["GRP"] },
      { code: "TR02", name: "Fare comparison", cost: 15, detail: "Side-by-side all-in prices for train, bus, and shared rides.", sample: "Train ₹240 · Bus ₹420 · Pool ₹510", icon: "search", problems: ["TR_P02", "TR_P09"], personas: ["BUDG", "COMM"] },
      { code: "TR03", name: "Local discovery", cost: 15, detail: "Curated budget-friendly local food, stays, and hidden spots.", sample: "Old Town Trail · ₹300 avg · 4.9★", icon: "compass", problems: ["TR_P05"], personas: ["BUDG", "GRP"] },
      { code: "TR04", name: "Split trip expenses", cost: 10, detail: "Pool group money or auto-split bookings with instant settlement.", sample: "Stay ₹4,800 · ₹800 per person settled", icon: "wallet", problems: ["TR_P03", "TR_P10"], personas: ["GRP", "BUDG"] },
      { code: "TR05", name: "Offline maps & ticket vault", cost: 10, detail: "All tickets, maps, and stay pins saved offline for zero-signal zones.", sample: "3 tickets + offline route saved", icon: "map-pin", problems: ["TR_P07"], personas: ["BUDG", "GRP"] },
      { code: "TR06", name: "Live transit alerts", cost: 15, detail: "Real-time delay warnings, platform changes, and price-drop alerts.", sample: "Bus #42 delayed 18 min · Alt route ready", icon: "bell", problems: ["TR_P04", "TR_P06"], personas: ["COMM", "BUDG"] },
      { code: "TR07", name: "Verified ride-share & safety", cost: 20, detail: "ID-verified co-riders with one-tap live location sharing to family.", sample: "Verified pool to Airport · Live SOS ON", icon: "shield", problems: ["TR_P08", "TR_P02"], personas: ["COMM", "BUDG"] },
      { code: "TR08", name: "Weekend deal finder", cost: 15, detail: "Smart alerts for affordable weekend getaways matching your budget.", sample: "Under ₹2,000 this Fri–Sun · 4 trips", icon: "tag", problems: ["TR_P04", "TR_P05"], personas: ["GRP", "BUDG"] },
    ],
    customProblemPlaceholder: "e.g. Last-mile transport from train stations overcharges tourists",
    customFeaturePlaceholder: "Feature name (e.g. Packing Checklist Sync)",
  },

  // 5. HEALTHCARE & WELLNESS
  {
    id: "healthcare",
    name: "Healthcare & Wellness",
    shortName: "Healthcare",
    emoji: "🏥",
    awardTitle: "Best Healthcare & Wellness Product",
    gradient: "from-rose-500 to-pink-600",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-200",
    companyName: "CareLoop",
    companyTagline: "Everyday wellness & effortless care",
    situation:
      "CareLoop is a consumer health and wellness app combining clinic appointment booking with daily fitness and habit tracking. While 30,000 people installed it in January, 74% stopped opening the app by week three.",
    challenge:
      "People find it difficult to maintain healthy habits consistently.",
    metrics: [
      { label: "Registered users", value: "30,000" },
      { label: "Week-3 retention", value: "26%" },
      { label: "Weekly habit completion", value: "19%" },
      { label: "App rating", value: "3.1 / 5" },
    ],
    personas: [
      {
        code: "DESK",
        name: "Stressed student / desk worker",
        summary: "Sits for 9+ hours a day, sleeps irregularly, and wants realistic micro-habits that fit a busy schedule.",
        needs: ["Short 10-min routines", "Gentle non-annoying reminders", "Sleep & stress check-ins"],
      },
      {
        code: "CHRN",
        name: "Preventive & routine care patient",
        summary: "Manages recurring prescriptions, lab tests, and doctor follow-ups and hates scattered paperwork.",
        needs: ["Easy appointment booking", "Medication & checkup reminders", "Organized health records"],
      },
      {
        code: "CARE",
        name: "Family health caregiver",
        summary: "Helps parents or younger siblings track doctor visits, medicines, and wellness routines.",
        needs: ["Shared family care reminders", "Quick doctor teleconsult access", "Trustworthy privacy controls"],
      },
    ],
    problems: [
      { code: "HC_P01", title: "All-or-nothing fitness plans cause quick burnout", detail: "Missing one workout breaks a streak and makes users feel guilty and quit." },
      { code: "HC_P02", title: "Generic notifications get muted within days", detail: "Push alerts at random times like 'Drink water!' during meetings are ignored." },
      { code: "HC_P03", title: "Booking a nearby doctor appointment takes endless phone calls", detail: "Clinic slots are outdated online and patients still wait 45 minutes in the lobby." },
      { code: "HC_P04", title: "People forget daily medicines and follow-up checkups", detail: "Missed doses and skipped 6-month tests lead to preventable health setbacks." },
      { code: "HC_P05", title: "Prescriptions and lab reports are lost across photos and PDFs", detail: "At the clinic, patients scramble to find last year's blood test results." },
      { code: "HC_P06", title: "Users worry about privacy of sensitive health data", detail: "People avoid logging symptoms or mental health notes because they fear data leaks." },
      { code: "HC_P07", title: "Hard to know if a symptom needs a doctor or simple rest", detail: "Searching symptoms online causes panic instead of clear, calm guidance." },
      { code: "HC_P08", title: "No way to help aging parents stay on track remotely", detail: "Young adults living away worry whether their parents took medicines or saw the doctor." },
      { code: "HC_P09", title: "Workouts assume gym equipment or 60 free minutes", detail: "Busy users need 5–15 minute routines they can do in a hostel room or living room." },
      { code: "HC_P10", title: "Wellness apps don't connect habits to real health progress", detail: "Users log steps and sleep but never see how it improves energy or lab markers." },
    ],
    reviews: makeReviews("HC", [
      ["DESK", 2, "I missed one day because of exams, my 14-day streak reset to zero, and I lost all motivation."],
      ["DESK", 2, "It pinged me to meditate at 2:15 PM in the middle of a lecture. Muted all notifications."],
      ["CHRN", 2, "Booked a 5 PM clinic slot on the app, arrived on time, and the receptionist had no record of it."],
      ["CHRN", 2, "Spent 15 minutes scrolling through WhatsApp at the doctor's office looking for my old blood report."],
      ["CARE", 3, "Wish I could get a gentle alert if my mom forgets her evening blood pressure tablet."],
      ["DESK", 2, "Every beginner workout is 45 minutes with dumbbells. I have 10 minutes and a tiny dorm floor."],
      ["CHRN", 1, "Why does a habit tracker need my full medical history on signup? Feels unsafe."],
      ["DESK", 3, "I log sleep and water every day, but the app never shows me what's actually working."],
      ["CARE", 2, "Had a minor rash at 9 PM and just needed a quick 5-min doctor chat instead of an ER trip."],
      ["CHRN", 3, "A reliable medicine + lab follow-up reminder that syncs with my calendar would be a lifesaver."],
      ["DESK", 2, "Too many trackers on one screen—calories, steps, mood, water—it feels like homework."],
      ["CARE", 3, "Simple, private, and calm is all I want. Not another aggressive fitness bro app."],
    ]),
    feedback: [
      { from: "Behavioral Health Advisor", text: "Flexible '3 days a week' goals have 2.6x higher 60-day retention than rigid daily streaks." },
      { from: "Clinic Partner Network", text: "32% of booked slots result in no-shows because patients forget or cannot reschedule in one tap." },
      { from: "Privacy Audit", text: "64% of surveyed users want clear, encrypted local-first controls before entering health info." },
      { from: "User Research", text: "70% of students say 7–10 minute micro-routines are the only habits they sustain during busy weeks." },
      { from: "Caregiver Focus Group", text: "Families want lightweight check-in nudges without feeling like they are spying on parents." },
    ],
    competitors: [
      { name: "FitMax Pro", strength: "Rich workout videos, calorie database, and smartwatch sync.", weakness: "Intimidating for beginners and zero clinic/medical integration." },
      { name: "DocBook", strength: "Large directory of doctors and diagnostic labs.", weakness: "Purely transactional booking—does nothing for daily preventive habits." },
      { name: "Phone alarms & paper files", strength: "Free, simple, and completely private.", weakness: "Easy to dismiss alarms and paper prescriptions get lost." },
    ],
    features: [
      { code: "HC01", name: "Appointment booking", cost: 20, detail: "Real-time clinic slots with live queue status and 1-tap reschedule.", sample: "Dr. Nair · Confirmed 5:30 PM · 5m wait", icon: "calendar", problems: ["HC_P03"], personas: ["CHRN", "CARE"] },
      { code: "HC02", name: "Flexible habit tracker", cost: 15, detail: "Guilt-free weekly rhythm goals with rest days and progress insights.", sample: "4 of 5 mindful days · Energy up 18%", icon: "heart", problems: ["HC_P01", "HC_P10"], personas: ["DESK"] },
      { code: "HC03", name: "Smart reminders", cost: 15, detail: "Context-aware medicine, water, and checkup nudges at your chosen times.", sample: "Evening meds · Quiet hours respected", icon: "bell", problems: ["HC_P02", "HC_P04"], personas: ["CHRN", "DESK"] },
      { code: "HC04", name: "Guided micro-workouts", cost: 10, detail: "No-equipment 5–12 minute stretch, walk, and desk-reset routines.", sample: "7-min Neck & Desk Reset · No gear", icon: "clock", problems: ["HC_P09", "HC_P01"], personas: ["DESK"] },
      { code: "HC05", name: "Encrypted report vault", cost: 10, detail: "Private, locked folder for prescriptions and lab PDFs with 1-tap share.", sample: "12 reports · End-to-end encrypted", icon: "shield", problems: ["HC_P05", "HC_P06"], personas: ["CHRN", "CARE"] },
      { code: "HC06", name: "Family care circle", cost: 15, detail: "Optional shared medicine and appointment check-ins for loved ones.", sample: "Mom: Morning meds ✓ · Lab Fri 9 AM", icon: "users", problems: ["HC_P08", "HC_P04"], personas: ["CARE"] },
      { code: "HC07", name: "Teleconsult quick-chat", cost: 20, detail: "Verified doctor triage chat in under 10 minutes for everyday symptoms.", sample: "Dr. Mehta online · Avg reply 6 min", icon: "sparkles", problems: ["HC_P07", "HC_P03"], personas: ["CHRN", "CARE"] },
      { code: "HC08", name: "Calm symptom & sleep log", cost: 15, detail: "Quick 10-second daily check-in that spots patterns before visits.", sample: "Sleep 7.2h · Headaches down this week", icon: "book", problems: ["HC_P10", "HC_P07"], personas: ["DESK", "CHRN"] },
    ],
    customProblemPlaceholder: "e.g. Mental health check-ins feel clinical and robotic",
    customFeaturePlaceholder: "Feature name (e.g. Sleep Wind-Down Routine)",
  },

  // 6. E-COMMERCE & MARKETPLACES
  {
    id: "marketplace",
    name: "E-commerce & Marketplaces",
    shortName: "Marketplaces",
    emoji: "🛍️",
    awardTitle: "Best E-commerce & Marketplace Product",
    gradient: "from-violet-500 to-purple-600",
    badgeClass: "border-violet-500/40 bg-violet-500/15 text-violet-200",
    companyName: "TrustSwap",
    companyTagline: "Buy & sell pre-owned with confidence",
    situation:
      "TrustSwap is a peer-to-peer marketplace for pre-owned electronics, textbooks, furniture, and fashion. Listings are growing fast, but 64% of interested buyers drop off before paying because they fear scams or misrepresented item quality.",
    challenge:
      "Buyers hesitate to purchase pre-owned products because they cannot trust sellers or product quality.",
    metrics: [
      { label: "Active listings", value: "18,500" },
      { label: "Chat-to-purchase rate", value: "16%" },
      { label: "Dispute / scam reports", value: "8.4%" },
      { label: "App rating", value: "2.8 / 5" },
    ],
    personas: [
      {
        code: "BUY",
        name: "Cautious first-time buyer",
        summary: "Wants to save 40–60% on a laptop, phone, or bike, but is terrified of getting a broken product.",
        needs: ["Verified honest sellers", "Money-back buyer protection", "True proof of product condition"],
      },
      {
        code: "SELL",
        name: "Casual student / home seller",
        summary: "Decluttering old gadgets, books, or furniture and wants fast, safe sales without endless lowballers.",
        needs: ["Quick 60-second listing flow", "Fair price guidance", "Serious verified buyers"],
      },
      {
        code: "PWR",
        name: "Local micro-reseller",
        summary: "Refurbishes and sells 15+ items a month and wants to stand out from shady accounts.",
        needs: ["Credible reputation & badges", "Smooth logistics & pickup", "Fair dispute resolution"],
      },
    ],
    problems: [
      { code: "MK_P01", title: "Fake listings and advance-payment scams", detail: "Scammers post stock photos, ask for UPI advance outside the app, and vanish." },
      { code: "MK_P02", title: "Item condition is hidden behind blurry or edited photos", detail: "Scratches, battery wear, and defects are only discovered after paying." },
      { code: "MK_P03", title: "No safe payment hold until the buyer inspects the item", detail: "Buyers fear paying first; sellers fear shipping without guaranteed payment." },
      { code: "MK_P04", title: "Sellers flooded with spam and extreme lowball messages", detail: "A ₹20,000 laptop gets 30 messages saying '₹5,000 cash today?'." },
      { code: "MK_P05", title: "Meeting strangers for local pickup feels unsafe", detail: "Buyers and sellers are uncomfortable sharing home addresses or meeting in empty lots." },
      { code: "MK_P06", title: "Hard to tell what a fair second-hand price is", detail: "Sellers overprice items that never sell; buyers worry they are being ripped off." },
      { code: "MK_P07", title: "Creating a good listing takes too long", detail: "Casual sellers abandon half-filled forms because specs and categories are tedious." },
      { code: "MK_P08", title: "Disputes take weeks with no clear evidence", detail: "When an item arrives damaged, it becomes the buyer's word against the seller's." },
      { code: "MK_P09", title: "Zero accountability for repeat bad sellers", detail: "Banned accounts simply register again with a new phone number." },
      { code: "MK_P10", title: "Bulky items like chairs or bikes have no delivery option", detail: "Great deals fail because neither person has a vehicle to transport them." },
    ],
    reviews: makeReviews("MK", [
      ["BUY", 1, "Paid ₹3,000 advance for a 'mint condition' tablet and the seller blocked me. Never trusting this again."],
      ["BUY", 2, "Photos looked brand new, but the phone battery was at 64% and the speaker crackled."],
      ["SELL", 2, "Listed my desk for ₹4,000 and got 22 '₹1,000 bro?' messages in one hour. Exhausting."],
      ["BUY", 2, "If the app held my money safely until I checked the laptop on delivery, I'd buy right now."],
      ["PWR", 3, "I've sold 40 refurbished headphones with zero complaints, yet my profile looks identical to a 1-day scam account."],
      ["SELL", 2, "Tried listing 5 textbooks and gave up after 10 minutes of mandatory dropdown fields."],
      ["BUY", 2, "I don't want to go to a stranger's apartment to pick up a guitar. Need safe public meetups."],
      ["PWR", 2, "Buyer claimed the box was empty, and support had no unboxing check so I lost ₹6,000."],
      ["SELL", 3, "No idea how to price my 2-year-old monitor—a suggested price range would help so much."],
      ["BUY", 3, "A mandatory 10-second live video of the item working would filter out 90% of fakes."],
      ["SELL", 2, "Great buyer wanted my study table, but we couldn't arrange a local van cheaply."],
      ["BUY", 2, "Too many stock photos pulled from Amazon instead of real pictures of the actual product."],
    ]),
    feedback: [
      { from: "Trust & Safety Team", text: "87% of scams happen when buyers are lured off-platform or buy from accounts under 7 days old." },
      { from: "Conversion Analytics", text: "Listings with verified seller badges and short videos convert 3.4x higher than photo-only listings." },
      { from: "Seller Survey", text: "Top reason casual sellers quit is spam/lowball chat messages (58%)." },
      { from: "Dispute Desk", text: "Escrow payment protection cuts scam losses by 90% and doubles buyer willingness to pay." },
      { from: "Logistics Pilot", text: "Partnering with local cafes and campus hubs as safe pickup zones increased completed trades by 41%." },
    ],
    competitors: [
      { name: "QuickClassifieds", strength: "Massive local traffic and free to post anything.", weakness: "Notorious for scams, zero payment protection, and spam chats." },
      { name: "RefurbHub", strength: "Certified refurbished electronics with warranty.", weakness: "Only sells phones/laptops and charges high retail markups." },
      { name: "College / Neighborhood Chat Groups", strength: "High community trust since people know each other.", weakness: "Unsearchable, messy, and tiny selection." },
    ],
    features: [
      { code: "MK01", name: "Buyer protection & escrow", cost: 20, detail: "Payment held safely in app and released only after buyer confirms item.", sample: "₹14,500 protected · Release on check", icon: "shield", problems: ["MK_P01", "MK_P03"], personas: ["BUY", "PWR"] },
      { code: "MK02", name: "Seller verification", cost: 15, detail: "ID + college/work badge and verified trade history on profiles.", sample: "Verified Seller · 19 smooth trades", icon: "check", problems: ["MK_P01", "MK_P09"], personas: ["BUY", "PWR"] },
      { code: "MK03", name: "Smart product listings", cost: 15, detail: "60-second photo/video upload with auto-filled specs & live condition check.", sample: "10s live video verified · Real photos", icon: "sparkles", problems: ["MK_P02", "MK_P07"], personas: ["SELL", "BUY"] },
      { code: "MK04", name: "Instant price estimator", cost: 10, detail: "Shows fair market range based on recent completed local sales.", sample: "Fair price: ₹12,000 – ₹14,500", icon: "tag", problems: ["MK_P06"], personas: ["SELL", "BUY"] },
      { code: "MK05", name: "Safe local pickup zones", cost: 10, detail: "Suggested verified public hubs (cafes, campus gates) for safe handoffs.", sample: "Meet at Metro Plaza Hub · Well-lit", icon: "map-pin", problems: ["MK_P05", "MK_P10"], personas: ["BUY", "SELL"] },
      { code: "MK06", name: "Anti-spam offer filter", cost: 15, detail: "Sellers set a minimum offer floor; blocks off-app scam links automatically.", sample: "Min offer ₹3,200 · Scam links blocked", icon: "bell", problems: ["MK_P04", "MK_P01"], personas: ["SELL", "PWR"] },
      { code: "MK07", name: "Quality inspection badge", cost: 20, detail: "Guided checklist + optional doorstep check for high-value electronics.", sample: "12-pt Check Passed · Battery 91%", icon: "search", problems: ["MK_P02", "MK_P08"], personas: ["BUY", "PWR"] },
      { code: "MK08", name: "Fast dispute resolution", cost: 15, detail: "Structured unboxing proof + 48-hour fair mediation for both sides.", sample: "Protected claim · Resolved in 24h", icon: "wallet", problems: ["MK_P08", "MK_P03"], personas: ["BUY", "PWR"] },
    ],
    customProblemPlaceholder: "e.g. Buyers ghost sellers after agreeing to meet up",
    customFeaturePlaceholder: "Feature name (e.g. Doorstep Local Van Delivery)",
  },

  // 7. ENTERTAINMENT & SOCIAL EXPERIENCES
  {
    id: "entertainment",
    name: "Entertainment & Social Experiences",
    shortName: "Entertainment",
    emoji: "🎟️",
    awardTitle: "Best Entertainment & Social Product",
    gradient: "from-fuchsia-500 to-amber-500",
    badgeClass: "border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-200",
    companyName: "VibePass",
    companyTagline: "Discover events & go together",
    situation:
      "VibePass is an event discovery and ticketing app for concerts, comedy shows, workshops, and local meetups. Plenty of people browse events on Friday afternoons, yet 76% leave without booking because they have no one to go with or aren't sure an event is worth it.",
    challenge:
      "People want to attend events but don't know what is happening or whom to go with.",
    metrics: [
      { label: "Monthly browsers", value: "36,000" },
      { label: "Browse-to-ticket rate", value: "12%" },
      { label: "Solo attendee drop-off", value: "76%" },
      { label: "App rating", value: "3.2 / 5" },
    ],
    personas: [
      {
        code: "NEW",
        name: "Newcomer to the city / campus",
        summary: "Wants to make friends and explore indie gigs, board-game nights, or treks, but hates showing up alone.",
        needs: ["Find friendly people going to the same event", "Niche interest-based discovery", "Safe verified communities"],
      },
      {
        code: "PLAN",
        name: "Weekend squad planner",
        summary: "Organizes outings for 3–6 friends and gets frustrated by slow replies and sold-out tickets.",
        needs: ["Quick group event voting", "Split ticket checkout", "Honest event reviews & vibe check"],
      },
      {
        code: "HOST",
        name: "Local club / indie organizer",
        summary: "Runs comedy open-mics, workshops, or music nights and struggles to fill seats reliably.",
        needs: ["Targeted local audience reach", "Smooth check-in & ticketing", "Repeat community members"],
      },
    ],
    problems: [
      { code: "EN_P01", title: "People skip events because they have no one to go with", detail: "Going solo to a concert or meetup feels awkward, so interested users stay home." },
      { code: "EN_P02", title: "Great local events are buried across 20 Instagram pages", detail: "Users hear about cool workshops or indie shows on Monday—after they already happened." },
      { code: "EN_P03", title: "Friends flake after someone buys group tickets", detail: "One friend pays for 5 tickets upfront and gets stuck paying for last-minute dropouts." },
      { code: "EN_P04", title: "Event posters exaggerate the vibe and crowd", detail: "Users pay ₹800 for a hyped 'festival' that turns out to be 12 people in a tiny room." },
      { code: "EN_P05", title: "Hidden ticketing fees and slow refund policies", detail: "High booking fees and zero clarity when plans change deter impulse bookings." },
      { code: "EN_P06", title: "Hard to find niche hobby communities", detail: "Mainstream apps only push big Bollywood concerts and ignore run clubs, book swaps, or coding jams." },
      { code: "EN_P07", title: "Safety concerns when meeting strangers for events", detail: "Users want verified profiles and small group meetups rather than random unmoderated chats." },
      { code: "EN_P08", title: "Coordinating which event to pick takes too long", detail: "By the time a group agrees on a Saturday show, early-bird tickets are sold out." },
      { code: "EN_P09", title: "Connections vanish right after the event ends", detail: "People meet cool folks at a workshop but have no easy way to stay in touch for next weekend." },
      { code: "EN_P10", title: "No personalized weekend calendar or reminders", detail: "Users save events and completely forget about them until Sunday night." },
    ],
    reviews: makeReviews("EN", [
      ["NEW", 2, "Found an awesome indie music night 10 mins away, but didn't book because I didn't want to stand there alone."],
      ["PLAN", 2, "I saw three great events on Instagram stories AFTER they were already over. Why isn't there one clean feed?"],
      ["PLAN", 2, "Bought 4 comedy tickets for my friends, two cancelled last minute, and I ate ₹1,200."],
      ["NEW", 2, "Paid ₹600 for a 'networking mixer' that had 9 people and broken speakers. Need real attendee ratings."],
      ["NEW", 3, "I'm into photography walks and board games, not loud clubbing—the home feed shows me zero relevant stuff."],
      ["PLAN", 2, "Sent 4 links to our group chat. Nobody voted until Friday night and everything was sold out."],
      ["HOST", 3, "We run weekly open mics with 40 seats, but small organizers get buried below big stadium ads."],
      ["NEW", 2, "I'd love to join a group going to a concert, as long as profiles are verified and safe."],
      ["PLAN", 2, "Two ₹400 tickets had ₹190 in 'convenience fees' tacked on at the end."],
      ["NEW", 3, "Met great people at a Sunday run club, wish there was a community space for attendees afterwards."],
      ["PLAN", 3, "A 'split pay' button where each friend pays their own share to lock the group booking would be amazing."],
      ["HOST", 2, "Half our RSVPs forget the event time because there's no calendar sync or reminder."],
    ]),
    feedback: [
      { from: "User Survey", text: "72% of young adults say they skipped at least 3 events last month purely because they had no company." },
      { from: "Discovery Analytics", text: "Users who follow 3+ niche interests book 4x more tickets than users browsing the generic feed." },
      { from: "Ticketing Ops", text: "Group bookings convert 55% faster when each member pays their own share within a 2-hour hold." },
      { from: "Safety Advisory", text: "Small 4–6 person verified 'Go-Together' squads feel much safer than 1-on-1 stranger matching." },
      { from: "Indie Hosts", text: "Verified past-attendee photos and ratings increase ticket sales by 38% for smaller events." },
    ],
    competitors: [
      { name: "TicketGiant", strength: "Exclusive access to huge stadium concerts, movies, and big festivals.", weakness: "Zero social/group-finding features and steep convenience fees." },
      { name: "Instagram & WhatsApp", strength: "Where indie clubs and organizers post fresh flyers.", weakness: "Impossible to search by date/neighborhood and no ticketing." },
      { name: "MeetupClubs", strength: "Good for niche tech and hobby groups.", weakness: "Outdated UI, poor local youth vibe, and weak ticket experience." },
    ],
    features: [
      { code: "EN01", name: "Smart event discovery", cost: 20, detail: "Personalized weekend feed by interest, budget, and distance—no clutter.", sample: "Indie Acoustic · Sat 7 PM · ₹299 · 2km", icon: "search", problems: ["EN_P02", "EN_P06"], personas: ["NEW", "PLAN"] },
      { code: "EN02", name: "Group planning & polls", cost: 15, detail: "Share a 3-event shortlist so friends vote and lock plans in 2 minutes.", sample: "Comedy vs Jazz · 4/5 voted Comedy", icon: "users", problems: ["EN_P08", "EN_P03"], personas: ["PLAN"] },
      { code: "EN03", name: "Ticket booking & split pay", cost: 15, detail: "Transparent prices + 2-hour group hold where each friend pays their share.", sample: "4 seats held · 3/4 paid · ₹350 each", icon: "ticket", problems: ["EN_P03", "EN_P05"], personas: ["PLAN", "HOST"] },
      { code: "EN04", name: "Verified vibe & host ratings", cost: 10, detail: "Real photos, crowd size, and honest ratings from verified past attendees.", sample: "4.7★ · 'Super welcoming crowd, 60 ppl'", icon: "check", problems: ["EN_P04"], personas: ["NEW", "PLAN"] },
      { code: "EN05", name: "Smart calendar & reminders", cost: 10, detail: "Auto-syncs booked events with friend check-in and departure alerts.", sample: "Starts in 2h · 3 squadmates confirmed", icon: "calendar", problems: ["EN_P10"], personas: ["PLAN", "HOST"] },
      { code: "EN06", name: "Post-event communities", cost: 15, detail: "Event-only group space to share photos and plan the next hangout.", sample: "Sunday Run Club · 42 members active", icon: "sparkles", problems: ["EN_P09", "EN_P06"], personas: ["NEW", "HOST"] },
      { code: "EN07", name: "Safe 'Go-Together' squads", cost: 20, detail: "Match solo goers into verified 4–6 person squads with shared interests.", sample: "5 verified fans going to Indie Night", icon: "shield", problems: ["EN_P01", "EN_P07"], personas: ["NEW"] },
      { code: "EN08", name: "Indie host boost & check-in", cost: 15, detail: "QR check-in and smart local reach for college clubs and indie creators.", sample: "38/40 seats filled · QR scanner live", icon: "bell", problems: ["EN_P02", "EN_P06"], personas: ["HOST"] },
    ],
    customProblemPlaceholder: "e.g. Ticket scalpers buy out affordable passes in seconds",
    customFeaturePlaceholder: "Feature name (e.g. Verified Ticket Resale at Face Value)",
  },
];

export const DEFAULT_TOPIC: TopicId = "food";

export const TOPIC_IDS = TOPICS.map((t) => t.id) as TopicId[];

export const topicById = new Map<TopicId, TopicScenario>(TOPICS.map((t) => [t.id, t]));

export function isTopicId(v: unknown): v is TopicId {
  return typeof v === "string" && topicById.has(v as TopicId);
}

export function getTopic(id?: string | null): TopicScenario {
  if (id && isTopicId(id)) return topicById.get(id)!;
  return topicById.get(DEFAULT_TOPIC)!;
}

// Flat lookup maps across all 7 industries (all codes are globally unique)
export const ALL_FEATURES = TOPICS.flatMap((t) => t.features.map((f) => ({ ...f, topic: t.id })));
export const ALL_PROBLEMS = TOPICS.flatMap((t) => t.problems.map((p) => ({ ...p, topic: t.id })));
export const ALL_PERSONAS = TOPICS.flatMap((t) => t.personas.map((p) => ({ ...p, topic: t.id })));

export const featureByCode = new Map(ALL_FEATURES.map((f) => [f.code, f]));
export const problemByCode = new Map(ALL_PROBLEMS.map((p) => [p.code, p]));
export const personaByCode = new Map(ALL_PERSONAS.map((p) => [p.code, p]));
