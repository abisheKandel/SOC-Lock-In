import type { PriorityTier, ScenarioCardDraft, SyllabusTopic } from '../types/soc';

export const TIER_METADATA: Record<
  PriorityTier,
  { label: string; shortLabel: string; subtitle: string; guidance: string }
> = {
  1: {
    label: 'Tier 1 — Non-Negotiable Foundations',
    shortLabel: 'Tier 1',
    subtitle: 'Master first before moving deep into SOC triage.',
    guidance:
      'Hiring managers test these fundamentals in nearly every entry-level SOC Analyst interview.',
  },
  2: {
    label: 'Tier 2 — Core SOC Skills',
    shortLabel: 'Tier 2',
    subtitle: 'High-priority alert triage, attacks, and response frameworks.',
    guidance:
      'Build real confidence in Tier 1 networking, OS basics, and security concepts first so logs and attacks make sense.',
  },
  3: {
    label: 'Tier 3 — Park for Later',
    shortLabel: 'Tier 3',
    subtitle: 'Low priority until Tier 1 & 2 foundations feel solid.',
    guidance:
      'Keep these visible on your roadmap, but avoid letting them pull focus away from job-ready Level 1 fundamentals.',
  },
};

export const SYLLABUS_TOPICS: SyllabusTopic[] = [
  // Tier 1 — Non-Negotiable Foundations
  {
    id: 'net-tcp-udp-ip',
    tier: 1,
    category: 'Networking',
    name: 'TCP/UDP, IP & Ports',
    description:
      'How packets move across IP addresses, three-way handshakes, stateless UDP traffic, and common service ports (22, 53, 80, 443, 445, 3389).',
    order: 1,
    keyConcepts: ['TCP 3-way handshake', 'SYN/ACK/RST flags', 'UDP vs TCP', 'Common ports'],
    certAlignment: 'Google Cyber C3 · Security+ SY0-701',
    guide: {
      estimatedTime: '3–4 hrs',
      whatToLearn: [
        'Explain IPv4 addressing, subnets, and private vs. public IP ranges (RFC 1918).',
        'Trace the TCP 3-way handshake (SYN, SYN-ACK, ACK) and connection teardown (FIN/RST).',
        'Contrast reliable TCP with connectionless UDP and name real protocols for each.',
        'Memorize high-frequency SOC ports: 21, 22, 23, 25, 53, 80, 123, 443, 445, 3389.',
      ],
      whereToLearn: [
        {
          title: 'Course 3: Connect and Protect (Networks)',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Pre Security Learning Path (Network Fundamentals)',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/presecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Security+ SY0-701 Networking Videos',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Open Wireshark on your own computer, visit one HTTPS website, and trace the first SYN → SYN-ACK → ACK handshake in a single TCP stream.',
    },
  },
  {
    id: 'net-dns-http',
    tier: 1,
    category: 'Networking',
    name: 'DNS & HTTP/HTTPS',
    description:
      'Name resolution records, HTTP methods and status codes, TLS handshakes, and how suspicious web or DNS lookups show up in logs.',
    order: 2,
    keyConcepts: ['A/AAAA/TXT/MX records', 'HTTP verbs & 4xx/5xx', 'TLS vs plaintext', 'Beaconing patterns'],
    certAlignment: 'Google Cyber C3 · Security+ SY0-701',
    guide: {
      estimatedTime: '2–3 hrs',
      whatToLearn: [
        'Walk through how recursive DNS resolves a domain name and read A, AAAA, CNAME, MX, and TXT records.',
        'Recognize common HTTP methods (GET, POST, PUT, DELETE) and status families (2xx, 3xx, 4xx, 5xx).',
        'Explain why HTTPS encrypts payloads with TLS while still exposing SNI/domain metadata in logs.',
        'Spot suspicious DNS signs: long random subdomains, excessive TXT queries, and rhythmic beaconing.',
      ],
      whereToLearn: [
        {
          title: 'How DNS, HTTP & TLS Work',
          provider: 'Cloudflare Learning Center',
          url: 'https://www.cloudflare.com/learning/',
          cost: 'Free',
        },
        {
          title: 'Pre Security: How The Web Works',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/presecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Course 3: Network Security Modules',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Run nslookup (or dig) on a normal domain to inspect A and TXT records, then open browser DevTools → Network to inspect one GET request’s headers and status code.',
    },
  },
  {
    id: 'net-firewalls-nat',
    tier: 1,
    category: 'Networking',
    name: 'Firewalls, NAT & Segmentation',
    description:
      'Stateful vs stateless filtering, allow/deny rule order, NAT translation, DMZ placement, and VPN boundaries.',
    order: 3,
    keyConcepts: ['Rule evaluation order', 'RFC 1918 private IPs', 'Egress filtering', 'DMZ & VLANs'],
    certAlignment: 'Google Cyber C3 · Security+ SY0-701',
    guide: {
      estimatedTime: '2–3 hrs',
      whatToLearn: [
        'Contrast stateless packet filters with stateful firewalls and explain top-down rule evaluation (first match wins).',
        'Explain NAT and why external logs show your public IP while internal logs show private RFC 1918 IPs.',
        'Describe why organizations separate public servers (DMZ), workstations, and critical databases with VLANs.',
        'Identify why outbound (egress) rules matter just as much as blocking inbound ports.',
      ],
      whereToLearn: [
        {
          title: 'Course 3: Firewalls, Proxy Servers & VPNs',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Security+ SY0-701 Network Architecture',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
        {
          title: 'What Is a Firewall / NAT?',
          provider: 'Cloudflare Learning Center',
          url: 'https://www.cloudflare.com/learning/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Sketch a simple home or office network diagram labeling Internet → Router (NAT/Firewall) → DMZ → Internal LAN, and write 4 allow/deny firewall rules in priority order.',
    },
  },
  {
    id: 'os-linux-cli',
    tier: 1,
    category: 'Operating Systems',
    name: 'Linux CLI & Permissions',
    description:
      'File navigation, log inspection with grep/awk/tail, chmod/chown permissions, running processes, and SSH auth logs.',
    order: 4,
    keyConcepts: ['grep & journalctl', 'rwx permissions', 'ps & ss/netstat', '/var/log/auth.log'],
    certAlignment: 'Google Cyber C4 · Security+ SY0-701',
    guide: {
      estimatedTime: '4–5 hrs',
      whatToLearn: [
        'Navigate directories and inspect files comfortably using ls, cd, cat, less, head, tail, and find.',
        'Filter security logs with pipes using grep, sort, uniq -c, cut, and awk.',
        'Read Linux permission strings (-rwxr-xr--) and know what chmod/chown and sudo actually allow.',
        'List running processes (ps aux) and listening network ports (ss -tulnp), and check SSH logs (/var/log/auth.log).',
      ],
      whereToLearn: [
        {
          title: 'Course 4: Tools of the Trade — Linux & SQL',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Grasshopper & Journeyman Tracks',
          provider: 'Linux Journey',
          url: 'https://linuxjourney.com/',
          cost: 'Free',
        },
        {
          title: 'Cyber Security 101: Linux Fundamentals',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/cybersecurity101',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'On a Linux terminal or VM, create a sample auth log file and write a single piped grep + awk + sort + uniq -c command to rank the top IP addresses with failed logins.',
    },
  },
  {
    id: 'os-windows-basics',
    tier: 1,
    category: 'Operating Systems',
    name: 'Windows & Event Logs Basics',
    description:
      'Event Viewer fundamentals, logon IDs (4624, 4625, 4688), PowerShell execution visibility, and startup persistence locations.',
    order: 5,
    keyConcepts: ['Event ID 4624/4625', 'Event ID 4688', 'Task Scheduler & Run keys', 'Services'],
    certAlignment: 'Google Cyber C4 · Security+ SY0-701',
    guide: {
      estimatedTime: '3–4 hrs',
      whatToLearn: [
        'Navigate Event Viewer (Application, System, Security) and filter by Event ID and timestamp.',
        'Memorize essential Security IDs: 4624 (logon success), 4625 (logon failure), 4688 (process creation), 4720 (new account).',
        'Distinguish interactive (Type 2), network (Type 3), and RDP (Type 10) logons.',
        'Know common Windows persistence spots: Run registry keys, Startup folders, Scheduled Tasks, and Services.',
      ],
      whereToLearn: [
        {
          title: 'Basic Security Audit Policies & Event IDs',
          provider: 'Microsoft Learn',
          url: 'https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/basic-security-audit-policies',
          cost: 'Free',
        },
        {
          title: 'Cyber Security 101: Windows Fundamentals',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/cybersecurity101',
          cost: 'Free / Paid',
        },
        {
          title: 'SOC Level 1: Windows & Endpoint Monitoring',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Open Windows Event Viewer (or a lab VM), filter Security logs for Event ID 4624, and inspect the Account Name, Logon Type, and Source Network Address fields.',
    },
  },
  {
    id: 'sec-cia-iam',
    tier: 1,
    category: 'Core Security',
    name: 'CIA Triad, IAM & Least Privilege',
    description:
      'Confidentiality, Integrity, Availability trade-offs, AuthN vs AuthZ, MFA, RBAC, and the principle of least privilege.',
    order: 6,
    keyConcepts: ['CIA impact framing', 'AuthN vs AuthZ', 'RBAC', 'Privilege escalation risk'],
    certAlignment: 'Google Cyber C1/C2 · Security+ SY0-701',
    guide: {
      estimatedTime: '2 hrs',
      whatToLearn: [
        'Classify real security incidents by which pillar of CIA (Confidentiality, Integrity, Availability) they hit first.',
        'Explain Authentication (who you are) vs. Authorization (what you can access) vs. Accounting (logs).',
        'Compare Role-Based Access Control (RBAC), MFA factors, and the Principle of Least Privilege.',
        'Practice saying how to balance security controls with letting employees do their jobs safely.',
      ],
      whereToLearn: [
        {
          title: 'Course 1 & 2: Security Principles & Risk',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Security+ SY0-701 General Security Concepts',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Pick 3 real breaches from the news and write one sentence each naming which CIA pillar was impacted and which IAM control could have reduced the blast radius.',
    },
  },
  {
    id: 'sec-crypto-hashing',
    tier: 1,
    category: 'Core Security',
    name: 'Encryption vs Hashing',
    description:
      'Reversible symmetric/asymmetric encryption compared to one-way SHA-256 hashing, salting, digital signatures, and IOC file hashes.',
    order: 7,
    keyConcepts: ['Symmetric vs asymmetric', 'SHA-256 integrity checks', 'Digital signatures', 'IOC hashing'],
    certAlignment: 'Google Cyber C5 · Security+ SY0-701',
    guide: {
      estimatedTime: '2 hrs',
      whatToLearn: [
        'Distinguish encoding (Base64), hashing (SHA-256), and encryption (AES/RSA) clearly.',
        'Explain why symmetric encryption is fast for bulk data while asymmetric keys solve safe key exchange.',
        'Describe how salting protects stored passwords and why SOC analysts check file hashes instead of executing samples.',
        'Explain how digital signatures prove both integrity and sender authenticity.',
      ],
      whereToLearn: [
        {
          title: 'Course 5: Assets, Threats & Vulnerabilities',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Security+ SY0-701 Cryptography Section',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
        {
          title: 'Cyber Security 101: Cryptography Basics',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/cybersecurity101',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Generate the SHA-256 hash of a text file (sha256sum or Get-FileHash), add one space to the file, and re-hash to watch the avalanche effect firsthand.',
    },
  },
  {
    id: 'tools-wireshark-nmap',
    tier: 1,
    category: 'Core Tooling',
    name: 'Wireshark & Nmap Fundamentals',
    description:
      'Reading basic display filters in Wireshark, following TCP streams, and recognizing Nmap SYN, connect, and service-version scans.',
    order: 8,
    keyConcepts: ['Wireshark display filters', 'Follow TCP stream', 'Nmap -sS / -sV', 'Port scan signatures'],
    certAlignment: 'Google Cyber C3/C6 · SOC Level 1',
    guide: {
      estimatedTime: '3–4 hrs',
      whatToLearn: [
        'Write core Wireshark display filters: ip.addr, tcp.port, dns, http.request, tcp.flags.syn == 1.',
        'Use Follow TCP/HTTP Stream and Statistics → Conversations to spot who talked to whom and how much moved.',
        'Understand common Nmap flags (-sS SYN scan, -sT TCP connect, -sV version detection, -p ports) and what each looks like defensively.',
        'Only scan systems you own or have explicit written authorization to test.',
      ],
      whereToLearn: [
        {
          title: 'Wireshark Official User Guide',
          provider: 'Wireshark',
          url: 'https://www.wireshark.org/docs/',
          cost: 'Free',
        },
        {
          title: 'Nmap Official Reference Guide',
          provider: 'Nmap Project',
          url: 'https://nmap.org/book/man.html',
          cost: 'Free',
        },
        {
          title: 'Cyber Security 101: Networking & Tooling',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/cybersecurity101',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Capture traffic against localhost (or open a sample PCAP), filter for tcp.flags.syn == 1 && tcp.flags.ack == 0, and identify unique destination ports.',
    },
  },

  // Tier 2 — Core SOC Skills
  {
    id: 'soc-siem-logs',
    tier: 2,
    category: 'SIEM & Detection',
    name: 'Alerts, Logs & SIEM Thinking',
    description:
      'Correlating timestamps across endpoints, DNS, and firewalls using Splunk SPL / Chronicle UDM-style thinking and separating true positives from noise.',
    order: 9,
    keyConcepts: ['True vs false positive', 'Log correlation', 'Splunk search basics', 'Triage escalation notes'],
    certAlignment: 'Google Cyber C6 · SOC Level 1',
    guide: {
      estimatedTime: '4–5 hrs',
      whatToLearn: [
        'Define true positive, false positive, true negative, and false negative with real SOC examples.',
        'Correlate a single event across multiple log sources using timestamp, IP address, hostname, and username.',
        'Learn basic Splunk SPL search structure (index, sourcetype, filters, stats count by, timechart).',
        'Write crisp 5-line escalation tickets: Who, What, When, Where, and Recommended Next Action.',
      ],
      whereToLearn: [
        {
          title: 'Official Splunk Search Tutorial',
          provider: 'Splunk Docs',
          url: 'https://docs.splunk.com/Documentation/Splunk/latest/SearchTutorial/WelcometotheSearchTutorial',
          cost: 'Free',
        },
        {
          title: 'Course 6: Sound the Alarm (Detection & Response)',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'SOC Level 1 Learning Path',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Practice triaging 2–3 beginner SOC alerts on LetsDefend or TryHackMe and write a short ticket summary classifying each alert as true or false positive.',
    },
  },
  {
    id: 'soc-phishing-social',
    tier: 2,
    category: 'Common Attacks',
    name: 'Phishing & Email Header Analysis',
    description:
      'Spotting spoofed sender domains, SPF/DKIM/DMARC failures, deceptive redirect URLs, and suspicious attachments.',
    order: 10,
    keyConcepts: ['SPF / DKIM / DMARC', 'Reply-To mismatch', 'Lookalike domains', 'Credential harvesting'],
    certAlignment: 'Google Cyber C6 · Security+ SY0-701',
    guide: {
      estimatedTime: '2–3 hrs',
      whatToLearn: [
        'Read email headers top-down (Received hops, Return-Path, Reply-To, Message-ID, Authentication-Results).',
        'Explain SPF (authorized sender IP), DKIM (cryptographic signature), and DMARC (policy on failure).',
        'Inspect suspicious URLs safely without clicking and spot typosquatting / lookalike domains.',
        'Know immediate response steps after a user clicks: reset credentials, revoke sessions, check mail rules, hunt other recipients.',
      ],
      whereToLearn: [
        {
          title: 'SOC Level 1: Phishing Analysis',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
        {
          title: 'Hands-on Phishing Alert Queue',
          provider: 'LetsDefend',
          url: 'https://letsdefend.io/',
          cost: 'Free / Paid',
        },
        {
          title: 'SPF, DKIM & DMARC Explained',
          provider: 'Cloudflare Learning Center',
          url: 'https://www.cloudflare.com/learning/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Open the full raw headers of one legitimate newsletter in your inbox and locate Received, SPF, DKIM, and DMARC pass results.',
    },
  },
  {
    id: 'soc-malware-ransomware',
    tier: 2,
    category: 'Common Attacks',
    name: 'Malware & Ransomware Triage',
    description:
      'Recognizing anomalous child processes, mass file modification, shadow-copy deletion, and lateral movement precursors.',
    order: 11,
    keyConcepts: ['Execution chains', 'C2 beaconing', 'Ransomware indicators', 'Containment first steps'],
    certAlignment: 'Google Cyber C6 · Security+ SY0-701',
    guide: {
      estimatedTime: '3–4 hrs',
      whatToLearn: [
        'Recognize suspicious parent-child processes (e.g., winword.exe spawning cmd.exe or powershell.exe).',
        'Differentiate virus, worm, trojan, spyware, ransomware, and living-off-the-land binaries (LOLBins).',
        'Identify high-urgency ransomware clues: vssadmin shadow-copy deletion, mass file renames, sudden SMB spikes.',
        'Prioritize host network isolation while preserving volatile evidence before reimaging.',
      ],
      whereToLearn: [
        {
          title: 'SOC Level 1: Endpoint & Malware Triage',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
        {
          title: 'Security+ SY0-701 Threats & Vulnerabilities',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
        {
          title: 'Hands-on Endpoint Investigations',
          provider: 'LetsDefend',
          url: 'https://letsdefend.io/',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Write a short 5-step containment checklist for an infected laptop alert — specifically listing what you isolate, what evidence you keep, and who you notify.',
    },
  },
  {
    id: 'soc-dos-ddos',
    tier: 2,
    category: 'Common Attacks',
    name: 'DoS & DDoS Indicators',
    description:
      'Distinguishing volumetric floods, SYN floods, and application-layer exhaustion from ordinary traffic spikes or outages.',
    order: 12,
    keyConcepts: ['SYN flood', 'Volumetric vs L7', 'Rate limiting', 'Baseline comparison'],
    certAlignment: 'Google Cyber C3/C6 · Security+ SY0-701',
    guide: {
      estimatedTime: '1.5–2 hrs',
      whatToLearn: [
        'Compare Volumetric (bandwidth), Protocol (SYN flood / amplification), and Layer 7 (HTTP GET flood) attacks.',
        'Compare abnormal traffic spikes against historical baselines to avoid confusing legit launches with attacks.',
        'Know core mitigations: rate limiting, SYN cookies, CDN/WAF scrubbing, and upstream ISP filtering.',
      ],
      whereToLearn: [
        {
          title: 'DDoS Attack Types & Mitigation',
          provider: 'Cloudflare Learning Center',
          url: 'https://www.cloudflare.com/learning/',
          cost: 'Free',
        },
        {
          title: 'Course 3 & 6: Network Attacks & Detection',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Compare a SYN flood packet pattern vs. an HTTP GET flood and write one SIEM alert condition for each.',
    },
  },
  {
    id: 'soc-web-sqli-xss',
    tier: 2,
    category: 'Common Attacks',
    name: 'Web Attacks: SQLi & XSS',
    description:
      'Reading encoded SQL injection payloads and script-injection attempts in web server access logs and WAF alerts.',
    order: 13,
    keyConcepts: ['Parameterized queries', 'Stored vs reflected XSS', 'URL encoding', 'WAF access logs'],
    certAlignment: 'Google Cyber C6 · Security+ SY0-701',
    guide: {
      estimatedTime: '2–3 hrs',
      whatToLearn: [
        'Spot SQLi indicators in URLs and POST logs (OR 1=1, UNION SELECT, SQL comments, URL-encoded %27).',
        'Distinguish Reflected, Stored, and DOM-based XSS and recognize <script> / event handler payloads.',
        'Check HTTP status codes and response byte sizes to judge whether an attempt likely failed or succeeded.',
        'Explain proper fixes: parameterized queries for SQLi and output encoding / CSP for XSS.',
      ],
      whereToLearn: [
        {
          title: 'SQL Injection & XSS Labs',
          provider: 'PortSwigger Web Security Academy',
          url: 'https://portswigger.net/web-security',
          cost: 'Free',
        },
        {
          title: 'Prevention Cheat Sheets',
          provider: 'OWASP Cheat Sheet Series',
          url: 'https://cheatsheetseries.owasp.org/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Decode a URL-encoded payload like %27%20OR%201%3D1-- in your head or terminal, and list which web server log fields confirm whether data was actually returned.',
    },
  },
  {
    id: 'fw-nist-ir',
    tier: 2,
    category: 'Frameworks',
    name: 'NIST Incident Response Lifecycle',
    description:
      'Walking calmly through Preparation, Detection & Analysis, Containment/Eradication/Recovery, and Post-Incident Lessons Learned.',
    order: 14,
    keyConcepts: ['Containment vs eradication', 'Evidence preservation', 'Escalation handoff', 'Post-mortem'],
    certAlignment: 'Google Cyber C6 · Security+ SY0-701',
    guide: {
      estimatedTime: '2 hrs',
      whatToLearn: [
        'List the 4 NIST SP 800-61 phases in order and describe what a Tier 1 SOC analyst does in each.',
        'Separate short-term containment (stop the bleeding) from eradication (remove root cause) and recovery (restore safely).',
        'Explain why Lessons Learned / post-incident review improves detection rules and playbooks.',
      ],
      whereToLearn: [
        {
          title: 'NIST SP 800-61 Computer Security Incident Handling Guide',
          provider: 'NIST CSRC',
          url: 'https://csrc.nist.gov/publications/detail/sp/800-61/rev-2/final',
          cost: 'Free',
        },
        {
          title: 'Course 6: Incident Response Playbooks',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Take a fictional compromised email account scenario and map exactly 2 actions under each of the 4 NIST IR phases.',
    },
  },
  {
    id: 'fw-mitre-attack',
    tier: 2,
    category: 'Frameworks',
    name: 'MITRE ATT&CK Basics',
    description:
      'Mapping suspicious behaviors to tactics and techniques (Initial Access, Execution, Persistence, Lateral Movement, Exfiltration).',
    order: 15,
    keyConcepts: ['Tactics vs techniques', 'TTPs vs atomic IOCs', 'Detection gap mapping', 'Kill chain context'],
    certAlignment: 'Google Cyber C6 · SOC Level 1',
    guide: {
      estimatedTime: '2 hrs',
      whatToLearn: [
        'Distinguish Tactics (the attacker’s goal, e.g., Persistence) from Techniques (how they achieve it, e.g., Scheduled Task).',
        'Explain why detecting behaviors (TTPs) lasts longer than blocking single IP addresses or file hashes (IOCs).',
        'Look up a technique ID (e.g., T1566 Phishing or T1059 Command & Scripting) and read its Data Sources & Mitigations.',
      ],
      whereToLearn: [
        {
          title: 'MITRE ATT&CK Enterprise Matrix',
          provider: 'MITRE',
          url: 'https://attack.mitre.org/',
          cost: 'Free',
        },
        {
          title: 'SOC Level 1: Cyber Threat Intelligence & Frameworks',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
      ],
      handsOnPractice:
        'Open attack.mitre.org, look up T1566 (Phishing) and T1059.001 (PowerShell), and note one log source used to detect each.',
    },
  },
  {
    id: 'soc-packet-mindset',
    tier: 2,
    category: 'SIEM & Detection',
    name: 'Packet Analysis Mindset',
    description:
      'Reconstructing timelines from PCAP captures: verifying payload sizes, unexpected protocols on standard ports, and data exfiltration bursts.',
    order: 16,
    keyConcepts: ['Protocol anomalies', 'Large outbound transfers', 'DNS tunneling clues', 'TCP retransmissions'],
    certAlignment: 'Google Cyber C3/C6 · SOC Level 1',
    guide: {
      estimatedTime: '3 hrs',
      whatToLearn: [
        'Start wide before zooming in: inspect Protocol Hierarchy and Conversations before reading individual packets.',
        'Spot anomalies like SSH running on port 443, unusual user-agents, or large outbound byte ratios.',
        'Build a clear timeline of attacker actions (initial request → callback → download → exfil) from a PCAP.',
      ],
      whereToLearn: [
        {
          title: 'SOC Level 1: Network Traffic Analysis',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/soclevel1',
          cost: 'Free / Paid',
        },
        {
          title: 'Wireshark Display Filters & Statistics Docs',
          provider: 'Wireshark',
          url: 'https://www.wireshark.org/docs/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Open a PCAP capture and answer 4 questions before scrolling packets: top talker IP, busiest port, largest transfer, and any non-standard protocols.',
    },
  },

  // Tier 3 — Park for Later
  {
    id: 'later-python-automation',
    tier: 3,
    category: 'Automation',
    name: 'Python Security Automation',
    description:
      'Writing scripts to parse logs, enrich IOCs against APIs, and automate repetitive alert triage after core SOC judgment is solid.',
    order: 17,
    keyConcepts: ['Regex log parsing', 'CSV/JSON handling', 'REST API calls', 'Script hygiene'],
    certAlignment: 'Google Cyber C7 (Later pass)',
    guide: {
      estimatedTime: 'Park for later',
      whatToLearn: [
        'Read and write text/CSV/JSON files cleanly and handle exceptions safely.',
        'Extract IP addresses, timestamps, and hashes from raw logs using Python regex (re module).',
        'Make safe read-only REST API calls (requests) without ever hardcoding API keys in source code.',
      ],
      whereToLearn: [
        {
          title: 'Course 7: Automate Cybersecurity Tasks with Python',
          provider: 'Google Cybersecurity Certificate',
          url: 'https://www.coursera.org/professional-certificates/google-cybersecurity',
          cost: 'Free / Paid',
        },
        {
          title: 'Automate the Boring Stuff with Python',
          provider: 'Al Sweigart',
          url: 'https://automatetheboringstuff.com/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'After Tier 1 & 2 feel solid, write a 25-line Python script that counts unique failed-login IP addresses in a sample log file.',
    },
  },
  {
    id: 'later-cloud-security',
    tier: 3,
    category: 'Cloud',
    name: 'Cloud Security Deep Dives',
    description:
      'IAM policies, VPC flow logs, object storage exposure, and container runtime monitoring across major cloud providers.',
    order: 18,
    keyConcepts: ['Cloud IAM policies', 'Audit logs', 'Storage misconfigs', 'Shared responsibility'],
    certAlignment: 'Beyond entry-level L1 core',
    guide: {
      estimatedTime: 'Park for later',
      whatToLearn: [
        'Understand the Shared Responsibility Model across IaaS, PaaS, and SaaS.',
        'Recognize common cloud alerts: public storage buckets, overly permissive IAM roles, and unexpected API calls in CloudTrail.',
        'Read basic VPC flow logs to trace allowed vs. rejected traffic.',
      ],
      whereToLearn: [
        {
          title: 'AWS Security Documentation & Guides',
          provider: 'AWS Docs',
          url: 'https://docs.aws.amazon.com/security/',
          cost: 'Free',
        },
        {
          title: 'Security+ SY0-701 Cloud Concepts',
          provider: 'Professor Messer',
          url: 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'Save for after core SOC L1 fundamentals: read one sample CloudTrail JSON event and identify who called the API, from what IP, and whether it succeeded.',
    },
  },
  {
    id: 'later-offensive-tooling',
    tier: 3,
    category: 'Offensive',
    name: 'Offensive / Red Team Tooling',
    description:
      'Exploitation frameworks, privilege-escalation labs, and adversary emulation tools parked until defensive triage instincts are sharp.',
    order: 19,
    keyConcepts: ['Attack path context', 'Purple team awareness', 'Safe authorized labs only'],
    certAlignment: 'Park until Tier 1 & 2 locked in',
    guide: {
      estimatedTime: 'Park for later',
      whatToLearn: [
        'Understand attacker phases conceptually so you can spot their footprints in defensive logs.',
        'Keep offensive experimentation strictly inside authorized, isolated lab environments.',
      ],
      whereToLearn: [
        {
          title: 'Cyber Security 101 Overview',
          provider: 'TryHackMe',
          url: 'https://tryhackme.com/path/outline/cybersecurity101',
          cost: 'Free / Paid',
        },
        {
          title: 'Web Security Academy (Defensive Understanding)',
          provider: 'PortSwigger',
          url: 'https://portswigger.net/web-security',
          cost: 'Free',
        },
      ],
      handsOnPractice:
        'When revisiting later, run one guided beginner lab strictly inside TryHackMe and note what logs a defender would see during each step.',
    },
  },
];

export const TOPIC_BY_ID: Record<string, SyllabusTopic> = Object.fromEntries(
  SYLLABUS_TOPICS.map((topic) => [topic.id, topic]),
);

export function getTopicById(id: string): SyllabusTopic | undefined {
  if (typeof id !== 'string') return undefined;
  return Object.prototype.hasOwnProperty.call(TOPIC_BY_ID, id) ? TOPIC_BY_ID[id] : undefined;
}

/**
 * Optional, explicitly user-triggered starter deck of 6 real Tier 1 SOC Scenario Cards.
 * Never auto-inserted on load; all start with confidence 0 and reviewCount 0.
 */
export const STARTER_SCENARIO_CARDS: ScenarioCardDraft[] = [
  {
    topicId: 'net-tcp-udp-ip',
    tier: 1,
    scenarioFront:
      'A firewall alert flags an internal laptop sending 1,400 TCP SYN packets in 20 seconds to 1,400 different ports on the same file server, with almost no completed handshakes. What might be happening, and what do you check first?',
    conceptName: 'TCP Three-Way Handshake & SYN Port Scan',
    plainExplanation:
      'A normal TCP connection completes SYN → SYN-ACK → ACK. Sending thousands of SYNs without finishing the handshake is like knocking on every apartment door in a building just to see which doors unlock — classic stealth reconnaissance.',
    interviewAngle:
      'Interviewers ask you to distinguish normal high-volume traffic from scanning. Mention checking whether the source is an authorized vulnerability scanner before escalating.',
    toolOrCommand: 'Wireshark: tcp.flags.syn == 1 && tcp.flags.ack == 0  |  Verify scanner inventory & asset owner',
  },
  {
    topicId: 'net-dns-http',
    tier: 1,
    scenarioFront:
      'An accounting workstation queries random-looking subdomains like x8f2k9q1.example-updates.net every 60 seconds with unusually long TXT responses. The user has no developer tools open. What is your first suspicion and check?',
    conceptName: 'DNS Beaconing & Potential DNS Tunneling',
    plainExplanation:
      'DNS works like a phonebook — people look up readable names occasionally. Repetitive, rhythmic lookups to scrambled subdomains or bloated TXT records can mean malware is smuggling commands or data inside DNS queries because port 53 is rarely blocked.',
    interviewAngle:
      'Strong L1 candidates know attackers hide inside allowed protocols like DNS and HTTPS. Explain checking query frequency, subdomain entropy, and the exact local process generating port 53 traffic.',
    toolOrCommand: 'SIEM DNS logs (query_type=TXT, high entropy)  |  Linux: ss -tulnp  |  Windows: Get-Process',
  },
  {
    topicId: 'os-linux-cli',
    tier: 1,
    scenarioFront:
      'You are reviewing a public-facing Linux jump box after an alert about high authentication noise. You see 800 failed SSH attempts in 10 minutes from one external IP, followed by a single Accepted password event. What should you inspect immediately?',
    conceptName: 'SSH Brute-Force Success & auth.log Triage',
    plainExplanation:
      'Failed attempts alone are background internet noise; failed attempts followed by a successful login mean someone may have guessed the key to the front door. Immediately confirm which account signed in and what ran right after.',
    interviewAngle:
      'Employers look for candidates who prioritize confirmed access over raw alert volume and check both the targeted account and post-login commands.',
    toolOrCommand: 'grep "Accepted\\|Failed" /var/log/auth.log | tail -n 50  |  last -n 20  |  Check ~/.bash_history',
  },
  {
    topicId: 'os-windows-basics',
    tier: 1,
    scenarioFront:
      'A Windows endpoint triggers an alert showing 45 Event ID 4625 failures for a finance service account within two minutes, followed by one Event ID 4624 logon type 3 from an unusual workstation. How do you frame this triage?',
    conceptName: 'Windows Logon Event IDs (4625, 4624, Logon Type 3)',
    plainExplanation:
      'Event ID 4625 is a failed doorbell ring, 4624 is the door opening, and Logon Type 3 specifically means a network logon (like SMB or remote shares) rather than someone typing at the physical keyboard.',
    interviewAngle:
      'Knowing 4624/4625/4688 and Logon Types instantly signals real Windows SOC readiness instead of textbook memorization.',
    toolOrCommand: 'Event Viewer → Windows Logs → Security (Filter: 4625, 4624, 4688)  |  Inspect LogonType & WorkstationName',
  },
  {
    topicId: 'sec-cia-iam',
    tier: 1,
    scenarioFront:
      'A marketing intern submits a ticket asking for permanent Domain Admin rights so they can install a browser extension on their laptop once. Why is this a security failure, and what is the right alternative?',
    conceptName: 'Principle of Least Privilege & Just-in-Time Access',
    plainExplanation:
      'Least privilege means giving someone only the keys they need for their actual job — never the master key to the whole building. Permanent admin rights turn one phishing click into a company-wide compromise.',
    interviewAngle:
      'This tests practical security judgment: say no to permanent admin rights without blocking the employee — approve a vetted install or use temporary elevated approval.',
    toolOrCommand: 'IAM / AD group audit  |  Check role membership & MFA enforcement  |  Log exception ticket',
  },
  {
    topicId: 'sec-crypto-hashing',
    tier: 1,
    scenarioFront:
      'A colleague sends an urgent email attachment claiming to be a patched PDF viewer. Before opening it or sending it to another team, how do you verify whether it matches a known-good vendor build or a known malicious file?',
    conceptName: 'Cryptographic Hashing (SHA-256) for File Integrity & IOC Checks',
    plainExplanation:
      'A SHA-256 hash is like a tamper-evident digital fingerprint. Changing even a single hidden byte inside a file completely changes its fingerprint, and you cannot reverse a hash back into the original file.',
    interviewAngle:
      'SOC analysts routinely compare hashes safely without executing unknown files — and interviewers check that you know hashing is for integrity, not confidentiality.',
    toolOrCommand: 'Linux: sha256sum file.exe  |  PowerShell: Get-FileHash file.exe -Algorithm SHA256  |  Search threat intel',
  },
];
