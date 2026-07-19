import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Users, 
  Award, 
  CheckCircle, 
  RefreshCw, 
  ArrowLeft,
  Search,
  Filter,
  Layers,
  ChevronRight,
  Database,
  Mail,
  Check
} from 'lucide-react';

interface Lead {
  id: string;
  name?: string;
  email: string;
  intent_summary: string;
  score: number;
  tag: "hot" | "warm" | "cold";
  timestamp: string;
  notified?: boolean;
  sheetsSynced?: boolean;
}

interface FunnelStats {
  started: number;
  qualified: number;
  recommended: number;
  captured: number;
}

export default function DashboardView() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [funnel, setFunnel] = useState<FunnelStats>({
    started: 0,
    qualified: 0,
    recommended: 0,
    captured: 0
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [tagFilter, setTagFilter] = useState<"all" | "hot" | "warm" | "cold">("all");

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Fetch both endpoints in parallel
      const [leadsRes, analyticsRes] = await Promise.all([
        fetch("/api/leads"),
        fetch("/api/analytics")
      ]);

      if (!leadsRes.ok || !analyticsRes.ok) {
        throw new Error("Failed to load analytics data from server.");
      }

      const leadsData = await leadsRes.json();
      const analyticsData = await analyticsRes.json();

      setLeads(leadsData.leads || []);
      setFunnel(analyticsData);
    } catch (err: any) {
      console.error("[Dashboard] Error loading data:", err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter and search logic
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      (lead.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.intent_summary.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTag = tagFilter === "all" || lead.tag === tagFilter;
    
    return matchesSearch && matchesTag;
  });

  // Calculate percentage of conversion started for visual bars
  const startedCount = funnel.started || 1; // avoid divide by zero
  const rates = {
    started: 100,
    qualified: Math.round((funnel.qualified / startedCount) * 100),
    recommended: Math.round((funnel.recommended / startedCount) * 100),
    captured: Math.round((funnel.captured / startedCount) * 100),
  };

  return (
    <div className="min-h-screen bg-base text-ink font-sans selection:bg-amber selection:text-base">
      
      {/* Upper Navigation Bar */}
      <header className="h-[80px] bg-forest border-b border-hairline/20 px-6 md:px-12 lg:px-16 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber rounded-sm flex items-center justify-center shadow-md">
            <span className="text-base font-black text-lg font-display">P</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#F6F3EC] text-lg font-bold tracking-tight uppercase font-display leading-none">PulseSell</span>
            <span className="text-sage text-[9px] font-mono tracking-widest font-bold uppercase mt-1 leading-none">Ops Center</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <a 
            href="/"
            className="flex items-center gap-2 px-4 py-2 border border-hairline/20 text-[#F6F3EC]/80 text-xs font-semibold uppercase tracking-wider hover:text-amber hover:border-amber transition-all rounded-sm font-display"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Page
          </a>
          <button 
            onClick={fetchData}
            disabled={isLoading}
            className="p-2 bg-hairline/10 hover:bg-hairline/20 text-[#F6F3EC] hover:text-amber transition-all rounded-sm"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-10 space-y-12">
        
        {/* Title & Introduction */}
        <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-hairline pb-6 gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-sage font-mono text-xs uppercase tracking-widest font-bold">
              <span className="w-2 h-2 rounded-full bg-sage animate-pulse"></span>
              Internal Operations Dashboard
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-black italic tracking-tight text-forest">
              Lead Analytics & Funnel Tracking
            </h1>
          </div>
          <p className="text-sm text-ink/70 max-w-md md:text-right">
            Real-time conversion analytics drawn from raw SQLite/leads.json payloads. Monitor high-intent objection-vault bypasses.
          </p>
        </div>

        {error && (
          <div className="p-4 bg-amber/10 border-l-4 border-amber text-ink rounded-r-md text-sm">
            <p className="font-bold">Operational Warning</p>
            <p className="opacity-95">{error}</p>
          </div>
        )}

        {/* SECTION 1: CONVERSION FUNNEL */}
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-forest" />
            <h2 className="text-lg font-bold tracking-tight uppercase font-display text-forest">
              Pipeline Conversion Funnel
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* Step 1: Conversations Started */}
            <div className="bg-[#FAF8F5] border border-hairline p-6 rounded-sm relative overflow-hidden flex flex-col justify-between h-40">
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-ink/50">Step 01 / Entry</span>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-forest">Conversations Started</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-mono font-black text-forest">{funnel.started}</span>
                <span className="text-xs font-mono text-ink/40">sessions</span>
              </div>
              {/* Custom visual horizontal bar */}
              <div className="absolute bottom-0 left-0 w-full h-1.5 bg-hairline/30">
                <div className="h-full bg-forest transition-all duration-1000" style={{ width: `${rates.started}%` }}></div>
              </div>
            </div>

            {/* Step 2: Qualified */}
            <div className="bg-[#FAF8F5] border border-hairline p-6 rounded-sm relative overflow-hidden flex flex-col justify-between h-40">
              <div className="space-y-1">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink/50">Step 02 / Intel</span>
                  <span className="text-xs font-mono font-bold text-sage">%{rates.qualified} rate</span>
                </div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-forest">Qualified Visitors</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-mono font-black text-forest">{funnel.qualified}</span>
                <span className="text-xs font-mono text-ink/40">sessions</span>
              </div>
              {/* Custom visual horizontal bar */}
              <div className="absolute bottom-0 left-0 w-full h-1.5 bg-hairline/30">
                <div className="h-full bg-[#3B7A57] transition-all duration-1000" style={{ width: `${rates.qualified}%` }}></div>
              </div>
            </div>

            {/* Step 3: Recommendation Shown */}
            <div className="bg-[#FAF8F5] border border-hairline p-6 rounded-sm relative overflow-hidden flex flex-col justify-between h-40">
              <div className="space-y-1">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink/50">Step 03 / Pitch</span>
                  <span className="text-xs font-mono font-bold text-sage">%{rates.recommended} rate</span>
                </div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-forest">Pitches Rendered</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-mono font-black text-forest">{funnel.recommended}</span>
                <span className="text-xs font-mono text-ink/40">displays</span>
              </div>
              {/* Custom visual horizontal bar */}
              <div className="absolute bottom-0 left-0 w-full h-1.5 bg-hairline/30">
                <div className="h-full bg-sage transition-all duration-1000" style={{ width: `${rates.recommended}%` }}></div>
              </div>
            </div>

            {/* Step 4: Lead Captured */}
            <div className="bg-[#FAF8F5] border border-hairline p-6 rounded-sm relative overflow-hidden flex flex-col justify-between h-40">
              <div className="space-y-1">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink/50">Step 04 / Capture</span>
                  <span className="text-xs font-mono font-bold text-amber">%{rates.captured} conv</span>
                </div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-forest">CRM Leads Logged</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-mono font-black text-forest">{funnel.captured}</span>
                <span className="text-xs font-mono text-ink/40">captured</span>
              </div>
              {/* Custom visual horizontal bar */}
              <div className="absolute bottom-0 left-0 w-full h-1.5 bg-hairline/30">
                <div className="h-full bg-amber transition-all duration-1000" style={{ width: `${rates.captured}%` }}></div>
              </div>
            </div>

          </div>

          {/* Graphical custom bar-chart overlay to show relative flow sizes */}
          <div className="bg-[#FAF8F5] border border-hairline p-6 rounded-sm space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-widest text-ink/50 block">Flow Conversion Density Visualizer</span>
            <div className="space-y-3">
              
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-ink/80">
                  <span className="font-bold">Conversations Started</span>
                  <span>{funnel.started} ({rates.started}%)</span>
                </div>
                <div className="w-full h-4 bg-hairline/20 rounded-sm overflow-hidden">
                  <div className="h-full bg-forest transition-all duration-1000" style={{ width: `${rates.started}%` }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-ink/80">
                  <span className="font-bold text-[#3B7A57]">Qualified Visitors</span>
                  <span>{funnel.qualified} ({rates.qualified}%)</span>
                </div>
                <div className="w-full h-4 bg-hairline/20 rounded-sm overflow-hidden">
                  <div className="h-full bg-[#3B7A57] transition-all duration-1000" style={{ width: `${rates.qualified}%` }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-ink/80">
                  <span className="font-bold text-sage">Pitches Rendered (Recommendations Shown)</span>
                  <span>{funnel.recommended} ({rates.recommended}%)</span>
                </div>
                <div className="w-full h-4 bg-hairline/20 rounded-sm overflow-hidden">
                  <div className="h-full bg-sage transition-all duration-1000" style={{ width: `${rates.recommended}%` }}></div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-ink/80">
                  <span className="font-bold text-amber">CRM Leads Logged (Captured)</span>
                  <span>{funnel.captured} ({rates.captured}%)</span>
                </div>
                <div className="w-full h-4 bg-hairline/20 rounded-sm overflow-hidden">
                  <div className="h-full bg-amber transition-all duration-1000" style={{ width: `${rates.captured}%` }}></div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* SECTION 2: RECENT LEADS TABLE */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-forest" />
              <h2 className="text-lg font-bold tracking-tight uppercase font-display text-forest">
                Recent Lead Registry ({filteredLeads.length})
              </h2>
            </div>

            {/* Filter and Search Bar controls */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
                <input 
                  type="text" 
                  placeholder="Search lead records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-1.5 bg-[#FAF8F5] border border-hairline focus:border-forest text-xs font-mono rounded-sm outline-none w-56 transition-all"
                />
              </div>

              {/* Tag Filters */}
              <div className="flex bg-[#FAF8F5] border border-hairline p-0.5 rounded-sm">
                {(["all", "hot", "warm", "cold"] as const).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setTagFilter(tag)}
                    className={`px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded-sm transition-all ${
                      tagFilter === tag 
                        ? 'bg-forest text-[#F6F3EC] font-bold' 
                        : 'text-ink/60 hover:text-ink hover:bg-hairline/20'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-[#FAF8F5] border border-hairline rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-hairline/10 text-[10px] font-mono uppercase tracking-wider text-ink/60">
                    <th className="py-4 px-6 font-bold">Timestamp</th>
                    <th className="py-4 px-6 font-bold">Contact Details</th>
                    <th className="py-4 px-6 font-bold">Objection / Intent Summary</th>
                    <th className="py-4 px-6 font-bold text-center">Engagement Score</th>
                    <th className="py-4 px-6 font-bold text-center">Status Tag</th>
                    <th className="py-4 px-6 font-bold text-right">Integrations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredLeads.length > 0 ? (
                    filteredLeads.map((lead) => {
                      // Style lead tag
                      let tagBadgeClass = "";
                      if (lead.tag === "hot") {
                        tagBadgeClass = "bg-[#E08A1E]/10 text-[#E08A1E] border border-[#E08A1E]/20";
                      } else if (lead.tag === "warm") {
                        tagBadgeClass = "bg-sage/10 text-sage border border-sage/20";
                      } else {
                        tagBadgeClass = "bg-ink/5 text-ink/60 border border-hairline";
                      }

                      return (
                        <tr key={lead.id} className="hover:bg-hairline/5 transition-colors text-xs text-ink/80">
                          {/* Timestamp */}
                          <td className="py-4 px-6 font-mono text-ink/60 whitespace-nowrap">
                            {new Date(lead.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })} <br />
                            <span className="text-[10px] text-ink/40">
                              {new Date(lead.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </td>
                          {/* Name / Email */}
                          <td className="py-4 px-6 space-y-0.5">
                            <span className="font-semibold text-forest text-sm block">
                              {lead.name || "Anonymous Prospect"}
                            </span>
                            <span className="font-mono text-[11px] text-ink/60 select-all block">
                              {lead.email}
                            </span>
                          </td>
                          {/* Intent Summary */}
                          <td className="py-4 px-6 max-w-sm">
                            <p className="line-clamp-2 leading-relaxed" title={lead.intent_summary}>
                              {lead.intent_summary}
                            </p>
                          </td>
                          {/* Engagement Score */}
                          <td className="py-4 px-6 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-mono font-bold text-sm text-forest">
                                {lead.score}
                              </span>
                              <div className="w-16 h-1 bg-hairline/30 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full ${
                                    lead.score >= 60 ? 'bg-amber' : lead.score >= 30 ? 'bg-sage' : 'bg-ink/30'
                                  }`} 
                                  style={{ width: `${lead.score}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          {/* Status Tag */}
                          <td className="py-4 px-6 text-center whitespace-nowrap">
                            <span className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest rounded-sm ${tagBadgeClass}`}>
                              {lead.tag}
                            </span>
                          </td>
                          {/* Sync Integrations */}
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {/* Sheets Synced Indicator */}
                              <span 
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-semibold ${
                                  lead.sheetsSynced 
                                    ? 'bg-[#3B7A57]/10 text-[#3B7A57] border border-[#3B7A57]/20' 
                                    : 'bg-amber/10 text-amber border border-amber/20'
                                }`}
                                title={lead.sheetsSynced ? "Synchronized to Google Sheets CRM" : "Google Sheets CRM offline"}
                              >
                                <Database className="w-2.5 h-2.5" />
                                {lead.sheetsSynced ? "SYNCED" : "LOCAL"}
                              </span>

                              {/* Notification Dispatched */}
                              <span 
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-semibold ${
                                  lead.notified 
                                    ? 'bg-[#3B7A57]/10 text-[#3B7A57] border border-[#3B7A57]/20' 
                                    : 'bg-ink/5 text-ink/40 border border-hairline'
                                }`}
                                title={lead.notified ? "Email alert dispatched to sales agent" : "Internal fallback saved"}
                              >
                                <Mail className="w-2.5 h-2.5" />
                                {lead.notified ? "ALERTED" : "SAVED"}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-ink/40 font-mono text-xs">
                        {isLoading ? "Retrieving leads pipeline from secure storage..." : "No leads captured yet matching current filter criteria."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

      </main>

      {/* Operations Footer */}
      <footer className="border-t border-hairline/60 bg-[#FAF8F5] py-8 text-center text-[10px] font-mono tracking-widest text-ink/40 uppercase mt-20">
        PulseSell Ops Terminal // Build v1.0.5 // Secure Serverless Storage
      </footer>

    </div>
  );
}
