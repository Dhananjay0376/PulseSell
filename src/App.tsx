import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  CheckCircle2, 
  Database, 
  Cpu, 
  Layers, 
  TrendingUp, 
  ArrowRight, 
  ShieldCheck,
  ChevronRight,
  MessageSquare,
  X,
  Code,
  Lock,
  ArrowUpRight,
  RefreshCw,
  Clock,
  ThumbsUp,
  Check,
  User,
  Mail,
  Award,
  ShieldAlert
} from 'lucide-react';
import { ChatMessage, Product, FunctionCallArg } from './types';
import { PRODUCTS } from './data/products';
import DashboardView from './components/DashboardView';

export default function App() {
  // Simple Client-Side Router State
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  
  // Session ID for funnel analytics tracking
  const [sessionId] = useState(() => {
    const saved = sessionStorage.getItem('pulsesell_session_id');
    if (saved) return saved;
    const newId = `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('pulsesell_session_id', newId);
    return newId;
  });

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Floating Chat Widget State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasNewMessageNotification, setHasNewMessageNotification] = useState(true);
  
  // Custom interactive demo state in landing hero
  const [demoObjection, setDemoObjection] = useState<string | null>(null);
  const [demoState, setDemoState] = useState<'idle' | 'typing' | 'resolved'>('idle');

  // Interactive Lead State for the Landing Form
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const heroDemoResponses: Record<string, { answer: string; badge: string }> = {
    pricing: {
      answer: "PulseSell runs on $0 serverless infra (Google Sheets/Firebase free tier). You don't pay a single cent in recurring database or hosting subscriptions. Our assistant pays for itself on day one.",
      badge: "Cost Objection Resolved"
    },
    setup: {
      answer: "No coding required. Paste our 1.5KB async script tag into your header, describe your product in plain text, and PulseSell begins qualifying visitors in less than 5 minutes.",
      badge: "Complexity Handled"
    },
    trust: {
      answer: "We employ client-safe sandboxing and server-side secret storage for the Gemini API key. Your credentials and sheets are never exposed to the client browser, maintaining 100% security.",
      badge: "Privacy Standard Met"
    }
  };

  const handleDemoTrigger = (key: string) => {
    if (demoState === 'typing') return;
    setDemoObjection(key);
    setDemoState('typing');
    setTimeout(() => {
      setDemoState('resolved');
    }, 1400);
  };

  // Internal Debug Panel State
  const [isDebugOpen, setIsDebugOpen] = useState(false);
  const [latestLeadScore, setLatestLeadScore] = useState<{ score: number; tag: 'hot' | 'warm' | 'cold'; signals: string[] }>({
    score: 10,
    tag: 'cold',
    signals: []
  });

  const [capturedLeads, setCapturedLeads] = useState<any[]>([]);
  const [isFetchingLeads, setIsFetchingLeads] = useState(false);

  const fetchCapturedLeads = async () => {
    setIsFetchingLeads(true);
    try {
      const res = await fetch("/api/leads");
      if (res.ok) {
        const data = await res.json();
        setCapturedLeads(data.leads || []);
      }
    } catch (err) {
      console.error("Error fetching captured leads:", err);
    } finally {
      setIsFetchingLeads(false);
    }
  };

  // Fetch leads on mount and whenever the debug panel opens
  useEffect(() => {
    fetchCapturedLeads();
  }, []);

  useEffect(() => {
    if (isDebugOpen) {
      fetchCapturedLeads();
    }
  }, [isDebugOpen]);

  // Chat message thread state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'initial-greeting',
      sender: 'bot',
      text: "Hi there! Welcome to PulseSell. I am the autonomous assistant configured for this workspace. How can I help you choose a plan or qualify your workflow today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom of the chat pane
  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isChatOpen]);

  // Open Chat Trigger
  const handleOpenChat = () => {
    setIsChatOpen(true);
    setHasNewMessageNotification(false);
  };

  // Send Message Handler
  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText !== undefined ? customText : chatInput;
    if (!textToSend.trim()) return;

    setApiError(null);
    if (!customText) {
      setChatInput("");
    }

    // Append visitor message
    const visitorMsg: ChatMessage = {
      id: `visitor-${Date.now()}`,
      sender: 'visitor',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...messages, visitorMsg];
    setMessages(updatedMessages);
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sessionId,
          messages: updatedMessages.map(m => ({
            sender: m.sender,
            text: m.text,
            functionCalls: m.functionCalls
          }))
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const data = await response.json();
      
      if (data.leadScore) {
        setLatestLeadScore(data.leadScore);
      }

      // If a lead was captured in this turn, refresh the local leads list after a brief delay
      if (data.functionCalls && Array.isArray(data.functionCalls) && data.functionCalls.some((fc: any) => fc.name === "capture_lead")) {
        setTimeout(() => {
          fetchCapturedLeads();
        }, 1200);
      }
      
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: data.text || (data.functionCalls && data.functionCalls.length > 0 ? "" : "I've logged your request. How else can I assist with your business qualification?"),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        functionCalls: data.functionCalls
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err: any) {
      console.error("Chat backend communication error:", err);
      setApiError(err.message || "Failed to communicate with PulseSell backend.");
    } finally {
      setIsTyping(false);
    }
  };

  // Chip Suggestions trigger
  const handleChipClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };


  if (currentPath === '/dashboard' || currentPath === '/analytics') {
    return <DashboardView />;
  }

  return (
    <div id="pulsesell-root" className="min-h-screen bg-base text-ink font-sans antialiased selection:bg-amber selection:text-base">
      
      {/* 1. Header Navigation */}
      <nav id="navbar" className="h-[80px] bg-forest border-b border-hairline/20 px-6 md:px-12 lg:px-16 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber rounded-sm flex items-center justify-center shadow-md">
            <span className="text-base font-black text-lg font-display">P</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#F6F3EC] text-lg font-bold tracking-tight uppercase font-display leading-none">PulseSell</span>
            <span className="text-sage text-[9px] font-mono tracking-widest font-bold uppercase mt-1 leading-none">FlowZint '26</span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8 text-[#F6F3EC]/80 text-xs font-semibold tracking-wider font-display">
          <a href="#how-it-works" className="hover:text-amber transition-colors uppercase outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-forest rounded px-1">How It Works</a>
          <a href="#objections" className="hover:text-amber transition-colors uppercase outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-forest rounded px-1">Objection Vault</a>
          <a href="#leads-hub" className="hover:text-amber transition-colors uppercase outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-forest rounded px-1">Lead Station</a>
          <div className="h-4 w-[1px] bg-hairline/30"></div>
          <span className="text-amber font-mono text-[11px] tracking-widest font-bold">CATEGORY: SALES BOT</span>
        </div>

        <div>
          <button 
            onClick={handleOpenChat}
            className="px-5 py-2.5 bg-amber text-base text-xs font-black uppercase tracking-wider hover:bg-amber/90 transition-all shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber rounded-sm"
          >
            Launch Assistant
          </button>
        </div>
      </nav>

      {/* 2. Hero Section (Base canvas + warm undertone + mesh background) */}
      <section id="hero" className="relative py-20 lg:py-28 px-6 md:px-12 lg:px-16 overflow-hidden" 
               style={{
                 background: "radial-gradient(at 10% 10%, rgba(224, 138, 30, 0.07) 0%, transparent 50%), radial-gradient(at 90% 80%, rgba(110, 139, 90, 0.11) 0%, transparent 50%), #F6F3EC"
               }}>
        {/* Decorative lines matching design specs */}
        <div className="absolute w-[400px] h-[400px] border border-hairline/40 rounded-full -top-12 -right-12 pointer-events-none"></div>
        <div className="absolute w-[180px] h-[180px] bg-sage opacity-[0.04] rounded-full blur-3xl bottom-0 left-0 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Hero Left: Single Job Copy */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 text-sage font-mono text-xs uppercase tracking-[0.15em] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-sage animate-ping"></span>
              PulseSell v1.0 • AI-Powered Sales Autonomy
            </div>
            
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-[62px] leading-[0.95] font-black text-ink tracking-tighter font-serif italic">
                Turn passive traffic <br/>
                <span className="text-amber not-italic font-display font-black block sm:inline">into qualified pipeline</span><br/>
                with zero server bills.
              </h1>
              
              <p className="text-lg leading-relaxed text-ink/80 max-w-[620px]">
                Deploy an embeddable AI sales assistant that qualifies visitors, handles price objections, 
                and converts high-intent traffic into captured CRM leads—running on a **$0/month serverless stack**.
              </p>
            </div>

            {/* Quick Metrics Badge Row */}
            <div className="flex flex-wrap items-center gap-6 py-2">
              <div className="border-l-2 border-amber pl-3">
                <span className="block font-mono text-[10px] opacity-50 uppercase tracking-wider">Setup Overhead</span>
                <span className="text-forest font-bold text-lg">5 Minutes</span>
              </div>
              <div className="border-l-2 border-sage pl-3">
                <span className="block font-mono text-[10px] opacity-50 uppercase tracking-wider">Operational Cost</span>
                <span className="text-sage font-bold text-lg uppercase">$0.00 / Mo</span>
              </div>
              <div className="border-l-2 border-amber pl-3">
                <span className="block font-mono text-[10px] opacity-50 uppercase tracking-wider">Target API</span>
                <span className="text-forest font-bold text-lg">Gemini 2.5 Flash</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <a 
                href="#how-it-works" 
                className="px-8 py-4 bg-[#14342B] text-[#F6F3EC] text-xs font-bold uppercase tracking-widest text-center hover:bg-[#0c221c] transition-all shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-forest rounded-sm"
              >
                Explore Deployment Guide
              </a>
              <button 
                onClick={handleOpenChat}
                className="px-8 py-4 bg-amber text-base text-xs font-bold uppercase tracking-widest text-center hover:bg-amber/90 transition-all shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber rounded-sm"
              >
                Test Conversation Shell
              </button>
            </div>
          </div>

          {/* Hero Right: Embedded Mockup Sandbox */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[400px] bg-base border border-hairline shadow-[30px_30px_60px_-15px_rgba(20,52,43,0.15)] rounded-2xl overflow-hidden flex flex-col relative z-10 transition-all hover:scale-[1.01]">
              
              {/* Header */}
              <div className="h-[60px] bg-forest px-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-sage animate-pulse"></div>
                  <span className="text-[#F6F3EC] text-[11px] font-bold uppercase tracking-widest font-display">Interactive Teaser</span>
                </div>
                <span className="text-[#F6F3EC]/50 font-mono text-[9px]">SANDBOX SHELL</span>
              </div>

              {/* Teaser Workspace */}
              <div className="p-6 space-y-4 bg-[#FAF9F5] min-h-[300px] flex flex-col justify-between">
                
                {/* Simulated Conversation Feed */}
                <div className="space-y-4">
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-[10px] font-mono text-[#14342B] font-bold uppercase">PROMPT TRIGGER</span>
                    <div className="bg-[#14342B]/5 text-ink text-xs p-3 rounded-t-lg rounded-br-lg max-w-[90%] border border-hairline">
                      "I love the product but my team is worried about setup time and integration fees."
                    </div>
                  </div>

                  {demoObjection && (
                    <div className="flex flex-col items-start gap-1 animate-fadeIn">
                      <span className="text-[10px] font-mono text-amber font-bold uppercase">VISITOR SCENARIO</span>
                      <div className="bg-forest text-base text-xs p-3 rounded-t-lg rounded-bl-lg self-end max-w-[90%] shadow-sm">
                        {demoObjection === 'pricing' ? 'Is it really free to host?' :
                         demoObjection === 'setup' ? 'How long does the setup take?' : 
                         'How is our user data protected?'}
                      </div>
                    </div>
                  )}

                  {demoState === 'typing' && (
                    <div className="flex items-center gap-2 text-sage font-mono text-xs italic">
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      <span>AI formulation engine active...</span>
                    </div>
                  )}

                  {demoState === 'resolved' && demoObjection && (
                    <div className="flex flex-col items-start gap-1.5 animate-fadeIn">
                      <span className="text-[10px] font-mono text-sage font-bold uppercase flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sage" /> {heroDemoResponses[demoObjection].badge}
                      </span>
                      <div className="bg-base text-ink text-xs p-3.5 rounded-t-lg rounded-br-lg max-w-[95%] border border-[#6E8B5A]/40 shadow-sm">
                        {heroDemoResponses[demoObjection].answer}
                      </div>
                    </div>
                  )}

                  {demoState === 'idle' && (
                    <div className="text-center py-6 text-ink/40 text-xs italic">
                      Choose an objection below to see how PulseSell resolves doubts using custom-trained parameters.
                    </div>
                  )}
                </div>

                {/* Simulated Quick Triggers */}
                <div className="space-y-2 pt-4 border-t border-hairline/60">
                  <span className="text-[10px] font-mono uppercase text-ink/50 tracking-wider block font-bold">Inject Mock Objections:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button 
                      onClick={() => handleDemoTrigger('pricing')}
                      className="px-2.5 py-1.5 bg-base border border-hairline hover:border-amber text-ink text-[11px] font-medium transition-all rounded-sm hover:bg-[#FAF9F5] focus:outline-none focus:ring-1 focus:ring-amber"
                    >
                      Cost doubts?
                    </button>
                    <button 
                      onClick={() => handleDemoTrigger('setup')}
                      className="px-2.5 py-1.5 bg-base border border-hairline hover:border-amber text-ink text-[11px] font-medium transition-all rounded-sm hover:bg-[#FAF9F5] focus:outline-none focus:ring-1 focus:ring-amber"
                    >
                      Complex setup?
                    </button>
                    <button 
                      onClick={() => handleDemoTrigger('trust')}
                      className="px-2.5 py-1.5 bg-base border border-hairline hover:border-amber text-ink text-[11px] font-medium transition-all rounded-sm hover:bg-[#FAF9F5] focus:outline-none focus:ring-1 focus:ring-amber"
                    >
                      Data privacy?
                    </button>
                  </div>
                </div>

              </div>

              {/* Input simulator footer */}
              <div className="h-[54px] border-t border-hairline px-4 flex items-center bg-base text-[#1F2318]/40 text-xs italic">
                PulseSell Live Simulator is active.
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. "How it works" Section (numbered sequential sequence only - genuine progression steps) */}
      <section id="how-it-works" className="py-24 bg-forest text-[#F6F3EC] px-6 md:px-12 lg:px-16 border-t border-hairline/10 relative">
        <div className="max-w-7xl mx-auto space-y-16">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <span className="text-amber font-mono text-xs uppercase tracking-[0.2em] font-bold">DEPLOYMENT BLUEPRINT</span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif italic text-base leading-tight">
                Simple sequence to autonomous, zero-cost conversion.
              </h2>
            </div>
            <div className="lg:col-span-5 text-base/70 text-sm leading-relaxed">
              We leverage modern client-side integrations paired with high-performance serverless structures. 
              Deploy our widget and persist every lead for zero monthly maintenance fees.
            </div>
          </div>

          {/* Genuine sequential steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Step 01 */}
            <div className="bg-[#1b4237] p-8 border border-hairline/10 rounded-lg space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="font-mono text-4xl text-amber/80 font-black tracking-tight block">01</span>
                <h3 className="text-xl font-display font-bold">Mount the CRM Endpoint</h3>
                <p className="text-xs text-[#F6F3EC]/80 leading-relaxed">
                  Provide your Google Sheets file URL or select the Firebase Firestore free tier. 
                  Our backend writes qualified contacts to your database instantly with zero hosting cost.
                </p>
              </div>
              <div className="pt-4 border-t border-hairline/10 flex items-center gap-2 text-xs font-mono text-amber">
                <Database className="w-4 h-4" /> SECURE SHEETS INGRESS
              </div>
            </div>

            {/* Step 02 */}
            <div className="bg-[#1b4237] p-8 border border-hairline/10 rounded-lg space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="font-mono text-4xl text-sage/80 font-black tracking-tight block">02</span>
                <h3 className="text-xl font-display font-bold">Inject Embed Snippet</h3>
                <p className="text-xs text-[#F6F3EC]/80 leading-relaxed">
                  Paste our lightweight 1.5KB asynchronous JavaScript code into your target website container. 
                  PulseSell initializes silently without impacting your core PageSpeed performance metrics.
                </p>
              </div>
              <div className="pt-4 border-t border-hairline/10 flex items-center gap-2 text-xs font-mono text-sage">
                <Code className="w-4 h-4" /> 1.5KB SCRIPTAG EMBED
              </div>
            </div>

            {/* Step 03 */}
            <div className="bg-[#1b4237] p-8 border border-hairline/10 rounded-lg space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="font-mono text-4xl text-[#F6F3EC]/60 font-black tracking-tight block">03</span>
                <h3 className="text-xl font-display font-bold">AI Active Qualification</h3>
                <p className="text-xs text-[#F6F3EC]/80 leading-relaxed">
                  The bot utilizes server-side Gemini function calling to gauge visitors' intent, defuse pricing hesitation, 
                  and automatically populate your CRM with high-value leads.
                </p>
              </div>
              <div className="pt-4 border-t border-hairline/10 flex items-center gap-2 text-xs font-mono text-[#F6F3EC]/60">
                <Sparkles className="w-4 h-4" /> AUTONOMOUS FLOW ACTIVE
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 4. Trust / Objection-Handling Section (Sage Accent dominant) */}
      <section id="objections" className="py-24 bg-sage text-[#F6F3EC] px-6 md:px-12 lg:px-16 border-t border-hairline/10 relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Deep Objection-Defusing Text */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-amber font-mono text-xs uppercase tracking-[0.2em] font-bold">TRUST & ACCESSIBILITY</span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif italic text-base leading-tight">
              Pre-empting doubts before they hurt your conversions.
            </h2>
            <p className="text-sm text-[#F6F3EC]/90 leading-relaxed">
              Sales momentum is delicate. If an AI assistant sounds generic or presents security hazards, visitors leave. 
              PulseSell is custom engineered with deep protective features:
            </p>

            <div className="space-y-4 pt-4">
              <div className="flex gap-3 items-start">
                <div className="w-5 h-5 bg-[#FAF9F5]/20 rounded flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 text-base" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-sm">Server-Side Secret Sandboxing</h4>
                  <p className="text-xs text-[#F6F3EC]/70">Your Gemini API credentials are locked safely server-side, never exposed to client assets.</p>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <div className="w-5 h-5 bg-[#FAF9F5]/20 rounded flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 text-base" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-sm">Real-time Form Synchronization</h4>
                  <p className="text-xs text-[#F6F3EC]/70">Collected names, emails, and evaluated user intents are synced with the CRM instantly.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Objection Matrix Showcase */}
          <div className="lg:col-span-7 bg-[#5e774d] p-8 border border-hairline/20 rounded-xl space-y-6 shadow-lg">
            <h3 className="text-lg font-display font-bold tracking-tight">Active Objection Resolution Matrix</h3>
            <p className="text-xs text-[#F6F3EC]/70">Our system matches user hesitation with calibrated strategic responses:</p>

            <div className="space-y-4">
              
              {/* Objection Row 1 */}
              <div className="p-4 bg-[#FAF9F5]/10 rounded border border-hairline/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber font-bold uppercase tracking-wider">OBJECTION 01: Pricing Complexity</span>
                  <span className="text-[10px] font-mono bg-[#FAF9F5]/20 px-2 py-0.5 rounded">RESOLVED</span>
                </div>
                <p className="text-xs text-[#F6F3EC]/90 leading-relaxed">
                  "Is there an ongoing subscription?" → We provide precise architectural diagrams detailing how the serverless endpoint works at $0 recurring host fees.
                </p>
              </div>

              {/* Objection Row 2 */}
              <div className="p-4 bg-[#FAF9F5]/10 rounded border border-hairline/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber font-bold uppercase tracking-wider">OBJECTION 02: Performance Impact</span>
                  <span className="text-[10px] font-mono bg-[#FAF9F5]/20 px-2 py-0.5 rounded">RESOLVED</span>
                </div>
                <p className="text-xs text-[#F6F3EC]/90 leading-relaxed">
                  "Will it slow down our page load?" → The 1.5KB asynchronous snippet loads separately from main content, completely bypassing render-blocking pathways.
                </p>
              </div>

              {/* Objection Row 3 */}
              <div className="p-4 bg-[#FAF9F5]/10 rounded border border-hairline/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber font-bold uppercase tracking-wider">OBJECTION 03: Hallucinations</span>
                  <span className="text-[10px] font-mono bg-[#FAF9F5]/20 px-2 py-0.5 rounded">RESOLVED</span>
                </div>
                <p className="text-xs text-[#F6F3EC]/90 leading-relaxed">
                  "What if the AI invents fake discounts?" → Using Gemini's advanced system parameters, we strictly lock parameters to your provided guidelines and documentation.
                </p>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 5. Interactive Demo Leads Station (Zero-Cost CRM persistence test box) */}
      <section id="leads-hub" className="py-24 bg-base text-ink px-6 md:px-12 lg:px-16 border-t border-hairline relative">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-3">
            <span className="text-amber font-mono text-xs uppercase tracking-[0.2em] font-bold">DEMO STORAGE STATION</span>
            <h2 className="text-3xl md:text-4xl font-serif italic text-ink">Simulate Lead Capture Storage</h2>
            <p className="text-sm text-ink/70 max-w-[600px] mx-auto leading-relaxed">
              In later phases, submitting this form will stream data to Google Sheets API / Firebase CRM securely. 
              Test the custom visual layout of the capture mechanism below:
            </p>
          </div>

          <div className="bg-[#FAF9F5] border border-hairline rounded-xl p-8 max-w-lg mx-auto shadow-md">
            {leadSubmitted ? (
              <div className="space-y-4 py-8 animate-fadeIn">
                <div className="w-12 h-12 bg-sage/20 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 text-sage" />
                </div>
                <h3 className="text-lg font-display font-bold text-forest">Simulation Successful</h3>
                <p className="text-xs text-ink/70">
                  We captured your lead trial profile. Real CRM storage will execute seamlessly once phase integrations are bound.
                </p>
                <button 
                  onClick={() => { setLeadSubmitted(false); setLeadName(""); setLeadEmail(""); }}
                  className="px-4 py-2 bg-amber text-base text-[11px] font-bold uppercase tracking-wider rounded-sm hover:bg-amber/90 transition-colors"
                >
                  Reset Form
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); setLeadSubmitted(true); }} className="space-y-4">
                <div className="space-y-1 text-left">
                  <label htmlFor="lead-name" className="text-[10px] font-mono uppercase tracking-wider text-ink/60 block font-bold">Your Name</label>
                  <input 
                    id="lead-name"
                    type="text" 
                    required
                    placeholder="Enter your name..."
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    className="w-full bg-base border border-hairline rounded px-4 py-3 text-xs focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber outline-none"
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label htmlFor="lead-email" className="text-[10px] font-mono uppercase tracking-wider text-ink/60 block font-bold">Your Email Address</label>
                  <input 
                    id="lead-email"
                    type="email" 
                    required
                    placeholder="Enter your email address..."
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="w-full bg-base border border-hairline rounded px-4 py-3 text-xs focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber outline-none"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-3.5 bg-amber text-base text-xs font-bold uppercase tracking-widest hover:bg-amber/90 transition-all shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber rounded-sm mt-2"
                >
                  Test Intent Capture Trigger
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 6. Footer / Metric Hub */}
      <footer className="bg-base border-t border-hairline px-6 md:px-12 lg:px-16 py-12 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex flex-wrap gap-8 lg:gap-12">
          <div>
            <span className="block font-mono text-[10px] opacity-40 uppercase tracking-tighter">Conversion Lift</span>
            <span className="text-[#14342B] font-bold text-2xl font-display leading-tight">+24.8%</span>
          </div>
          <div>
            <span className="block font-mono text-[10px] opacity-40 uppercase tracking-tighter">Response Time</span>
            <span className="text-[#14342B] font-bold text-2xl font-mono leading-tight">0.4s</span>
          </div>
          <div>
            <span className="block font-mono text-[10px] opacity-40 uppercase tracking-tighter">Server Overhead</span>
            <span className="text-sage font-bold text-2xl uppercase tracking-wider font-display leading-tight">$0.00</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-40 text-center sm:text-right">
            Stack: Gemini + Render + Sheets CRM
          </span>
          <div className="flex -space-x-2">
            <div className="w-8 h-8 rounded-full border-2 border-base bg-hairline shadow-sm" title="Sheets Database"></div>
            <div className="w-8 h-8 rounded-full border-2 border-base bg-forest shadow-sm" title="Serverless Backplane"></div>
            <div className="w-8 h-8 rounded-full border-2 border-base bg-sage shadow-sm" title="Gemini LLM engine"></div>
          </div>
        </div>
      </footer>


      {/* ==================================================================== */}
      {/* 7. Floating Chat Widget Shell (Required by Phase 1 specification) */}
      {/* ==================================================================== */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        
        {/* Floating Chat Drawer/Bubble */}
        {isChatOpen ? (
          <div className="w-[360px] md:w-[380px] h-[500px] bg-base shadow-[0_20px_50px_rgba(20,52,43,0.25)] border border-hairline rounded-2xl overflow-hidden flex flex-col relative animate-slideUp">
            
            {/* Widget Header */}
            <div className="h-[64px] bg-forest px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-2.5 h-2.5 rounded-full bg-sage"></div>
                  <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-sage animate-ping opacity-75"></div>
                </div>
                <div>
                  <span className="text-base text-xs font-bold uppercase tracking-widest font-display block">Pulse Assistant</span>
                  <span className="text-sage text-[9px] font-mono uppercase tracking-wider font-bold">FlowZint 2026</span>
                </div>
              </div>
              <button 
                onClick={() => setIsChatOpen(false)}
                className="p-1.5 hover:bg-base/10 rounded text-base/80 hover:text-base transition-colors focus:outline-none focus:ring-1 focus:ring-amber"
                aria-label="Close chat assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat Viewport with Live Conversation */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF9F5]">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex flex-col ${msg.sender === 'visitor' ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div className={`p-3 text-[13px] leading-relaxed max-w-[85%] ${
                    msg.sender === 'visitor' 
                      ? 'bg-forest text-[#F6F3EC] rounded-t-xl rounded-bl-xl shadow-sm' 
                      : 'bg-hairline/25 text-ink rounded-t-xl rounded-br-xl border border-hairline/10'
                  }`}>
                    {msg.badge && (
                      <span className="inline-block font-mono text-[9px] uppercase font-bold tracking-wider mb-1 px-1.5 py-0.5 rounded bg-amber/10 text-amber border border-amber/20">
                        {msg.badge}
                      </span>
                    )}
                    {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}

                    {/* Rendering Function Calls if any */}
                    {msg.functionCalls && msg.functionCalls.map((fc, idx) => {
                      if (fc.name === 'recommend_product') {
                        const prodId = fc.args.product_id;
                        const reason = fc.args.reason;
                        const product = PRODUCTS.find(p => p.id === prodId) || {
                          id: prodId,
                          name: prodId.replace('-', ' ').toUpperCase(),
                          price: "Custom",
                          desc: "Product details unavailable."
                        };
                        return (
                          <div key={idx} className="mt-3 p-4 bg-base text-ink border-l-4 border-amber rounded-r shadow-sm space-y-2">
                            <div className="flex items-center gap-2">
                              <Award className="w-4 h-4 text-amber shrink-0" />
                              <span className="text-xs font-mono font-black text-amber uppercase tracking-widest">Recommended Plan</span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-bold text-sm text-forest">{product.name}</h4>
                                <span className="font-mono text-xs font-black text-amber">{product.price}</span>
                              </div>
                              <p className="text-[11px] text-ink/70 leading-relaxed">{product.desc}</p>
                            </div>
                            <div className="bg-amber/5 p-2 rounded border border-amber/10 text-[11px] italic text-ink/80">
                              <span className="font-bold font-mono text-[9px] block text-amber not-italic tracking-wider uppercase mb-0.5">Why this fits:</span>
                              {reason}
                            </div>
                          </div>
                        );
                      }

                      if (fc.name === 'qualify_lead') {
                        const { interest, budget_range, urgency } = fc.args;
                        return (
                          <div key={idx} className="mt-3 p-4 bg-base text-ink border-l-4 border-sage rounded-r shadow-sm space-y-2">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-sage shrink-0" />
                              <span className="text-xs font-mono font-black text-sage uppercase tracking-widest">Visitor Qualified</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="bg-[#FAF9F5] p-2 border border-hairline rounded">
                                <span className="block text-[8px] font-mono text-ink/50 uppercase">Interest</span>
                                <span className="text-[10px] font-bold text-forest uppercase">{interest || "Unknown"}</span>
                              </div>
                              <div className="bg-[#FAF9F5] p-2 border border-hairline rounded">
                                <span className="block text-[8px] font-mono text-ink/50 uppercase">Budget</span>
                                <span className="text-[10px] font-bold text-forest uppercase">{budget_range || "Unknown"}</span>
                              </div>
                              <div className="bg-[#FAF9F5] p-2 border border-hairline rounded">
                                <span className="block text-[8px] font-mono text-ink/50 uppercase">Urgency</span>
                                <span className="text-[10px] font-bold text-forest uppercase">{urgency || "Unknown"}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (fc.name === 'handle_objection') {
                        const { objection_type, response_strategy } = fc.args;
                        return (
                          <div key={idx} className="mt-3 p-4 bg-base text-ink border-l-4 border-sage rounded-r shadow-sm space-y-2">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4 text-sage shrink-0" />
                              <span className="text-xs font-mono font-black text-sage uppercase tracking-widest">Objection Managed</span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-mono bg-sage/10 text-sage border border-sage/20 px-1.5 py-0.5 rounded font-bold uppercase">{objection_type}</span>
                              </div>
                              <p className="text-[11px] text-ink/70 leading-relaxed italic">
                                "{response_strategy}"
                              </p>
                            </div>
                          </div>
                        );
                      }

                      if (fc.name === 'capture_lead') {
                        const { name, email, intent_summary } = fc.args;
                        return (
                          <div key={idx} className="mt-3 p-4 bg-[#FAF9F5] text-ink border border-sage/30 rounded shadow-sm space-y-2">
                            <div className="flex items-center gap-2 text-sage">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span className="text-xs font-mono font-black uppercase tracking-widest">Lead Captured Successfully</span>
                            </div>
                            <div className="space-y-1 text-[11px] text-ink/80">
                              {name && (
                                <div className="flex items-center gap-1">
                                  <User className="w-3.5 h-3.5 opacity-60" />
                                  <span><strong>Name:</strong> {name}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-1">
                                <Mail className="w-3.5 h-3.5 opacity-60" />
                                <span><strong>Email:</strong> {email}</span>
                              </div>
                              <div className="bg-sage/5 p-2 rounded border border-sage/10 mt-1">
                                <span className="block font-mono text-[8px] uppercase tracking-wider text-sage font-bold">Intent Profile</span>
                                {intent_summary}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (fc.name === 'escalate_to_human') {
                        const { reason } = fc.args;
                        return (
                          <div key={idx} className="mt-3 p-4 bg-amber/5 text-ink border-l-4 border-amber rounded-r shadow-sm space-y-2">
                            <div className="flex items-center gap-2 text-amber">
                              <ShieldAlert className="w-4 h-4 shrink-0" />
                              <span className="text-xs font-mono font-black uppercase tracking-widest">Human Escalation Triggered</span>
                            </div>
                            <p className="text-[11px] text-ink/80 leading-relaxed">
                              <strong>Reason:</strong> {reason}
                            </p>
                            <span className="block text-[9px] font-mono text-amber/80 uppercase">Routing to active support queue...</span>
                          </div>
                        );
                      }

                      return null;
                    })}
                  </div>
                  <span className="font-mono text-[8px] opacity-40 uppercase px-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              {/* Real-time active typing indicator */}
              {isTyping && (
                <div className="flex flex-col items-start space-y-1">
                  <div className="bg-hairline/25 text-ink px-4 py-3 rounded-t-xl rounded-br-xl border border-hairline/10 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                    <span className="text-[10px] font-mono italic opacity-60">Pulse is formulating strategy...</span>
                  </div>
                </div>
              )}

              {/* API Connection / Keys Warning */}
              {apiError && (
                <div className="p-3 bg-amber/5 border border-amber/30 text-ink rounded-lg text-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-amber font-bold font-mono text-[10px] uppercase">
                    <ShieldAlert className="w-4 h-4" /> Connection Incident
                  </div>
                  <p className="text-xs opacity-80 leading-relaxed">{apiError}</p>
                  <p className="text-[9px] opacity-60 italic">Please configure your GEMINI_API_KEY inside the Secrets Panel.</p>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Quick Helper Chip Suggestion Bar */}
            <div className="px-4 py-2 bg-[#FAF9F5] border-t border-hairline/60 flex gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
              <button 
                onClick={() => handleChipClick("Can you recommend a plan for my growing business?")}
                className="px-2.5 py-1 bg-base border border-hairline hover:border-amber text-ink text-[10px] font-medium transition-all rounded-full hover:bg-white cursor-pointer shrink-0"
              >
                🔍 Recommend Plan
              </button>
              <button 
                onClick={() => handleChipClick("Is this going to charge me expensive database subscription fees?")}
                className="px-2.5 py-1 bg-base border border-hairline hover:border-amber text-ink text-[10px] font-medium transition-all rounded-full hover:bg-white cursor-pointer shrink-0"
              >
                💸 Price Objection
              </button>
              <button 
                onClick={() => handleChipClick("I am ready to sign up! My name is Alice, email is alice@example.com.")}
                className="px-2.5 py-1 bg-base border border-hairline hover:border-amber text-ink text-[10px] font-medium transition-all rounded-full hover:bg-white cursor-pointer shrink-0"
              >
                📩 Register Contact
              </button>
            </div>

            {/* Active Live Input Block */}
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
              className="p-4 border-t border-hairline bg-base space-y-1.5"
            >
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message or trigger an objection..." 
                  className="flex-1 bg-[#FAF9F5] border border-hairline rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber outline-none"
                />
                <button 
                  type="submit"
                  className="bg-amber hover:bg-amber/90 text-[#FAF9F5] text-xs font-bold px-3.5 py-2 rounded transition-colors flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <span className="text-[9px] font-mono text-center block text-ink/40 uppercase font-bold">Pulse AI Engine Live via Gemini</span>
            </form>

          </div>
        ) : (
          /* Floating Action Button Trigger with signature pulsing indicator */
          <button 
            onClick={handleOpenChat}
            className="w-14 h-14 bg-amber text-base rounded-full flex items-center justify-center shadow-2xl hover:bg-amber/90 transition-all hover:scale-105 relative cursor-pointer group focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber"
            aria-label="Open Pulse Assistant"
          >
            {hasNewMessageNotification && (
              <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-forest text-base rounded-full flex items-center justify-center text-[9px] font-bold animate-bounce shadow-md">
                1
              </span>
            )}
            <MessageSquare className="w-6 h-6 transition-transform group-hover:rotate-6" />
          </button>
        )}

      </div>

      {/* 8. Internal Operator Debug Panel */}
      <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start font-mono">
        {isDebugOpen ? (
          <div className="w-[360px] md:w-[420px] h-[450px] bg-[#1a1d15] text-[#FAF9F5] shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-[#6E8B5A]/30 rounded-2xl overflow-hidden flex flex-col relative animate-slideUp">
            
            {/* Header */}
            <div className="h-[64px] bg-[#252a1e] px-4 flex items-center justify-between border-b border-[#6E8B5A]/20">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-5 h-5 text-amber animate-pulse" />
                <div>
                  <span className="text-xs font-bold font-mono tracking-widest uppercase block text-amber">PulseSell CRM Portal</span>
                  <span className="text-[9px] font-mono text-sage font-bold uppercase block mt-0.5">INTERNAL OPERATOR DIAGNOSTICS</span>
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDebugOpen(false);
                }}
                className="relative z-50 px-2.5 py-1.5 bg-amber/10 hover:bg-amber/20 border border-amber/30 rounded-lg text-amber hover:text-[#FAF9F5] transition-all focus:outline-none cursor-pointer flex items-center gap-1.5 font-bold font-mono text-[10px] tracking-wider"
                aria-label="Close operator panel"
              >
                <X className="w-3.5 h-3.5 text-amber" />
                <span>CLOSE</span>
              </button>
            </div>

            {/* Diagnostic Monitor Body */}
            <div className="p-5 flex-1 overflow-y-auto space-y-6 scrollbar-none text-xs">
              
              {/* Lead Scoring Station */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-sage tracking-wider">01 // Lead Scoring Matrix</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                    latestLeadScore.tag === 'hot' ? 'bg-[#E08A1E] text-[#FAF9F5] animate-pulse' :
                    latestLeadScore.tag === 'warm' ? 'bg-amber text-[#FAF9F5]' :
                    'bg-[#2c3325] text-sage'
                  }`}>
                    {latestLeadScore.tag} lead
                  </span>
                </div>

                <div className="bg-[#21261a] p-4 border border-[#6E8B5A]/20 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sage text-[10px]">CURRENT LEAD SCORE:</span>
                    <span className="text-base font-bold text-amber">{latestLeadScore.score} / 100</span>
                  </div>
                  
                  {/* Visual Progress Bar */}
                  <div className="w-full bg-[#151811] h-2 rounded overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 rounded ${
                        latestLeadScore.tag === 'hot' ? 'bg-[#E08A1E]' :
                        latestLeadScore.tag === 'warm' ? 'bg-amber' :
                        'bg-[#6E8B5A]'
                      }`}
                      style={{ width: `${latestLeadScore.score}%` }}
                    ></div>
                  </div>
                  
                  <p className="text-[10px] text-sage/70 italic leading-relaxed">
                    *Score scales dynamically based on email captures, product fits, objection defusions, and dialogue engagement logs.
                  </p>
                </div>
              </div>

              {/* CRM Intent Signals */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold text-sage tracking-wider block">02 // Active Intent Signals</span>
                <div className="space-y-1.5">
                  {[
                    "Contact Info Provided",
                    "Pricing Query Received",
                    "Competitor Assessment",
                    "High-Urgency Purchase Signals",
                    "Large-scale Enterprise Need",
                    "Deep Active Conversation",
                    "Lead Captured via Form",
                    "Product Recommendation Match",
                    "Qualification Flow Completed",
                    "Objection Logged & Handled",
                    "Manual Escalation Triggered"
                  ].map((sig, sidx) => {
                    const isActive = latestLeadScore.signals.includes(sig);
                    return (
                      <div 
                        key={sidx} 
                        className={`p-2.5 rounded border flex items-center justify-between transition-colors ${
                          isActive 
                            ? 'bg-[#21261a]/60 border-[#6E8B5A]/40 text-[#FAF9F5]' 
                            : 'bg-[#151811]/30 border-white/5 text-white/30'
                        }`}
                      >
                        <span className="text-[10px] font-sans">{sig}</span>
                        {isActive ? (
                          <span className="text-[10px] text-amber font-bold">● ACTIVE</span>
                        ) : (
                          <span className="text-[9px] opacity-40">AWAITING</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Qualifying questions progress */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold text-sage tracking-wider block">03 // Qualifying Questions Status</span>
                <div className="p-3.5 bg-[#21261a] border border-[#6E8B5A]/20 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span>Questions Addressed:</span>
                    <span className="font-bold text-amber">
                      {messages.filter(m => m.sender === 'bot' && (m.text.includes('?') || m.text.toLowerCase().includes('how') || m.text.toLowerCase().includes('what') || m.text.toLowerCase().includes('where') || m.text.toLowerCase().includes('budget') || m.text.toLowerCase().includes('volume'))).length} Asked
                    </span>
                  </div>
                  <p className="text-[10px] text-sage/60 leading-relaxed font-sans">
                    The AI is instructed to ask 2-3 qualifying questions about lead volume, budgets, integrations, or channels before running recommendations.
                  </p>
                </div>
              </div>

              {/* Objection matrix details */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold text-sage tracking-wider block">04 // Objection Resolution Registry</span>
                <div className="space-y-2 bg-[#151811] p-3 border border-[#6E8B5A]/20 rounded-lg text-[10px] leading-relaxed text-sage/80 font-sans">
                  <div className="flex flex-col gap-1 border-b border-white/5 pb-2">
                    <span className="text-amber uppercase font-bold font-mono">price_pushback:</span>
                    <span>Counter Strategy: Serverless zero-cost framing or $19 Starter plan.</span>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-white/5 pb-2 pt-1">
                    <span className="text-amber uppercase font-bold font-mono">let_me_think_about_it:</span>
                    <span>Counter Strategy: Urgency & Scarcity. Promos ending or booking slot limits.</span>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-white/5 pb-2 pt-1">
                    <span className="text-amber uppercase font-bold font-mono">competitor_comparison:</span>
                    <span>Counter Strategy: Social Proof & massive per-lead savings over Intercom/Drift.</span>
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <span className="text-amber uppercase font-bold font-mono">setup_complexity:</span>
                    <span>Counter Strategy: Reassurance (5-min copy-paste) or turnkey setup service.</span>
                  </div>
                </div>
              </div>

              {/* Real Product Database JSON Structure */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold text-sage tracking-wider block">05 // Product Catalog Database (10 Products)</span>
                <div className="p-3 bg-[#151811] border border-[#6E8B5A]/20 rounded-lg">
                  <pre className="text-[8px] text-sage/70 overflow-x-auto select-all leading-normal max-h-[160px]">
                    {JSON.stringify(PRODUCTS, null, 2)}
                  </pre>
                  <span className="block text-[8px] text-center text-sage/40 mt-2 uppercase font-bold">
                    Click/Double click to inspect catalog structure
                  </span>
                </div>
              </div>

              {/* Real Captured Leads Database */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-sage tracking-wider block">06 // Captured Leads Database (leads.json)</span>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      fetchCapturedLeads();
                    }}
                    disabled={isFetchingLeads}
                    className="text-[9px] font-mono text-amber hover:underline uppercase font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isFetchingLeads ? "REFRESHING..." : "🔄 REFRESH"}
                  </button>
                </div>

                <div className="bg-[#151811] border border-[#6E8B5A]/20 rounded-lg p-3 space-y-2.5 max-h-[300px] overflow-y-auto scrollbar-none">
                  {capturedLeads.length === 0 ? (
                    <div className="text-center py-6 text-sage/40 text-[10px] font-sans">
                      <p className="mb-1">🌱 No leads logged in database yet.</p>
                      <p className="text-[9px]">Interact with the sales bot to capture a lead dynamically!</p>
                    </div>
                  ) : (
                    capturedLeads.map((lead) => (
                      <div 
                        key={lead.id} 
                        className="p-2.5 bg-[#1F2318] border border-[#6E8B5A]/10 rounded-md space-y-2 font-sans text-[10px]"
                      >
                        {/* Header: Name/Email and Tag */}
                        <div className="flex items-start justify-between gap-2 border-b border-[#6E8B5A]/10 pb-1.5 font-mono">
                          <div className="truncate">
                            <span className="block font-bold text-[#FAF9F5] truncate text-[11px]">
                              {lead.name ? lead.name : "Anonymous Lead"}
                            </span>
                            <span className="text-sage/60 text-[9px] block truncate">
                              {lead.email}
                            </span>
                          </div>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${
                            lead.tag === "hot" ? "bg-[#E08A1E] text-[#FAF9F5]" :
                            lead.tag === "warm" ? "bg-amber text-[#FAF9F5]" :
                            "bg-[#2c3325] text-sage"
                          }`}>
                            {lead.tag} ({lead.score}%)
                          </span>
                        </div>

                        {/* Summary of requirements */}
                        <div className="text-sage/80 leading-relaxed font-sans text-[10px]">
                          <strong>Intent:</strong> "{lead.intent_summary}"
                        </div>

                        {/* Integration Status Footer */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/5 text-[8px] text-sage/40 uppercase font-mono">
                          <span>
                            {new Date(lead.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <div className="flex items-center gap-2">
                            {/* Sheets Sync Status */}
                            {lead.sheetsSynced ? (
                              <span className="text-emerald-500 font-bold">📊 SHEETS SYNCED</span>
                            ) : process.env.GOOGLE_SHEETS_WEBHOOK ? (
                              <span className="text-red-400 font-bold">📊 SHEETS FAIL</span>
                            ) : null}

                            {/* Email notification status */}
                            {lead.notified ? (
                              <span className="text-amber font-bold">📩 EMAIL DISPATCHED</span>
                            ) : lead.notificationError ? (
                              <span className="text-red-400 font-bold" title={lead.notificationError}>
                                📩 EMAIL FAILED
                              </span>
                            ) : (
                              <span className="text-sage/30">📩 LOCAL PREVIEW ONLY</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="h-[40px] bg-[#151811] border-t border-[#6E8B5A]/20 px-4 flex items-center justify-between text-[8px] text-sage/40 uppercase">
              <span>Status: Active Monitor</span>
              <span>Workspace Port: 3000 Ingress</span>
            </div>

          </div>
        ) : (
          /* Pulsing operators trigger badge */
          <button
            onClick={() => setIsDebugOpen(true)}
            className="flex items-center gap-2 px-4 py-3 bg-[#1F2318] hover:bg-ink text-[#F6F3EC] border border-[#6E8B5A]/40 text-xs font-mono font-bold uppercase tracking-wider rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber shrink-0"
          >
            <Cpu className={`w-4 h-4 text-amber ${latestLeadScore.tag === 'hot' ? 'animate-pulse' : ''}`} />
            CRM Operator Panel
            <span className="relative flex h-2 w-2 shrink-0">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                latestLeadScore.tag === 'hot' ? 'bg-[#E08A1E]' : latestLeadScore.tag === 'warm' ? 'bg-amber' : 'bg-sage'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                latestLeadScore.tag === 'hot' ? 'bg-[#E08A1E]' : latestLeadScore.tag === 'warm' ? 'bg-amber' : 'bg-sage'
              }`}></span>
            </span>
          </button>
        )}
      </div>

    </div>
  );
}
