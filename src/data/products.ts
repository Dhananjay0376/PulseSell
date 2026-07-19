import { Product } from "../types";

export const PRODUCTS: Product[] = [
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

