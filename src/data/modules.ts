export type ModuleInfo = {
  id: number;
  title: string;
  shortTitle: string;
  description: string;
  hours: number;
  questionCount: number;
  topics: string[];
};

export const MODULES: ModuleInfo[] = [
  {
    id: 1,
    title: "Cybersecurity Governance, Officer & Practitioner Roles, and Frameworks",
    shortTitle: "Governance & Frameworks",
    description: "Connect governance accountability with hands-on security execution across recognized frameworks.",
    hours: 2,
    questionCount: 15,
    topics: ["Roles and accountability", "NIST CSF 2.0", "ISO/IEC 27001:2022", "RACI and reporting lines"],
  },
  {
    id: 2,
    title: "Information Security Policies, Standards, Procedures & Secure-by-Design",
    shortTitle: "Policies & Secure Design",
    description: "Build a practical security document hierarchy and embed security early in every service.",
    hours: 3,
    questionCount: 20,
    topics: ["Policy lifecycle", "ISMS documentation", "Statement of Applicability", "Secure-by-design"],
  },
  {
    id: 3,
    title: "Organizational Cybersecurity Risk Management & Threat Modeling",
    shortTitle: "Risk & Threat Modeling",
    description: "Assess assets, threats and business impact, then prioritize treatment with clear ownership.",
    hours: 3,
    questionCount: 20,
    topics: ["Asset criticality", "Risk matrices", "Threat modeling", "Risk treatment plans"],
  },
  {
    id: 4,
    title: "Security Controls, IAM, and Hardening (OS, Network, Cloud & Apps)",
    shortTitle: "Controls, IAM & Hardening",
    description: "Apply layered controls, robust identity practices and secure configuration across environments.",
    hours: 4,
    questionCount: 25,
    topics: ["RBAC and PAM", "MFA and least privilege", "Network segmentation", "OS, cloud and app hardening"],
  },
  {
    id: 5,
    title: "Vulnerability Identification, Analysis & Penetration Testing Foundations",
    shortTitle: "Vulnerability & Pentesting",
    description: "Validate weaknesses, prioritize remediation and understand authorized penetration testing.",
    hours: 3,
    questionCount: 20,
    topics: ["Vulnerability lifecycle", "Scan validation", "Risk-based prioritization", "Rules of engagement"],
  },
  {
    id: 6,
    title: "Security Monitoring, Log Analysis, SIEM & Threat Hunting",
    shortTitle: "SIEM & Threat Hunting",
    description: "Correlate security telemetry, triage alerts and investigate hypothesis-led threat hunts.",
    hours: 4,
    questionCount: 25,
    topics: ["Windows and Linux logs", "SIEM correlation", "Alert triage", "Threat hunting"],
  },
  {
    id: 7,
    title: "Incident Response, Evidence Preservation & Digital Forensics Basics",
    shortTitle: "Incident Response & Forensics",
    description: "Contain incidents, coordinate escalation and preserve evidence with sound forensic practice.",
    hours: 4,
    questionCount: 25,
    topics: ["Incident lifecycle", "Severity and escalation", "Containment", "Chain of custody"],
  },
  {
    id: 8,
    title: "Business Continuity, Disaster Recovery & Backup Resilience",
    shortTitle: "Continuity & Recovery",
    description: "Align recovery objectives, resilient backups and restoration testing with business needs.",
    hours: 2,
    questionCount: 15,
    topics: ["Business impact analysis", "RTO and RPO", "Immutable backups", "Restoration testing"],
  },
  {
    id: 9,
    title: "Security Awareness, Culture & Practitioner Skill Sustainment",
    shortTitle: "Awareness & Culture",
    description: "Measure secure behavior, deliver role-based awareness and sustain practitioner skills.",
    hours: 2,
    questionCount: 15,
    topics: ["Phishing simulations", "Behavioral metrics", "Security culture", "Continuous learning"],
  },
  {
    id: 10,
    title: "Compliance Monitoring, Auditing & Cybersecurity Reporting",
    shortTitle: "Compliance & Reporting",
    description: "Collect audit evidence, manage corrective actions and communicate security performance.",
    hours: 3,
    questionCount: 20,
    topics: ["Evidence review", "CAPA", "Audit findings", "KPIs and KRIs"],
  },
  {
    id: 11,
    title: "Integrated Capstone Lab & Final Assessment",
    shortTitle: "Integrated Capstone",
    description: "Synthesize governance, technical operations, response and reporting in realistic cases.",
    hours: 2,
    questionCount: 20,
    topics: ["Integrated risk review", "Operational action plan", "Incident coordination", "Executive reporting"],
  },
];

export const TOTAL_QUESTIONS = MODULES.reduce((total, module) => total + module.questionCount, 0);

export function getModule(moduleId: number): ModuleInfo | undefined {
  return MODULES.find((module) => module.id === moduleId);
}
