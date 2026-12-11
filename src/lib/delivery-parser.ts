import type { OrderDelivery } from "@/types/store";

export type ParsedAccountLine = {
  account_email: string;
  account_password: string;
  two_factor_secret: string | null;
  extra_note: string | null;
  raw_line: string;
};

/**
 * Parses digital account credentials from .txt content or pasted lines.
 * Supports:
 * - email|password|2fa|note
 * - email:password:2fa:note
 * - email;password;2fa;note
 * - Key-value blocks (Email: ... / Password: ... / 2FA: ...)
 */
export function parseAccountLines(rawText: string): ParsedAccountLine[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  // Check if content uses labelled key-value style (Email: ... / Password: ...)
  if (/^\s*(email|user|username|akun)\s*[:=]/im.test(normalized)) {
    const blocks = normalized.split(/\n\s*\n+/);
    const parsed: ParsedAccountLine[] = [];
    for (const block of blocks) {
      const emailMatch = block.match(/(?:email|user|username|akun)\s*[:=]\s*(.+)/i);
      const passMatch = block.match(/(?:password|pass|pw|sandi)\s*[:=]\s*(.+)/i);
      const tfaMatch = block.match(/(?:2fa|totp|otp|secret|authenticator|auth)\s*[:=]\s*(.+)/i);
      const noteMatch = block.match(/(?:note|catatan|info|pin|expired)\s*[:=]\s*(.+)/i);
      if (emailMatch && passMatch) {
        parsed.push({
          account_email: emailMatch[1].trim(),
          account_password: passMatch[1].trim(),
          two_factor_secret: tfaMatch?.[1]?.trim() || null,
          extra_note: noteMatch?.[1]?.trim() || null,
          raw_line: block.trim(),
        });
      }
    }
    if (parsed.length > 0) return parsed;
  }

  const lines = normalized
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));

  const results: ParsedAccountLine[] = [];

  for (const line of lines) {
    let parts: string[] = [];
    if (line.includes("|")) {
      parts = line.split("|").map((p) => p.trim());
    } else if (line.includes(";")) {
      parts = line.split(";").map((p) => p.trim());
    } else if (line.includes("\t")) {
      parts = line.split("\t").map((p) => p.trim());
    } else if (line.includes(":")) {
      parts = line.split(":").map((p) => p.trim());
    }

    if (parts.length >= 2 && parts[0] && parts[1]) {
      results.push({
        account_email: parts[0],
        account_password: parts[1],
        two_factor_secret: parts[2] || null,
        extra_note: parts.slice(3).join(" | ").trim() || null,
        raw_line: line,
      });
    }
  }

  return results;
}

export function formatDeliveriesAsTxt(orderNumber: string, deliveries: OrderDelivery[]): string {
  const lines: string[] = [
    `========================================`,
    `CRESTT DIGITAL - PENGIRIMAN PRODUK`,
    `Order: ${orderNumber}`,
    `========================================`,
    "",
  ];

  deliveries.forEach((d, idx) => {
    lines.push(`[#${idx + 1}] ${d.product_name}`);
    if (d.account_email) lines.push(`Akun / Email : ${d.account_email}`);
    if (d.account_password) lines.push(`Password     : ${d.account_password}`);
    if (d.two_factor_secret) lines.push(`2FA / Secret : ${d.two_factor_secret}`);
    if (d.extra_note) lines.push(`Catatan      : ${d.extra_note}`);
    if (d.txt_file_content) {
      lines.push(`--- Isi File (${d.txt_file_name || "produk.txt"}) ---`);
      lines.push(d.txt_file_content.trim());
    }
    lines.push("");
  });

  return lines.join("\n");
}
