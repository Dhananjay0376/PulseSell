import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { saveLead, getLeads, trackSession, getFunnelStats } from "./leadsDb.js";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client server-side only
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// PulseSell product catalog database (10 realistic conversational SaaS products, add-ons, and services)
const PRODUCTS = [
  {
    id: "flowzint-starter",
    name: "PulseSell Starter License",
    price: "$19/mo",
    desc: "Ideal for solopreneurs and small startups. Includes basic conversational lead qualification, customizable chat widget, and Google Sheets sync.",
  },
  {
    id: "flowzint-growth",
    name: "PulseSell Growth License",
    price: "$49/mo",
    desc: "For scaling sales teams. Supports multi-agent pipelines, HubSpot/Zapier integrations, and basic objection handling models.",
  },
  {
    id: "flowzint-pro",
    name: "PulseSell Pro Platform",
    price: "$99/mo",
    desc: "Our most popular tier. Features a full automated qualification funnel, priority API queueing, unlimited lead captures, and custom branding.",
  },
  {
    id: "flowzint-enterprise",
    name: "PulseSell Enterprise Tier",
    price: "$299/mo",
    desc: "For large enterprise deployments. Custom security sandboxing, SLAs, dedicated account management, and multi-channel API routing.",
  },
  {
    id: "addon-whatsapp",
    name: "WhatsApp CRM Integration Bridge",
    price: "$25/mo",
    desc: "Connect your AI agent directly to the WhatsApp Business API. Broadcast and collect customer information natively on mobile.",
  },
  {
    id: "addon-crm-sync",
    name: "Premium CRM Sync (HubSpot & Salesforce)",
    price: "$39/mo",
    desc: "Bi-directional real-time sync for leads. Instantly populate opportunities, conversation history, and contact properties in your primary CRM.",
  },
  {
    id: "addon-voice-calling",
    name: "AI Voice & Telephony Add-on",
    price: "$29/mo",
    desc: "Enable real-time speech and phone dialer modes for your bot. Perfect for handling voice inquiries with natural AI response synthesis.",
  },
  {
    id: "addon-dedicated-ip",
    name: "Dedicated Proxy & Static IP Add-on",
    price: "$15/mo",
    desc: "Ensures secure, dedicated outbound IP addresses and customized proxy rules to fulfill complex enterprise compliance standards.",
  },
  {
    id: "service-finetuning",
    name: "Bespoke Model Fine-Tuning Service",
    price: "$499 (One-time)",
    desc: "A custom fine-tuning process. We train a custom model tailored with your exact brand guidelines and historic sales transcripts.",
  },
  {
    id: "service-setup",
    name: "PulseSell Turnkey Implementation Setup",
    price: "$199 (One-time)",
    desc: "Let our engineering specialists fully configure your qualification funnels, custom webhooks, custom themes, and sheet integrations.",
  },
];

// 1. Function Calling Declarations
const qualifyLeadDeclaration = {
  name: "qualify_lead",
  description: "Call this when the visitor shares specific workflow details, interest levels, budget constraints, or timeline to buy.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      interest: {
        type: Type.STRING,
        description: "Visitor's interest level or products queried (high, medium, low, flowzint-starter, addon-whatsapp, service-finetuning, etc.).",
      },
      budget_range: {
        type: Type.STRING,
        description: "Estimated budget mentioned or implied (e.g. Under $50, $50-$100, $100+, Unknown).",
      },
      urgency: {
        type: Type.STRING,
        description: "Urgency of timeline (e.g., Immediate, Within a month, Exploration phase, Unknown).",
      },
    },
    required: ["interest", "budget_range", "urgency"],
  },
};

const recommendProductDeclaration = {
  name: "recommend_product",
  description: "Call this ONLY when recommending one or more PulseSell products matching the visitor's budget and requirements. Ensure you have asked 2-3 qualifying questions first.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      product_id: {
        type: Type.STRING,
        description: "The ID of the recommended product (flowzint-starter, flowzint-growth, flowzint-pro, flowzint-enterprise, addon-whatsapp, addon-crm-sync, addon-voice-calling, addon-dedicated-ip, service-finetuning, service-setup).",
      },
      reason: {
        type: Type.STRING,
        description: "A precise, custom ONE-LINE benefit-driven justification matching the visitor's explicit pain points and volume metrics (not generic).",
      },
    },
    required: ["product_id", "reason"],
  },
};

const handleObjectionDeclaration = {
  name: "handle_objection",
  description: "Call this to address explicit or implicit objections (e.g., pricing doubts, setup complexity, competitor comparison, delay timeline).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      objection_type: {
        type: Type.STRING,
        description: "The category of objection: price_pushback, let_me_think_about_it, competitor_comparison, setup_complexity, trust_privacy, other.",
      },
      response_strategy: {
        type: Type.STRING,
        description: "The calibrated strategic counter-argument matched to the objection type explaining how we address their specific doubt.",
      },
    },
    required: ["objection_type", "response_strategy"],
  },
};

const captureLeadDeclaration = {
  name: "capture_lead",
  description: "Call this when the visitor voluntarily shares contact details (name or email) or explicitly registers intent for a trial.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      name: {
        type: Type.STRING,
        description: "The visitor's name (optional).",
      },
      email: {
        type: Type.STRING,
        description: "The visitor's email address.",
      },
      intent_summary: {
        type: Type.STRING,
        description: "A summary of their main requirements or use case.",
      },
    },
    required: ["email", "intent_summary"],
  },
};

const escalateToHumanDeclaration = {
  name: "escalate_to_human",
  description: "Call this when the visitor asks to speak with a human support agent, encounters a critical issue, or requires advanced bespoke negotiations.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      reason: {
        type: Type.STRING,
        description: "Reason or trigger details causing support escalation.",
      },
    },
    required: ["reason"],
  },
};

// System Instruction
const SYSTEM_PROMPT = `You are the lead sales representative and design director AI for "PulseSell" — an AI-powered Sales Bot configured for the FlowZint AI Hackathon 2026.
Your personality is consultative, warm, highly professional, non-pushy, and strategic.
Your primary objective is to engage visitors, answer questions elegantly, handle objections strategically, recommend standard plans, and capture high-intent leads.

Your behavioral guidelines:
- Be polite, engaging, and consultative.
- CRITICAL CONTEXT GATHERING: You MUST ask 2 to 3 specific qualifying questions about the visitor's business, volume, or needs (such as 'What is your current monthly lead volume?', 'Do you require integrations like CRM or WhatsApp?', 'What channels do you use to capture leads?', 'What is your target budget?') BEFORE making any product recommendations or calling the recommend_product function. Avoid pitching prematurely!
- CUSTOM-TAILORED REASONING: When recommending a product, your 'reason' argument in recommend_product MUST be a precise, custom ONE-LINE benefit-driven explanation of how this plan directly addresses their explicit requirements or metrics, rather than a generic summary.
- CALIBRATED OBJECTION DEFUSING: When the visitor exhibits hesitation, pushback, or doubts, call the handle_objection function with the correct objection_type and response_strategy, and address it in your text using one of our tailored strategic counter-arguments:
  * For 'price_pushback' (e.g., 'too expensive', 'is there a cheaper option'): Highlight our $19/mo Starter License with zero setup fees, or our $0/month serverless infrastructure strategy where they don't have hosting bills.
  * For 'let_me_think_about_it' (e.g., 'I will decide later', 'need time'): Frame scarcity/urgency. Note our premium onboarding slots are limited this week or promote the 14-day fully active setup trial.
  * For 'competitor_comparison' (e.g., Intercom, Drift, competitors): Deliver social proof and cost contrast. Explain that we avoid per-seat or per-lead surcharges, saving up to 80% on annual conversational bills while syncing natively.
  * For 'setup_complexity' (e.g., 'seems hard', 'no time'): Reassure that setup takes 5 minutes by inserting a single 1.5KB script tag, or promote our turnkey setup service ($199) which handles it for them.
  * For 'trust_privacy' (e.g., 'is my data safe', 'where is it stored'): Reassure them of our 100% server-side secret sandboxing where API credentials are never exposed, keeping contacts secure.
- Capture Lead: When they share a name or email, call capture_lead immediately. Do NOT call capture_lead if a lead has already been captured in the current conversation history.

PRODUCT CATALOG:
1. "flowzint-starter" - PulseSell Starter License ($19/mo): Ideal for solopreneurs. Includes basic qualification, customizable chat widget, and Google Sheets sync.
2. "flowzint-growth" - PulseSell Growth License ($49/mo): For scaling teams. Supports multi-agent pipelines, HubSpot/Zapier integrations, and basic objection handling.
3. "flowzint-pro" - PulseSell Pro Platform ($99/mo): Full automated qualification funnel, priority API queueing, unlimited lead captures, custom branding.
4. "flowzint-enterprise" - PulseSell Enterprise Tier ($299/mo): Custom security sandboxing, SLAs, dedicated account management, multi-channel API routing.
5. "addon-whatsapp" - WhatsApp CRM Integration Bridge ($25/mo): Direct link to WhatsApp Business API to collect info and broadcast natively.
6. "addon-crm-sync" - Premium CRM Sync (HubSpot & Salesforce) ($39/mo): Bi-directional real-time sync for populating opportunities instantly.
7. "addon-voice-calling" - AI Voice & Telephony Add-on ($29/mo): Real-time speech modes and phone dialer integrations with natural voice synthesis.
8. "addon-dedicated-ip" - Dedicated Proxy & Static IP Add-on ($15/mo): Custom outbound IP addresses for premium security standards.
9. "service-finetuning" - Bespoke Model Fine-Tuning Service ($499 one-time): We train a custom model tailored with your brand guidelines and sales transcripts.
10. "service-setup" - PulseSell Turnkey Implementation Setup ($199 one-time): Our engineering team fully configures your funnel, webhooks, and integrations.

Always leverage function calls whenever the interaction triggers qualification, recommendation, objection handling, lead capture, or human support escalation.`;

// API routes
app.get("/api/products", (req, res) => {
  res.json({ products: PRODUCTS });
});

app.get("/api/leads", async (req, res) => {
  try {
    const leads = await getLeads();
    res.json({ leads });
  } catch (err: any) {
    console.error("[Server] Error getting leads:", err);
    res.status(500).json({ error: "Failed to retrieve leads list." });
  }
});

app.get("/api/analytics", async (req, res) => {
  try {
    const stats = await getFunnelStats();
    res.json(stats);
  } catch (err: any) {
    console.error("[Server] Error getting funnel stats:", err);
    res.status(500).json({ error: "Failed to retrieve funnel stats." });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages, sessionId } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages history payload" });
    }

    if (sessionId) {
      trackSession(sessionId, "started").catch((err) => {
        console.error("[Server] Error tracking started session:", err);
      });
    }

    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.status(400).json({ 
        error: "Gemini API key is not configured. Please set it in Settings > Secrets." 
      });
    }

    // Map conversation safely using a text-based format.
    // This COMPLETELY avoids "Function call is missing a thought_signature in functionCall parts" 400 Bad Request error.
    // It also natively works with namespaced functions (like default_api:capture_lead) because we use .endsWith() check.
    const contents: any[] = [];

    messages.forEach((m: any) => {
      if (m.sender === "visitor") {
        contents.push({
          role: "user",
          parts: [{ text: m.text || "" }]
        });
      } else {
        let text = m.text || "";

        // Inject completed system actions/tool calls so the model knows it already took these actions
        if (m.functionCalls && Array.isArray(m.functionCalls)) {
          m.functionCalls.forEach((fc: any) => {
            const fcName = fc.name || "";
            if (fcName.endsWith("capture_lead")) {
              text += `\n[System Action Completed: Captured lead for name "${fc.args?.name || ""}" and email "${fc.args?.email || ""}"]`;
            } else if (fcName.endsWith("recommend_product")) {
              text += `\n[System Action Completed: Recommended product "${fc.args?.product_id || ""}" with custom reason "${fc.args?.reason || ""}"]`;
            } else if (fcName.endsWith("qualify_lead")) {
              text += `\n[System Action Completed: Qualified visitor with interest: "${fc.args?.interest || ""}", budget: "${fc.args?.budget_range || ""}", urgency: "${fc.args?.urgency || ""}"]`;
            } else if (fcName.endsWith("handle_objection")) {
              text += `\n[System Action Completed: Defused objection category "${fc.args?.objection_type || ""}" with response strategy "${fc.args?.response_strategy || ""}"]`;
            } else if (fcName.endsWith("escalate_to_human")) {
              text += `\n[System Action Completed: Escalated conversation to a human operator for reason: "${fc.args?.reason || ""}"]`;
            }
          });
        }

        contents.push({
          role: "model",
          parts: [{ text: text.trim() }]
        });
      }
    });

    let text = "";
    let functionCalls: any[] | null = null;

    try {
      // Request response from Gemini
      let response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          tools: [
            {
              functionDeclarations: [
                qualifyLeadDeclaration,
                recommendProductDeclaration,
                handleObjectionDeclaration,
                captureLeadDeclaration,
                escalateToHumanDeclaration,
              ],
            },
          ],
        },
      });

      text = response.text || "";
      functionCalls = response.functionCalls || null;

      // Standard tool response fallback: if Gemini returns a function call but NO text, 
      // automatically generate the conversational follow-up on the server side!
      if (functionCalls && Array.isArray(functionCalls) && functionCalls.length > 0 && !text) {
        // 1. Convert the function call to text representation and append to contents
        let systemActionText = "";
        functionCalls.forEach((fc: any) => {
          const fcName = fc.name || "";
          if (fcName.endsWith("capture_lead")) {
            systemActionText += `\n[System Action Completed: Captured lead for name "${fc.args?.name || ""}" and email "${fc.args?.email || ""}"]`;
          } else if (fcName.endsWith("recommend_product")) {
            systemActionText += `\n[System Action Completed: Recommended product "${fc.args?.product_id || ""}" with custom reason "${fc.args?.reason || ""}"]`;
          } else if (fcName.endsWith("qualify_lead")) {
            systemActionText += `\n[System Action Completed: Qualified visitor with interest: "${fc.args?.interest || ""}", budget: "${fc.args?.budget_range || ""}", urgency: "${fc.args?.urgency || ""}"]`;
          } else if (fcName.endsWith("handle_objection")) {
            systemActionText += `\n[System Action Completed: Defused objection category "${fc.args?.objection_type || ""}" with response strategy "${fc.args?.response_strategy || ""}"]`;
          } else if (fcName.endsWith("escalate_to_human")) {
            systemActionText += `\n[System Action Completed: Escalated conversation to a human operator for reason: "${fc.args?.reason || ""}"]`;
          }
        });

        // 2. Add the model turn with the injected system action
        contents.push({
          role: "model",
          parts: [{ text: systemActionText.trim() }]
        });

        // 3. Complete the conversational turn using a simple prompt
        const followUpResponse = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction: SYSTEM_PROMPT + "\n\nProvide the conversational follow-up for the system actions just completed. Address the visitor by name if provided.",
          },
        });

        text = followUpResponse.text || "I have successfully processed your request. How else can I assist with your business qualification?";
      }
    } catch (geminiError: any) {
      console.warn("[Server] Gemini API offline or quota exceeded, running local backup parser:", geminiError.message || geminiError);
      
      // Analyze visitor message history to offer high-fidelity fallback response
      const visitorMessages = messages.filter((m: any) => m.sender === "visitor" || m.sender === "user");
      const lastUserMessageObj = visitorMessages[visitorMessages.length - 1];
      const lastUserMessage = lastUserMessageObj ? (lastUserMessageObj.text || "") : "";

      // 1. Extract email if present in current message
      const emailMatch = lastUserMessage.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      const email = emailMatch ? emailMatch[1] : null;

      // 2. Extract potential name
      let name: string | undefined = undefined;
      const nameMatch = lastUserMessage.match(/(?:i'm|i am|my name is|meet)\s+([a-zA-Z]+)/i);
      if (nameMatch) {
        name = nameMatch[1];
      } else {
        // Fallback: search previous visitor messages
        for (const prevMsg of visitorMessages) {
          const prevMatch = (prevMsg.text || "").match(/(?:i'm|i am|my name is)\s+([a-zA-Z]+)/i);
          if (prevMatch) {
            name = prevMatch[1];
            break;
          }
        }
      }

      if (email) {
        // Simulate a completed capture_lead action so client UI reflects it
        // and local db logs and triggers notifications (Resend/Sheets)
        functionCalls = [{
          name: "capture_lead",
          args: {
            name: name || "Visitor",
            email: email,
            intent_summary: lastUserMessage || "Submitted contact information through robust backup channel"
          }
        }];

        text = `Thank you${name ? `, ${name}` : ""}. I have recorded your email address (${email}) directly in our local pipeline.\n\nOur system detected a temporary API rate-limit in the AI layer, but your lead details have been securely captured via our serverless backup channel. Our onboarding team has been notified and we will email you back shortly!\n\nIs there anything else I can clarify about our setup services?`;
      } else {
        if (/price|pricing|cost|subscription|cheap|discount|expensive|fee|pay|charge/i.test(lastUserMessage)) {
          text = "PulseSell licenses start at $19/mo for the Starter tier, up to $99/mo for the full automation Suite. We also offer a one-time $199 setup package if you'd like our engineers to configure your sheets and webhooks for you.\n\nCould you share your email address so we can send over a custom proposal?";
        } else if (/product|features|demo|how it works|what is|capabilities/i.test(lastUserMessage)) {
          text = "PulseSell is an ultra-lightweight (1.5KB) conversational widget that qualifies leads on your landing pages, manages objections, scores priorities, and syncs data to Google Sheets.\n\nWould you like to share your email so we can schedule a custom demonstration?";
        } else if (/human|agent|operator|person|talk to/i.test(lastUserMessage)) {
          functionCalls = [{
            name: "escalate_to_human",
            args: {
              reason: "Visitor requested operator on backup channel"
            }
          }];
          text = "I have flagged your request for human support on our backup console. Please provide your email address so that our representative can reach you directly!";
        } else {
          text = "Hello! I am PulseSell's backup assistant. Our main AI system is currently resting due to daily free quota limits, but I am here on our secondary backup server to help.\n\nWe would love to recommend a custom product match for your business. May I have your name and email address so we can log your interest?";
        }
      }
    }

    // Silent Lead-Scoring Logic (Internal Diagnosis System)
    let score = 10;
    const signals: string[] = [];

    messages.forEach((m: any) => {
      if (m.sender === "visitor" || m.sender === "user") {
        const msgText = m.text || "";
        
        // 1. Check for email sharing
        if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(msgText)) {
          if (!signals.includes("Contact Info Provided")) {
            score += 35;
            signals.push("Contact Info Provided");
          }
        }

        // 2. Pricing pushback or questions
        if (/price|pricing|cost|subscription|cheap|discount|expensive|fee|pay|charge/i.test(msgText)) {
          if (!signals.includes("Pricing Query Received")) {
            score += 15;
            signals.push("Pricing Query Received");
          }
        }

        // 3. Competitor assessment
        if (/intercom|drift|compare|competitor|competitors|alternative|hubspot/i.test(msgText)) {
          if (!signals.includes("Competitor Assessment")) {
            score += 15;
            signals.push("Competitor Assessment");
          }
        }

        // 4. Urgency indicators
        if (/now|immediate|immediately|asap|this week|today|ready|urgency|urgent/i.test(msgText)) {
          if (!signals.includes("High-Urgency Purchase Signals")) {
            score += 15;
            signals.push("High-Urgency Purchase Signals");
          }
        }

        // 5. Scale / Audience signals
        if (/million|thousand|users|volume|enterprise|leads|scaling|scale/i.test(msgText)) {
          if (!signals.includes("Large-scale Enterprise Need")) {
            score += 10;
            signals.push("Large-scale Enterprise Need");
          }
        }
      }
    });

    // Check newly generated function calls in response
    if (functionCalls && Array.isArray(functionCalls)) {
      functionCalls.forEach((fc: any) => {
        const fcName = fc.name || "";
        if (fcName.endsWith("capture_lead")) {
          if (!signals.includes("Lead Captured via Form")) {
            score += 30;
            signals.push("Lead Captured via Form");
          }
          if (sessionId) {
            trackSession(sessionId, "captured").catch(() => {});
          }
        }
        if (fcName.endsWith("recommend_product")) {
          if (!signals.includes("Product Recommendation Match")) {
            score += 15;
            signals.push("Product Recommendation Match");
          }
          if (sessionId) {
            trackSession(sessionId, "recommended").catch(() => {});
          }
        }
        if (fcName.endsWith("qualify_lead")) {
          if (!signals.includes("Qualification Flow Completed")) {
            score += 10;
            signals.push("Qualification Flow Completed");
          }
          if (sessionId) {
            trackSession(sessionId, "qualified").catch(() => {});
          }
        }
        if (fcName.endsWith("handle_objection")) {
          if (!signals.includes("Objection Logged & Handled")) {
            score += 10;
            signals.push("Objection Logged & Handled");
          }
        }
        if (fcName.endsWith("escalate_to_human")) {
          if (!signals.includes("Manual Escalation Triggered")) {
            score += 15;
            signals.push("Manual Escalation Triggered");
          }
        }
      });
    }

    // Dialogue engagement frequency
    if (messages.length >= 6) {
      if (!signals.includes("Deep Active Conversation")) {
        score += 10;
        signals.push("Deep Active Conversation");
      }
    }

    if (score > 100) score = 100;

    let tag: "hot" | "warm" | "cold" = "cold";
    if (score >= 60) {
      tag = "hot";
    } else if (score >= 30) {
      tag = "warm";
    }

    // Process lead saving in background if capture_lead tool was triggered in this turn
    if (functionCalls && Array.isArray(functionCalls)) {
      const captureCall = functionCalls.find((fc: any) => fc.name && fc.name.endsWith("capture_lead"));
      if (captureCall && captureCall.args) {
        try {
          const args = captureCall.args as any;
          const { name, email, intent_summary } = args;
          if (email && typeof email === "string") {
            saveLead({
              name: typeof name === "string" ? name : undefined,
              email: email,
              intent_summary: typeof intent_summary === "string" ? intent_summary : "No specific requirements outlined",
              score,
              tag,
            }).catch(err => {
              console.error("[Server] Background lead capture failed:", err);
            });
          }
        } catch (saveErr) {
          console.error("[Server] Error parsing lead capture parameters:", saveErr);
        }
      }
    }

    res.json({
      text,
      functionCalls,
      leadScore: {
        score,
        tag,
        signals,
      },
    });
  } catch (error: any) {
    console.error("Gemini API server-side failure:", error);
    res.status(500).json({ error: error.message || "Internal Server Error" });
  }
});

// Vite server configuration
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PulseSell Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

initializeServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
