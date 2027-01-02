import { queryDb } from './db';
import {
  BREVO_API_KEY,
  BREVO_SENDER_EMAIL,
  BREVO_SENDER_NAME,
  BREVO_URL,
} from './secret';
import { checkMailQuota } from './usageLimiter';
import { recordSentMail } from '../redis/redisClient';
import { sanitizeSafeUrl } from '../themes/validation';

function stripHtmlToPlainText(val: string | null | undefined): string {
  if (!val) return '';
  return String(val)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|tr|h[1-6]|blockquote)\s*>/gi, '\n\n')
    .replace(/<\s*li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isValidHttpUrl(url: string | null | undefined): string {
  if (!url) return '';
  const cleaned = sanitizeSafeUrl(String(url).trim(), '');
  if (!cleaned) return '';
  if (/^https?:\/\/[^/\s]+/i.test(cleaned)) {
    return cleaned;
  }
  return '';
}

export function maskApiKey(key: string | null | undefined): string {
  if (!key) return '';
  const str = String(key).trim();
  if (str.length <= 10) return '••••••••';
  return str.slice(0, 8) + '••••••••••••••••' + str.slice(-4);
}

export interface BuildStyledEmailParams {
  title?: string;
  subtitle?: string;
  recipientName?: string;
  bodyParagraphs?: string[];
  steps?: string[];
  expiryText?: string;
  code?: string;
  codeLabel?: string;
  previewText?: string;
  bodyHtml?: string;
  bodyContent?: string;
  actionUrl?: string | null;
  actionText?: string | null;
  ctaButton?: { label?: string; url?: string } | null;
  footerNote?: string;
  extraHtml?: string;
  institutionName?: string | null;
  senderName?: string | null;
  websiteName?: string | null;
}

export function buildStyledEmail({
  title,
  subtitle,
  recipientName,
  bodyParagraphs,
  steps,
  expiryText,
  code,
  codeLabel,
  bodyHtml = '',
  bodyContent = '',
  actionUrl = null,
  actionText = null,
  ctaButton = null,
  footerNote = '',
  extraHtml = '',
  institutionName = null,
  senderName = null,
  websiteName = null
}: BuildStyledEmailParams): string {
  const brandName = String(institutionName || senderName || websiteName || BREVO_SENDER_NAME || 'Cricen Ltd').trim();
  const lines: string[] = [];

  if (title && String(title).trim()) {
    lines.push(String(title).trim());
  }
  if (recipientName && String(recipientName).trim()) {
    lines.push(`Hello ${String(recipientName).trim()},`);
  }
  if (subtitle && String(subtitle).trim()) {
    lines.push(String(subtitle).trim());
  }

  if (bodyParagraphs && bodyParagraphs.length > 0) {
    for (const p of bodyParagraphs) {
      const clean = stripHtmlToPlainText(p);
      if (clean) lines.push(clean);
    }
  } else if (bodyHtml || bodyContent) {
    const clean = stripHtmlToPlainText(bodyHtml || bodyContent);
    if (clean) lines.push(clean);
  }

  if (code && String(code).trim()) {
    const label = String(codeLabel || 'Security Verification Code').trim();
    lines.push(`${label}: ${String(code).trim()}`);
  }

  if (Array.isArray(steps) && steps.length > 0) {
    const stepLines = steps
      .map((s) => stripHtmlToPlainText(s))
      .filter(Boolean)
      .map((s, idx) => `${idx + 1}. ${s}`);
    if (stepLines.length > 0) {
      lines.push(stepLines.join('\n'));
    }
  }

  if (expiryText && String(expiryText).trim()) {
    lines.push(`Time Limit: ${String(expiryText).trim()}`);
  }

  if (extraHtml && String(extraHtml).trim()) {
    const cleanExtra = stripHtmlToPlainText(extraHtml);
    if (cleanExtra) lines.push(cleanExtra);
  }

  const finalActionUrl = isValidHttpUrl(actionUrl || ctaButton?.url || null);
  const finalActionText = String(actionText || ctaButton?.label || '').trim();
  if (finalActionUrl) {
    lines.push(finalActionText ? `${finalActionText}: ${finalActionUrl}` : finalActionUrl);
  }

  if (footerNote && String(footerNote).trim()) {
    lines.push(stripHtmlToPlainText(footerNote));
  } else if (brandName) {
    lines.push(`-- ${brandName}`);
  }

  return lines.join('\n\n').trim();
}

export interface LogEmailAttemptParams {
  websiteId?: string | number | null;
  recipient: string;
  recipientName?: string | null;
  userType?: string;
  userId?: string | number | null;
  purpose?: string;
  subject: string;
  content?: string | null;
  channel?: string;
  provider?: string;
  senderEmail?: string | null;
  senderName?: string | null;
  status?: string;
  messageId?: string | null;
  failureReason?: string | null;
  ip?: string | null;
}

export async function logEmailAttempt({
  websiteId = null,
  recipient,
  recipientName = null,
  userType = 'system',
  userId = null,
  purpose = 'general',
  subject,
  content = null,
  channel = 'email',
  provider = 'brevo',
  senderEmail = null,
  senderName = null,
  status = 'Sent',
  messageId = null,
  failureReason = null,
  ip = null
}: LogEmailAttemptParams): Promise<void> {
  try {
    await queryDb(
      `INSERT INTO email_logs (
        website_id, recipient, recipient_name, user_type, user_id,
        purpose, subject, content, channel, provider,
        sender_email, sender_name, status, message_id, failure_reason, ip_address
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        websiteId ? Number(websiteId) : null,
        String(recipient || '').trim(),
        recipientName ? String(recipientName).trim() : null,
        String(userType || 'system').trim(),
        userId ? Number(userId) : null,
        String(purpose || 'general').trim(),
        String(subject || 'System Notification').trim(),
        content ? String(content).trim() : null,
        String(channel || 'email').trim(),
        String(provider || 'brevo').trim(),
        senderEmail ? String(senderEmail).trim() : null,
        senderName ? String(senderName).trim() : null,
        String(status || 'Sent').trim(),
        messageId ? String(messageId).trim() : null,
        failureReason ? String(failureReason).trim() : null,
        ip ? String(ip).trim() : null
      ]
    );
  } catch (err: any) {
    console.error('Failed to log email dispatch:', err.message);
  }
}

export interface EmailAttachment {
  name: string;
  content?: string;
  url?: string;
  type?: string;
  size?: number;
}

export interface SendEmailParams {
  to: string;
  toName?: string | null;
  subject: string;
  html?: string | null;
  text?: string | null;
  attachments?: EmailAttachment[] | null;
  fromEmail?: string | null;
  fromName?: string | null;
  websiteId?: string | number | null;
  recipientType?: string;
  recipientId?: string | number | null;
  purpose?: string;
  ip?: string | null;
}

export async function sendEmail({
  to,
  toName,
  subject,
  html,
  text,
  attachments = null,
  fromEmail,
  fromName,
  websiteId = null,
  recipientType = 'system',
  recipientId = null,
  purpose = 'general',
  ip = null
}: SendEmailParams): Promise<any> {
  const recipientEmail = String(to || '').trim().toLowerCase();
  if (!recipientEmail || !recipientEmail.includes('@')) {
    throw new Error('Invalid recipient email address.');
  }

  const emailSubject = String(subject || 'Notification').trim();
  const effectiveFromName = fromName || BREVO_SENDER_NAME || 'Disibin';
  const effectiveFromEmail = fromEmail || BREVO_SENDER_EMAIL || 'contact@disibin.com';
  const fromFormatted = `"${effectiveFromName.replace(/"/g, '')}" <${effectiveFromEmail}>`;

  const finalText = text ? String(text).trim() : stripHtmlToPlainText(html);

  if (websiteId) {
    await checkMailQuota(websiteId, 1);
  }

  const apiKey = BREVO_API_KEY || process.env.BREVO_API_KEY || '';
  const brevoEndpoint = BREVO_URL || 'https://api.brevo.com/v3/smtp/email';

  if (!apiKey) {
    const simulatedId = `sim_brevo_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    await logEmailAttempt({
      websiteId,
      recipient: recipientEmail,
      recipientName: toName || null,
      userType: recipientType,
      userId: recipientId,
      purpose,
      subject: emailSubject,
      content: finalText || emailSubject,
      channel: 'email',
      provider: 'brevo',
      senderEmail: effectiveFromEmail,
      senderName: effectiveFromName,
      status: 'Simulated',
      messageId: simulatedId,
      failureReason: null,
      ip
    });

    if (websiteId) {
      await recordSentMail({
        websiteId,
        recipientType: recipientType || 'student',
        recipientId,
        recipientIdentifier: recipientEmail,
        recipientName: toName || null,
        type: purpose || 'general',
        subject: emailSubject,
        content: finalText || emailSubject,
        status: 'Simulated',
        failureReason: null,
        provider: 'brevo'
      });
    }

    return {
      success: true,
      simulated: true,
      id: simulatedId,
      provider: 'brevo',
      from: fromFormatted,
      to: recipientEmail,
      subject: emailSubject,
      dispatchedAt: new Date().toISOString()
    };
  }

  try {
    const brevoAttachments = Array.isArray(attachments)
      ? attachments
          .filter((a) => a && a.name && (a.content || a.url))
          .map((a) => (a.content ? { name: String(a.name), content: String(a.content) } : { name: String(a.name), url: String(a.url) }))
      : [];

    const payload: any = {
      sender: {
        name: effectiveFromName,
        email: effectiveFromEmail
      },
      to: [
        {
          email: recipientEmail,
          name: toName ? String(toName).trim() : recipientEmail
        }
      ],
      subject: emailSubject,
      textContent: finalText || emailSubject
    };
    if (brevoAttachments.length > 0) {
      payload.attachment = brevoAttachments;
    }

    const res = await fetch(brevoEndpoint, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data: any = await res.json().catch(() => ({}));
    const messageId = data?.messageId || data?.id || (Array.isArray(data?.messageIds) ? data.messageIds[0] : null);

    if (res.ok && messageId) {
      const finalMsgId = String(messageId);
      await logEmailAttempt({
        websiteId,
        recipient: recipientEmail,
        recipientName: toName || null,
        userType: recipientType,
        userId: recipientId,
        purpose,
        subject: emailSubject,
        content: finalText || emailSubject,
        channel: 'email',
        provider: 'brevo',
        senderEmail: effectiveFromEmail,
        senderName: effectiveFromName,
        status: 'Sent',
        messageId: finalMsgId,
        failureReason: null,
        ip
      });

      if (websiteId) {
        await recordSentMail({
          websiteId,
          recipientType: recipientType || 'student',
          recipientId,
          recipientIdentifier: recipientEmail,
          recipientName: toName || null,
          type: purpose || 'general',
          subject: emailSubject,
          content: finalText || emailSubject,
          status: 'Sent',
          failureReason: null,
          provider: 'brevo'
        });
      }

      return {
        success: true,
        id: finalMsgId,
        provider: 'brevo',
        from: fromFormatted,
        to: recipientEmail,
        subject: emailSubject,
        dispatchedAt: new Date().toISOString()
      };
    } else {
      const errMsg = data?.message || data?.error || (data?.code ? `${data.code}: ${data.message || 'Error'}` : null) || `Brevo delivery failed with status ${res.status}`;

      await logEmailAttempt({
        websiteId,
        recipient: recipientEmail,
        recipientName: toName || null,
        userType: recipientType,
        userId: recipientId,
        purpose,
        subject: emailSubject,
        content: finalText || emailSubject,
        channel: 'email',
        provider: 'brevo',
        senderEmail: effectiveFromEmail,
        senderName: effectiveFromName,
        status: 'Failed',
        messageId: null,
        failureReason: errMsg,
        ip
      });

      if (websiteId) {
        await recordSentMail({
          websiteId,
          recipientType: recipientType || 'student',
          recipientId,
          recipientIdentifier: recipientEmail,
          recipientName: toName || null,
          type: purpose || 'general',
          subject: emailSubject,
          content: finalText || emailSubject,
          status: 'Failed',
          failureReason: errMsg,
          provider: 'brevo'
        });
      }

      throw new Error(errMsg);
    }
  } catch (err: any) {
    await logEmailAttempt({
      websiteId,
      recipient: recipientEmail,
      recipientName: toName || null,
      userType: recipientType,
      userId: recipientId,
      purpose,
      subject: emailSubject,
      content: finalText || emailSubject,
      channel: 'email',
      provider: 'brevo',
      senderEmail: effectiveFromEmail,
      senderName: effectiveFromName,
      status: 'Failed',
      messageId: null,
      failureReason: err.message,
      ip
    });

    if (websiteId) {
      await recordSentMail({
        websiteId,
        recipientType: recipientType || 'student',
        recipientId,
        recipientIdentifier: recipientEmail,
        recipientName: toName || null,
        type: purpose || 'general',
        subject: emailSubject,
        content: finalText || emailSubject,
        status: 'Failed',
        failureReason: err.message,
        provider: 'brevo'
      });
    }

    throw err;
  }
}

const Mailer = {
  sendEmail,
  buildStyledEmail,
  logEmailAttempt,
  maskApiKey
};

export default Mailer;
