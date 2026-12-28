import { jsPDF } from 'jspdf';
import { SYLLABUS_TOPICS } from '../data/syllabus';

/**
 * Generates a clean, multi-page user guide PDF explaining every feature,
 * study rule, spacing interval, and how to use SOC Lock-In effectively.
 */
export function buildUserGuidePdf(): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 54;

  const ACCENT: [number, number, number] = [15, 76, 129]; // #0F4C81
  const INK: [number, number, number] = [17, 24, 39]; // #111827
  const MUTED: [number, number, number] = [82, 96, 113]; // #526071
  const HAIRLINE: [number, number, number] = [221, 226, 234]; // #DDE2EA
  const SOFT_BG: [number, number, number] = [246, 247, 249]; // #F6F7F9

  let y = 56;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 54;
    }
  };

  const addSectionHeading = (num: string, title: string) => {
    ensureSpace(44);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...ACCENT);
    doc.text(`${num}  ${title}`, marginX, y);
    y += 6;
    doc.setDrawColor(...HAIRLINE);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;
  };

  const addParagraph = (text: string, size = 10, color = INK, spacingAfter = 10) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth) as string[];
    const lineHeight = size * 1.45;
    ensureSpace(lines.length * lineHeight + spacingAfter);
    doc.text(lines, marginX, y);
    y += lines.length * lineHeight + spacingAfter;
  };

  const addBullet = (lead: string, detail: string) => {
    const combined = `${lead}: ${detail}`;
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(combined, contentWidth - 14) as string[];
    const lineHeight = 13.5;
    ensureSpace(lines.length * lineHeight + 4);
    doc.setTextColor(...ACCENT);
    doc.setFont('helvetica', 'bold');
    doc.text('•', marginX + 2, y);
    doc.setTextColor(...INK);
    doc.setFont('helvetica', 'bold');
    const leadText = `${lead}: `;
    const leadWidth = doc.getTextWidth(leadText);
    doc.text(leadText, marginX + 14, y);
    doc.setFont('helvetica', 'normal');
    const firstRemainder = doc.splitTextToSize(
      detail,
      Math.max(80, contentWidth - 14 - leadWidth),
    ) as string[];
    if (firstRemainder.length > 0) {
      doc.text(firstRemainder[0], marginX + 14 + leadWidth, y);
      y += lineHeight;
      const restText = detail.slice(firstRemainder[0].length).trimStart();
      if (restText) {
        const restLines = doc.splitTextToSize(restText, contentWidth - 14) as string[];
        for (const rl of restLines) {
          ensureSpace(lineHeight + 2);
          doc.text(rl, marginX + 14, y);
          y += lineHeight;
        }
      }
    } else {
      y += lineHeight;
    }
    y += 4;
  };

  const addCallout = (title: string, body: string) => {
    doc.setFontSize(9.5);
    const bodyLines = doc.splitTextToSize(body, contentWidth - 28) as string[];
    const boxHeight = 28 + bodyLines.length * 13.5 + 10;
    ensureSpace(boxHeight + 10);
    doc.setFillColor(...SOFT_BG);
    doc.setDrawColor(...HAIRLINE);
    doc.roundedRect(marginX, y, contentWidth, boxHeight, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...ACCENT);
    doc.text(title, marginX + 14, y + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(bodyLines, marginX + 14, y + 34);
    y += boxHeight + 14;
  };

  // ---------- Cover Banner (Page 1) ----------
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, pageWidth, 134, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('USER GUIDE & FEATURE HANDBOOK', marginX, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text('SOC Lock-In', marginX, 74);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    'Active-recall revision, topic clarity ranking, guided learning paths & consistency tracker',
    marginX,
    98,
  );
  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, marginX, 118);

  y = 164;

  // Section 1
  addSectionHeading('01', 'What SOC Lock-In Solves');
  addParagraph(
    'SOC Lock-In is built specifically for Computing Systems undergraduates preparing for entry-level SOC Analyst roles. Instead of passively rereading notes or drowning in hundreds of resources, it keeps you focused on three core principles:',
  );
  addBullet(
    'Strict Tier Prioritization',
    'Focuses you on Tier 1 Foundations (Networking, Linux/Windows, IAM, Hashing, Wireshark/Nmap) before Tier 2 Core SOC skills (SIEM, Phishing, Malware, Frameworks), while parking Tier 3 topics for later.',
  );
  addBullet(
    'Anti-Boredom Active Recall',
    'Every flashcard puts you in the analyst seat with a realistic 2–4 sentence alert scenario on the front and a plain-English analogy, interview angle, and exact command/log check on the back.',
  );
  addBullet(
    'Zero Fake Progress',
    'All streaks, Deep Days, Saved Days, confidence averages, and topic rankings start honestly at 0 / unassessed and update solely from real timestamps and reviews you complete.',
  );

  // Section 2
  addSectionHeading('02', 'The Four Core Views');
  addBullet(
    'Today (Lock-In Screen)',
    'Shows the real system date, active schedule mode (Holiday or Final Year), weekly Deep Days / Saved Days / Active Streak / Due Cards strip, the interactive Study Block Timer, your active priority topic with its inline Learning Guide, and the Low-Energy Mode shortcut.',
  );
  addBullet(
    'Review (Scenario Card Player)',
    'Pulls cards genuinely due based on spaced repetition timestamps (or filter by All, Tier 1–3, or Topic). Press Space to reveal the answer and 1, 3, or 5 to rate recall. Stuck on a card? Open "Need a refresher? See what to learn & where" right inside the card.',
  );
  addBullet(
    'Roadmap (Tiers & Clarity Ranking)',
    'Switch between "By priority tier" (19 syllabus topics across Tier 1, 2, and 3 with the Tier 2 advisory gate) and "Clear vs. unclear ranking" (ranks your weakest reviewed topics first so you know immediately what needs work, separates Clear topics >= 4.0/5, and lists Unassessed topics separately).',
  );
  addBullet(
    'Add Card (Create, Edit & Manage)',
    'Fast template designed to turn daily mistakes into Scenario Cards in under a minute, with live card preview, character validation matching Firestore rules, search/tier filtering, editing, and inline delete confirmation.',
  );

  // Section 3
  addSectionHeading('03', 'Topic Learning Guides: What to Learn & Where');
  addParagraph(
    `Every single one of the ${SYLLABUS_TOPICS.length} syllabus topics includes a built-in Learning Guide accessible from the Today screen (Active Focus Topic), every Roadmap row ("Learn guide"), and inside the Review player ("Need a refresher?"). Each guide provides:`,
  );
  addBullet('What to learn step by step', '3–4 concrete sub-skills expected in entry-level SOC interviews.');
  addBullet(
    'Where to learn it',
    'Curated reputable links including Google Cybersecurity Certificate (Coursera), Professor Messer Security+ SY0-701, TryHackMe paths, Cloudflare Learning Center, Linux Journey, Microsoft Learn, Wireshark/Nmap docs, Splunk Docs, NIST SP 800-61, MITRE ATT&CK, OWASP, and PortSwigger.',
  );
  addBullet(
    'Hands-on practice task',
    'One specific mini-lab you can run yourself so knowledge translates into practical analyst reflexes.',
  );

  // Section 4
  addSectionHeading('04', 'Spaced Repetition & Confidence Ratings');
  addParagraph(
    'When you finish reading a scenario card and reveal the answer, rate your recall honestly. Next due dates are calculated strictly from the real current timestamp and saved atomically with your review history:',
  );

  // Clean 3-column table for ratings
  ensureSpace(98);
  const colX = [marginX, marginX + 120, marginX + 260];
  doc.setFillColor(...SOFT_BG);
  doc.rect(marginX, y, contentWidth, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text('RATING', colX[0] + 8, y + 14);
  doc.text('FIRST INTERVAL', colX[1] + 8, y + 14);
  doc.text('SCHEDULING BEHAVIOR', colX[2] + 8, y + 14);
  y += 22;

  const ratingRows = [
    ['1 — Lost', '1 day', 'Brings the card back tomorrow and lowers ease slightly.'],
    ['3 — Shaky', '3 days', 'Repeats in a few days and scales gently (x1.35) on retries.'],
    ['5 — Locked In', '7 days', 'Expands intervals progressively as real reviews stay strong.'],
  ];
  for (const row of ratingRows) {
    doc.setDrawColor(...HAIRLINE);
    doc.line(marginX, y + 24, pageWidth - marginX, y + 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(row[0], colX[0] + 8, y + 16);
    doc.setFont('courier', 'normal');
    doc.text(row[1], colX[1] + 8, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.text(row[2], colX[2] + 8, y + 16);
    y += 24;
  }
  y += 14;

  // Section 5
  addSectionHeading('05', 'How Topic Clarity Ranking Works');
  addParagraph(
    'Open Roadmap > "Clear vs. unclear ranking" to immediately see where you stand. Topics are never guessed or artificially scored — they are sorted strictly from real reviewed Scenario Cards:',
  );
  addBullet(
    'Needs Work (Unclear)',
    'Reviewed topics with average confidence below 4.0 / 5. Sorted lowest score first so your #1 weakest topic sits right at the top.',
  );
  addBullet(
    'Clear (Strong)',
    'Reviewed topics with average confidence of 4.0 / 5 or higher. Sorted highest confidence first, with more reviewed cards breaking ties.',
  );
  addBullet(
    'Not Assessed Yet',
    'Topics with zero reviewed cards stay cleanly separated in Tier order so you never mistake an unstarted topic for a weak one.',
  );

  // Section 6
  addSectionHeading('06', 'Schedule Modes & Consistency Rules');
  addBullet(
    'Holiday Mode (Now – May)',
    'Target: 3–4 Deep Days per week. Each Deep Day threshold is 180+ logged study minutes split across anti-boredom blocks: Block 1 Active Recall (30–45m) -> Block 2 Deep Concept Revision (90m) -> Mandatory Break (15–30m away from screen) -> Block 3 Hands-on Lab (90m) -> Block 4 Mistake Conversion & Wrap-Up (30–45m).',
  );
  addBullet(
    'Final Year Mode (June Onward)',
    'Scales cleanly to 30–60 minutes per session (30+ min counts as a Deep Day) with 4 compact blocks so university deadlines never break your habit or trigger guilt.',
  );
  addBullet(
    'Low-Energy Mode (Saved Day Rule)',
    'On busy, tired, or distracted days, tap "Low-Energy Mode (Do 2 Scenarios)" (~5–10 minutes). Completing 2 real reviews in a day automatically logs a Saved Day and preserves your active streak.',
  );

  // Section 7
  addSectionHeading('07', 'Quick-Start Routine & Tips');
  addCallout(
    'Recommended First Session (15–20 Minutes)',
    '1. Sign in with Google so every card and review saves privately to Firestore.\n2. On Today, either click "Load 6 real Tier 1 starter cards" or add 1–2 cards from a mistake you hit today.\n3. Open Review and answer your first 2 scenarios honestly using 1, 3, or 5.\n4. Visit Roadmap > "Clear vs. unclear ranking" to see your real ranking update live.\n5. Anytime a topic feels unfamiliar, click "Learn guide" for exact steps, free links, and a mini-lab.',
  );

  addBullet(
    'Using on Phone & Desktop',
    'Open the shared app URL on your phone and sign in with the same Google account. Your cards, review dates, logs, and active mode sync automatically across devices.',
  );
  addBullet(
    'Tier 2 Advisory Gate',
    'Tier 2 focus displays an advisory reminder until at least 5 of 8 Tier 1 topics have a reviewed card and Tier 1 averages 3.5 / 5. You can always override the gate intentionally if a course or interview requires a specific Tier 2 topic early.',
  );
  addBullet(
    'Privacy & Security',
    'Your data is strictly isolated to your authenticated Google UID inside Firestore security rules. No public feed, leaderboards, or filler telemetry exist in this app.',
  );

  // Footer page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...HAIRLINE);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('SOC Lock-In — User Guide & Feature Handbook', marginX, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  return doc;
}

export function downloadUserGuidePdf(): void {
  const doc = buildUserGuidePdf();
  doc.save('SOC-Lock-In-User-Guide.pdf');
}
