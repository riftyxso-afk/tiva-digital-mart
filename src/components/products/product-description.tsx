"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Package,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

type SectionTone = "default" | "features" | "warranty" | "warning" | "delivery";

type ParsedItem = {
  kind: "check" | "bullet" | "kv" | "text" | "link";
  title?: string;
  body: string;
  href?: string;
};

type ParsedSection = {
  title: string | null;
  tone: SectionTone;
  items: ParsedItem[];
};

const SECTION_EMOJI_RE =
  /(💎|✨|📦|🛡️|🛡|⚠️|⚠|🏷️|🏷|🌐|⏳|📌|📋|💡|🎯|🎁|🚀|🔒)/g;
const BULLET_EMOJI_RE = /(✅|✔️|✔|☑️|🔻|🔸|🔹|⚡️|⚡|•|▪|➤)/g;

const LEADING_EMOJI_STRIP =
  /^[\s\u200B]*(?:💎|✨|📦|🛡️|🛡|⚠️|⚠|🏷️|🏷|🌐|🔥|⏳|📌|📋|💡|🎯|🎁|🚀|🔒|✅|✔️|✔|☑️|🔻|🔸|🔹|⚡️|⚡|•|▪|➤|[-*])+\s*/u;

function normalizeHeadingCase(raw: string) {
  const cleaned = raw.replace(/:+\s*$/, "").trim();
  // Convert shouting ALL CAPS headings (> 6 chars) into clean Title Case while keeping acronyms like AI/UPI/VIBI
  if (cleaned.length > 5 && cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned)) {
    return cleaned
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase())
      .replace(/\b(Ai|Upi|Vibi|2fa|Pdf|Pro|Plus|Id)\b/gi, (m) => m.toUpperCase());
  }
  return cleaned;
}

function detectTone(rawLine: string): SectionTone {
  const lower = rawLine.toLowerCase();
  if (
    rawLine.includes("⚠") ||
    /\b(important\s*notes?|rules?|ketentuan\s*penting|perhatian|peringatan|catatan\s*penting|wajib\s*dibaca)\b/i.test(
      lower,
    )
  ) {
    return "warning";
  }
  if (rawLine.includes("🛡") || /\b(warranty|garansi|policy)\b/i.test(lower)) {
    return "warranty";
  }
  if (
    rawLine.includes("📦") ||
    /\b(delivery|pengiriman|format\s*(pengiriman|akun)?|account\s*delivery|instructions?|tutorial)\b/i.test(
      lower,
    )
  ) {
    return "delivery";
  }
  if (
    rawLine.includes("💎") ||
    rawLine.includes("✨") ||
    /\b(commitment|included|fitur|keunggulan|details|spesifikasi|benefit|grosir|reseller)\b/i.test(lower)
  ) {
    return "features";
  }
  return "default";
}

function extractUrl(text: string): { label: string; href: string } | null {
  const fullUrl = text.match(/https?:\/\/[^\s)]+/i);
  if (fullUrl) {
    const href = fullUrl[0].replace(/[.,;]+$/, "");
    const before = text.replace(fullUrl[0], "").replace(LEADING_EMOJI_STRIP, "").replace(/[:=\->\s]+$/, "").trim();
    return { label: before || href.replace(/^https?:\/\//, ""), href };
  }
  const useAt = text.match(/(?:use\s*at|akses\s*di|website|login\s*di)\s*[:\-]?\s*([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i);
  if (useAt) {
    const host = useAt[1].replace(/[.,;]+$/, "");
    return { label: host, href: `https://${host}` };
  }
  return null;
}

function splitTitleAndBody(text: string): { title?: string; body: string } {
  const cleaned = text.trim();
  // Match "Title – description", "Title — description", or "Title - description" (with spaces around dash)
  const dashMatch = cleaned.match(/^([^–—:\n]{2,56}?)\s+[–—-]\s+(.+)$/);
  if (dashMatch) {
    return { title: dashMatch[1].trim(), body: dashMatch[2].trim() };
  }
  // Match "Label: value" when label is short and not a URL scheme
  const colonMatch = cleaned.match(/^([A-Za-z0-9 &/()+]{2,36})\s*[:;]\s+(.+)$/);
  if (colonMatch && !/^https?$/i.test(colonMatch[1].trim())) {
    return { title: colonMatch[1].trim(), body: colonMatch[2].trim() };
  }
  return { body: cleaned };
}

function preNormalizeDescription(raw: string): string[] {
  let text = raw.replace(/\r\n/g, "\n").replace(/\u00A0/g, " ").trim();

  // Break before inline section emojis & bullet emojis so single-line supplier dumps become clean lines
  text = text.replace(new RegExp(`([^\\n])\\s*${SECTION_EMOJI_RE.source}`, "g"), "$1\n$2");
  text = text.replace(new RegExp(`([^\\n])\\s*${BULLET_EMOJI_RE.source}`, "g"), "$1\n$2");

  // Also break before inline ALL-CAPS headings fused mid-line, e.g. "VIBI. WARRANTY POLICY"
  text = text.replace(
    /([.!?])\s+((?:WARRANTY POLICY|IMPORTANT NOTES?|PRODUCT DETAILS?|WHAT'S INCLUDED|ACCOUNT DELIVERY|DELIVERY INSTRUCTIONS?)\b)/g,
    "$1\n$2",
  );

  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function parseDescription(raw: string): { sections: ParsedSection[]; links: { label: string; href: string }[] } {
  const rawLines = preNormalizeDescription(raw);
  const sections: ParsedSection[] = [];
  const links: { label: string; href: string }[] = [];

  let current: ParsedSection = { title: null, tone: "default", items: [] };

  const pushCurrent = () => {
    if (current.title || current.items.length > 0) {
      sections.push(current);
    }
  };

  for (const originalLine of rawLines) {
    let line = originalLine;

    // 1. Strip redundant "💎 Description:" / "Description:" prefix on intro line
    if (/^(?:💎\s*)?description\s*:\s*/i.test(line)) {
      line = line.replace(/^(?:💎\s*)?description\s*:\s*/i, "").replace(/^🔥\s*/, "").trim();
      if (!line) continue;
      current.items.push({ kind: "text", body: line });
      continue;
    }

    // 2. Standalone platform/use-at link line (e.g. "🌐 Use at: Vibi.pro")
    if (
      line.startsWith("🌐") ||
      /^(?:use\s*at|akses\s*di|website)\s*:/i.test(line.replace(LEADING_EMOJI_STRIP, ""))
    ) {
      const link = extractUrl(line);
      if (link) {
        links.push(link);
        continue;
      }
    }

    // 3. Check if line is a bullet or checklist item
    const isCheck = /^(?:✅|✔️|✔|☑️|🔻|⚡️|⚡)/u.test(line);
    const isBullet = /^(?:•|▪|➤|🔸|🔹|[-*]\s)/u.test(line);
    if (isCheck || isBullet) {
      const cleaned = line.replace(LEADING_EMOJI_STRIP, "").trim();
      if (!cleaned) continue;
      const { title, body } = splitTitleAndBody(cleaned);
      current.items.push({
        kind: isCheck ? "check" : "bullet",
        title,
        body,
      });
      continue;
    }

    // 4. Detect section heading (either emoji-prefixed heading, trailing colon heading, or ALL-CAPS heading fused with body)
    const startsWithSectionEmoji = /^(?:💎|✨|📦|🛡️|🛡|⚠️|⚠|🏷️|🏷|📌|📋|💡|🎯|🎁|🚀|🔒)/u.test(line);
    const stripped = line.replace(LEADING_EMOJI_STRIP, "").trim();

    // Case A: ALL-CAPS heading fused with sentence body, e.g.
    // "WARRANTY POLICY VIBI provides..." or "IMPORTANT NOTES Please check..."
    const fusedWithCapsSubject = stripped.match(
      /^([A-Z0-9][A-Z0-9'&/\- ]{3,36}?)\s+([A-Z][A-Z0-9.']{1,16}\s+[a-z]{2,}.{8,})$/,
    );
    const fusedWithTitleCase = stripped.match(
      /^([A-Z0-9][A-Z0-9'&/\- ]{3,40}?)\s+([A-Z][a-z].{12,})$/,
    );
    const fusedHeading = fusedWithCapsSubject || fusedWithTitleCase;
    if (fusedHeading && (startsWithSectionEmoji || fusedHeading[1].trim().split(/\s+/).length >= 2)) {
      const headingText = normalizeHeadingCase(fusedHeading[1]);
      const restBody = fusedHeading[2].trim();
      pushCurrent();
      current = {
        title: headingText,
        tone: detectTone(`${line} ${headingText}`),
        items: [{ kind: "text", body: restBody }],
      };
      continue;
    }

    // Case B: Pure heading line (ends with ":" and <= 64 chars, OR emoji-prefixed short title <= 60 chars without sentence period, OR short ALL-CAPS title)
    const isColonHeading =
      stripped.endsWith(":") && stripped.length <= 64 && !stripped.includes("http") && !/\d{2,}/.test(stripped);
    const isEmojiHeading =
      startsWithSectionEmoji &&
      stripped.length > 0 &&
      stripped.length <= 60 &&
      !/[.!?]$/.test(stripped) &&
      !stripped.includes(":");
    const isAllCapsHeading =
      stripped.length >= 4 &&
      stripped.length <= 44 &&
      stripped === stripped.toUpperCase() &&
      /[A-Z]/.test(stripped) &&
      !stripped.includes("|");

    if (isColonHeading || isEmojiHeading || isAllCapsHeading) {
      const headingText = normalizeHeadingCase(stripped);
      pushCurrent();
      current = {
        title: headingText,
        tone: detectTone(`${line} ${headingText}`),
        items: [],
      };
      continue;
    }

    // 5. Key-value quick fact (e.g. "⏳ Duration: 180 days", "Format: email | password | 2fa", "warranty : 1 Month")
    const kvClean = stripped.replace(/^🔥\s*/, "");
    const kvMatch = kvClean.match(
      /^(format|duration|durasi|warranty|garansi|supported devices|delivery|subscription duration|email|status|tipe|region)\s*[:;]\s*(.+)$/i,
    );
    if (kvMatch) {
      current.items.push({
        kind: "kv",
        title: normalizeHeadingCase(kvMatch[1]),
        body: kvMatch[2].trim(),
      });
      continue;
    }

    // 6. Line containing an embedded tutorial/external URL
    const embeddedUrl = extractUrl(kvClean);
    if (embeddedUrl && kvClean.includes("http")) {
      const textWithoutUrl = kvClean.replace(/https?:\/\/[^\s)]+/gi, "").replace(/[=->\s]+$/, "").trim();
      if (textWithoutUrl) {
        current.items.push({ kind: "text", body: textWithoutUrl });
      }
      links.push(embeddedUrl);
      continue;
    }

    // 7. Standard paragraph line
    current.items.push({ kind: "text", body: kvClean });
  }

  pushCurrent();

  // Filter empty orphan sections
  return {
    sections: sections.filter((s) => s.title || s.items.length > 0),
    links,
  };
}

function SectionIcon({ tone }: { tone: SectionTone }) {
  switch (tone) {
    case "warning":
      return <AlertTriangle size={15} className="shrink-0 text-[#D97706]" />;
    case "warranty":
      return <ShieldCheck size={15} className="shrink-0 text-[#1B2CC1]" />;
    case "delivery":
      return <Package size={15} className="shrink-0 text-[#1B2CC1]" />;
    case "features":
      return <Sparkles size={15} className="shrink-0 text-[#1B2CC1]" />;
    default:
      return <Zap size={15} className="shrink-0 text-[#1B2CC1]" />;
  }
}

function sectionWrapperClass(tone: SectionTone) {
  switch (tone) {
    case "warning":
      return "border-[#FDE68A] bg-[#FFFBEB]/85";
    case "warranty":
      return "border-[#D2DBFA] bg-[#F5F8FF]/85";
    case "delivery":
      return "border-[#E2E8F0] bg-[#F8FAFC]";
    default:
      return "border-[#EAECEF] bg-white";
  }
}

function sectionTitleClass(tone: SectionTone) {
  switch (tone) {
    case "warning":
      return "text-[#92400E]";
    case "warranty":
      return "text-[#1B2CC1]";
    default:
      return "text-[#18181B]";
  }
}

export function ProductDescription({ description }: { description: string | null }) {
  const raw = description?.trim() || "Produk pilihan berkualitas tinggi dari Crestt Digital.";
  const { sections, links } = parseDescription(raw);

  return (
    <div className="max-w-3xl space-y-4">
      {sections.map((section, sectionIndex) => {
        const isLeadIntro = sectionIndex === 0 && !section.title;
        const kvItems = section.items.filter((i) => i.kind === "kv");
        const nonKvItems = section.items.filter((i) => i.kind !== "kv");

        if (isLeadIntro) {
          return (
            <div key={`intro-${sectionIndex}`} className="space-y-3">
              {nonKvItems.map((item, idx) => {
                if (item.kind === "check" || item.kind === "bullet") {
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-[#EEF0F4] bg-[#FAFBFD] px-3.5 py-2.5 text-sm leading-6 text-[#334155]"
                    >
                      {item.kind === "check" ? (
                        <CheckCircle2 size={16} className="mt-1 shrink-0 text-[#16A34A]" />
                      ) : (
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B2CC1]" />
                      )}
                      <div className="min-w-0 break-words">
                        {item.title && <span className="font-bold text-[#18181B]">{item.title} — </span>}
                        <span>{item.body}</span>
                      </div>
                    </div>
                  );
                }
                return (
                  <p key={idx} className="break-words text-sm leading-7 text-[#334155]">
                    {item.body}
                  </p>
                );
              })}

              {kvItems.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {kvItems.map((kv, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EAECEF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#64748B]">{kv.title}</span>
                      <span className="truncate font-mono font-bold text-[#18181B]">{kv.body}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        return (
          <div
            key={`sec-${sectionIndex}`}
            className={`rounded-2xl border p-4 sm:p-5 ${sectionWrapperClass(section.tone)}`}
          >
            {section.title && (
              <div className="mb-3 flex items-center gap-2">
                <SectionIcon tone={section.tone} />
                <h3 className={`text-sm font-extrabold tracking-tight ${sectionTitleClass(section.tone)}`}>
                  {section.title}
                </h3>
              </div>
            )}

            <div className="space-y-2.5">
              {nonKvItems.map((item, idx) => {
                if (item.kind === "check") {
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-[#F1F5F9] bg-[#FAFBFD] px-3.5 py-2.5 text-sm leading-6 text-[#334155]"
                    >
                      <CheckCircle2 size={16} className="mt-1 shrink-0 text-[#16A34A]" />
                      <div className="min-w-0 break-words">
                        {item.title ? (
                          <>
                            <p className="font-bold text-[#18181B]">{item.title}</p>
                            <p className="mt-0.5 text-[13px] leading-6 text-[#475569]">{item.body}</p>
                          </>
                        ) : (
                          <span>{item.body}</span>
                        )}
                      </div>
                    </div>
                  );
                }

                if (item.kind === "bullet") {
                  return (
                    <div key={idx} className="flex items-start gap-2.5 text-sm leading-6 text-[#334155]">
                      <span
                        className={`mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                          section.tone === "warning" ? "bg-[#D97706]" : "bg-[#1B2CC1]"
                        }`}
                      />
                      <div className="min-w-0 break-words">
                        {item.title && <span className="font-bold text-[#18181B]">{item.title}: </span>}
                        <span>{item.body}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <p key={idx} className="break-words text-sm leading-6 text-[#334155]">
                    {item.body}
                  </p>
                );
              })}

              {kvItems.length > 0 && (
                <div className="grid gap-2 pt-1 sm:grid-cols-2">
                  {kvItems.map((kv, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#64748B]">{kv.title}</span>
                      <span className="truncate font-mono font-bold text-[#18181B]">{kv.body}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {links.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {links.map((link, idx) => (
            <a
              key={idx}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex items-center gap-1.5 rounded-full border border-[#D2DBFA] bg-[#EEF1FD] px-3.5 py-1.5 text-xs font-bold text-[#1B2CC1] hover:bg-[#1B2CC1] hover:text-white"
            >
              <Globe size={13} />
              <span className="max-w-[240px] truncate">{link.label}</span>
              <ExternalLink size={11} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
