import fs from "fs/promises";
import path from "path";
import { Resend } from "resend";
import nodemailer from "nodemailer";

export interface Lead {
  id: string;
  name?: string;
  email: string;
  intent_summary: string;
  score: number;
  tag: "hot" | "warm" | "cold";
  timestamp: string;
  notified?: boolean;
  notificationError?: string;
  sheetsSynced?: boolean;
}

const LEADS_FILE = path.join(process.cwd(), "leads.json");

// Helper to ensure leads.json exists
async function ensureLeadsFile() {
  try {
    await fs.access(LEADS_FILE);
  } catch {
    await fs.writeFile(LEADS_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

// Get all leads from local leads.json file
export async function getLeads(): Promise<Lead[]> {
  try {
    await ensureLeadsFile();
    const data = await fs.readFile(LEADS_FILE, "utf-8");
    return JSON.parse(data) as Lead[];
  } catch (error) {
    console.error("[Leads Database] Error reading leads file:", error);
    return [];
  }
}

// Save a new lead and dispatch notifications
export async function saveLead(leadData: Omit<Lead, "id" | "timestamp">): Promise<Lead> {
  const newLead: Lead = {
    ...leadData,
    id: `lead_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    notified: false,
    sheetsSynced: false,
  };

  try {
    await ensureLeadsFile();
    const currentLeads = await getLeads();
    
    // Check if email already captured to avoid double lead logging
    const exists = currentLeads.some(l => l.email.toLowerCase() === newLead.email.toLowerCase());
    if (exists) {
      console.log(`[Leads Database] Lead with email ${newLead.email} already exists. Skipping write.`);
      return currentLeads.find(l => l.email.toLowerCase() === newLead.email.toLowerCase()) || newLead;
    }

    // 1. Send Follow-up Email (Zero-Cost / Resend / Nodemailer)
    try {
      await sendFollowUpEmail(newLead);
      newLead.notified = true;
    } catch (emailErr: any) {
      console.error("[Leads Database] Error sending follow-up email:", emailErr);
      newLead.notificationError = emailErr.message || String(emailErr);
    }

    // 2. Sync to Google Sheets Webhook if defined
    const sheetsWebhook = process.env.GOOGLE_SHEETS_WEBHOOK;
    if (sheetsWebhook) {
      try {
        console.log(`[Leads Database] Attempting to sync to Google Sheets webhook: ${sheetsWebhook}`);
        const response = await fetch(sheetsWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newLead),
        });
        if (response.ok) {
          newLead.sheetsSynced = true;
          console.log("[Leads Database] Google Sheets webhook sync succeeded.");
        } else {
          console.warn("[Leads Database] Google Sheets webhook returned status:", response.status);
        }
      } catch (sheetsErr) {
        console.error("[Leads Database] Error syncing to Google Sheets:", sheetsErr);
      }
    }

    // 3. Append to local leads.json file
    currentLeads.push(newLead);
    await fs.writeFile(LEADS_FILE, JSON.stringify(currentLeads, null, 2), "utf-8");
    console.log(`[Leads Database] Lead successfully saved: ${newLead.email} (Score: ${newLead.score}, Tag: ${newLead.tag.toUpperCase()})`);

  } catch (error) {
    console.error("[Leads Database] Failed to write lead:", error);
  }

  return newLead;
}

// Internal helper: dispatch follow-up emails
async function sendFollowUpEmail(lead: Lead) {
  const recipientName = lead.name || "there";
  const scoreBadge = lead.tag.toUpperCase() === "HOT" ? "🔥 HOT INTEREST" : lead.tag.toUpperCase() === "WARM" ? "⚡ WARM INTEREST" : "🌱 INTEREST LOGGED";
  
  const subject = `PulseSell: Next Steps for your Sales Automation`;
  
  const emailText = `Hello ${recipientName},

We appreciate you taking the time to consult with our PulseSell Sales Engine today.

Based on your interactive session, our internal qualification system has registered your pipeline details with a rating of ${lead.score}/100 (${scoreBadge}).

Here is a summary of the intent and requirements you logged:
"${lead.intent_summary}"

What happens next?
- **SaaS Plan Match**: Based on your requirements, we recommend starting on the PulseSell Platform. 
- **5-Minute Setup**: Our lightweight 1.5KB script integrates with any web page instantly. No complex servers or APIs required.
- **Turnkey Onboarding**: Our engineering team is ready to fully customize your qualification workflows, webhooks, and brand templates for a $199 flat fee.

Reply to this email if you would like to arrange a live demo or customize your conversational sales strategy further.

Best regards,

The PulseSell Onboarding Team
PulseSell AI Platform — FlowZint Hackathon 2026
`;

  const emailHtml = `
    <div style="font-family: 'Courier New', Courier, monospace; color: #1a1d15; background-color: #FAF9F5; padding: 40px; border: 1px solid #6E8B5A; border-radius: 12px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
      <h2 style="font-family: Arial, sans-serif; color: #D78523; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; margin-top: 0; font-size: 20px; border-bottom: 2px solid #6E8B5A; padding-bottom: 12px;">
        PULSESELL // QUALIFIED LEAD CONFIRMED
      </h2>
      
      <p style="font-size: 13px; line-height: 1.6; margin-top: 20px;">
        Hello <strong>${recipientName}</strong>,
      </p>
      
      <p style="font-size: 13px; line-height: 1.6;">
        We appreciate you taking the time to consult with our conversational agent today. Your request has been securely processed and routed to our sales desk.
      </p>

      <div style="background-color: #F3EFE6; border-left: 4px solid #D78523; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <span style="display: block; font-size: 10px; font-weight: bold; color: #6E8B5A; letter-spacing: 1px; margin-bottom: 4px;">DIAGNOSTIC STATUS</span>
        <span style="font-size: 14px; font-weight: bold; color: #D78523;">${lead.score}/100 [${scoreBadge}]</span>
      </div>

      <div style="background-color: #21261a; color: #FAF9F5; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <span style="display: block; font-size: 10px; font-weight: bold; color: #6E8B5A; letter-spacing: 1px; margin-bottom: 6px;">CAPTURED INTENT SUMMARY</span>
        <p style="font-size: 12px; line-height: 1.6; margin: 0; font-style: italic;">
          "${lead.intent_summary}"
        </p>
      </div>

      <h3 style="font-family: Arial, sans-serif; color: #1a1d15; font-size: 14px; font-weight: bold; text-transform: uppercase; margin-top: 25px; margin-bottom: 10px;">
        NEXT STEPS & IMPLEMENTATION
      </h3>
      <ul style="font-size: 12px; line-height: 1.6; margin: 0; padding-left: 20px; color: #2C3325;">
        <li style="margin-bottom: 8px;"><strong>SaaS Plan Match:</strong> Based on your requirements, we recommend starting on the PulseSell Platform to qualify leads instantly.</li>
        <li style="margin-bottom: 8px;"><strong>5-Minute Integration:</strong> Our lightweight 1.5KB script mounts on your webpage, keeping secret sandboxes fully hidden.</li>
        <li style="margin-bottom: 8px;"><strong>Bespoke Onboarding:</strong> Our engineering team can fully configure your pipelines, sheets, and webhooks for a $199 flat service.</li>
      </ul>

      <p style="font-size: 13px; line-height: 1.6; margin-top: 25px;">
        Reply to this email if you want to book an engineering kickoff session or customize your conversational sales rules.
      </p>

      <p style="font-size: 12px; line-height: 1.6; margin-top: 35px; border-top: 1px solid #6E8B5A; padding-top: 15px; color: #6E8B5A;">
        Best regards,<br/>
        <strong>The PulseSell Onboarding Team</strong><br/>
        <span style="font-size: 10px; font-weight: bold; text-transform: uppercase;">PulseSell AI Platform — FlowZint Hackathon 2026</span>
      </p>
    </div>
  `;

  // 1. Try sending via Resend if API key is present
  if (process.env.RESEND_API_KEY) {
    console.log(`[Leads Database] Dispatching email to ${lead.email} via Resend...`);
    const resend = new Resend(process.env.RESEND_API_KEY);
    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
    
    await resend.emails.send({
      from: fromEmail,
      to: lead.email,
      subject: subject,
      text: emailText,
      html: emailHtml,
    });
    console.log(`[Leads Database] Resend email dispatch completed successfully to ${lead.email}`);
    return;
  }

  // 2. Try sending via Nodemailer SMTP fallback if credentials are present
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    console.log(`[Leads Database] Dispatching email to ${lead.email} via Nodemailer SMTP...`);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.mailtrap.io",
      port: parseInt(process.env.SMTP_PORT || "2525"),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"PulseSell Leads" <no-reply@pulsesell.com>',
      to: lead.email,
      subject: subject,
      text: emailText,
      html: emailHtml,
    });
    console.log(`[Leads Database] SMTP email dispatch completed successfully to ${lead.email}`);
    return;
  }

  // 3. If no email providers are configured, throw an error so the status is logged correctly as failing/unconfigured
  console.log(`[Leads Database] No email credentials configured (RESEND_API_KEY or SMTP_USER missing). Saved lead internally only.`);
  throw new Error("Missing RESEND_API_KEY or SMTP_USER/PASS in environment credentials.");
}

// Analytics Session Tracking Schema
export interface SessionTrack {
  sessionId: string;
  stage: 'started' | 'qualified' | 'recommended' | 'captured';
  timestamp: string;
}

const SESSIONS_FILE = path.join(process.cwd(), "sessions.json");

async function ensureSessionsFile() {
  try {
    await fs.access(SESSIONS_FILE);
  } catch {
    await fs.writeFile(SESSIONS_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

export async function getSessions(): Promise<SessionTrack[]> {
  try {
    await ensureSessionsFile();
    const data = await fs.readFile(SESSIONS_FILE, "utf-8");
    return JSON.parse(data) as SessionTrack[];
  } catch {
    return [];
  }
}

export async function trackSession(sessionId: string, stage: 'started' | 'qualified' | 'recommended' | 'captured') {
  if (!sessionId) return;
  try {
    await ensureSessionsFile();
    const sessions = await getSessions();
    const existingIndex = sessions.findIndex(s => s.sessionId === sessionId);
    
    // Map stage ranks to ensure we only upgrade stages
    const ranks = { started: 1, qualified: 2, recommended: 3, captured: 4 };
    
    if (existingIndex > -1) {
      const currentSession = sessions[existingIndex];
      if (ranks[stage] > ranks[currentSession.stage]) {
        currentSession.stage = stage;
        await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2), "utf-8");
        console.log(`[Leads Database] Updated session ${sessionId} to stage: ${stage}`);
      }
    } else {
      sessions.push({
        sessionId,
        stage,
        timestamp: new Date().toISOString()
      });
      await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2), "utf-8");
      console.log(`[Leads Database] Started session tracking for ${sessionId}`);
    }
  } catch (err) {
    console.error("[Leads Database] Error tracking session:", err);
  }
}

export async function getFunnelStats() {
  const sessions = await getSessions();
  const leads = await getLeads();

  let started = 0;
  let qualified = 0;
  let recommended = 0;
  let captured = leads.length;

  sessions.forEach(s => {
    // If this session is not already captured, we add it to the funnel metrics
    if (s.stage === 'started') {
      started++;
    } else if (s.stage === 'qualified') {
      started++;
      qualified++;
    } else if (s.stage === 'recommended') {
      started++;
      qualified++;
      recommended++;
    }
  });

  // Since every captured lead must have started, been qualified, and recommended:
  started += leads.length;
  qualified += leads.length;
  recommended += leads.length;

  return {
    started,
    qualified,
    recommended,
    captured
  };
}
