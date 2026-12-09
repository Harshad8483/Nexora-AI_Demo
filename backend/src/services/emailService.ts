import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

export interface InviteEmailResult {
  sent: boolean;
  previewMode: boolean;
  message: string;
}

export async function sendInvitationEmail(params: {
  to: string;
  organizationName: string;
  roleLabel: string;
  invitedByName: string;
  inviteUrl: string;
}): Promise<InviteEmailResult> {
  if (!env.smtpHost || !env.smtpUser) {
    logger.info(
      { to: params.to, inviteUrl: params.inviteUrl },
      'SMTP not configured — generated invitation link for preview/copy'
    );
    return {
      sent: false,
      previewMode: true,
      message: 'SMTP not configured; share the generated invitation link directly.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    });

    await transporter.sendMail({
      from: env.smtpFrom,
      to: params.to,
      subject: `You are invited to join ${params.organizationName} on Nexora AI`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0f172a;margin-bottom:8px;">Welcome to Nexora AI</h2>
          <p style="color:#475569;line-height:1.6;">
            <strong>${params.invitedByName}</strong> invited you to join <strong>${params.organizationName}</strong>
            with the assigned role of <strong>${params.roleLabel}</strong>.
          </p>
          <p style="margin:24px 0;">
            <a href="${params.inviteUrl}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
              Accept Invitation & Complete Setup
            </a>
          </p>
          <p style="color:#64748b;font-size:12px;">This one-time invitation expires in 72 hours.</p>
        </div>
      `,
    });

    return { sent: true, previewMode: false, message: 'Invitation email dispatched.' };
  } catch (err) {
    logger.warn({ err }, 'SMTP delivery failed, falling back to preview link');
    return {
      sent: false,
      previewMode: true,
      message: 'Email delivery unavailable; share the generated invitation link directly.',
    };
  }
}
