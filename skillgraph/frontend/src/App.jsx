import React, { useState, useEffect, useCallback } from 'react';
import ReactFlow, { MiniMap, Controls, Background, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine 
} from 'recharts';
import { 
  Activity, Play, FileText, CheckCircle, Cpu, Sliders, Inbox, AlertTriangle, ArrowRight, Shield, Award, HelpCircle
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('twin');
  const [profile, setProfile] = useState(null);
  const [careers, setCareers] = useState([]);
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Importer states
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [evidenceType, setEvidenceType] = useState('github_repo');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [ingesting, setIngesting] = useState(false);

  // Sandbox states
  const [sandboxSkills, setSandboxSkills] = useState({});
  const [sandboxReadiness, setSandboxReadiness] = useState(null);

  // Quiz states
  const [quizSkill, setQuizSkill] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState([]);

  // Fetch initial profile and careers
  const fetchData = async () => {
    try {
      const pRes = await fetch('/api/profile');
      const pData = await pRes.json();
      setProfile(pData);
      
      const cRes = await fetch('/api/careers');
      const cData = await cRes.json();
      setCareers(cData);

      const rRes = await fetch('/api/readiness');
      const rData = await rRes.json();
      setReadiness(rData);

      // Prepopulate sandbox with active profile skills
      const initialSandbox = {};
      pData.skills.forEach(s => {
        initialSandbox[s.id] = { proficiency: s.proficiency, confidence: s.confidence };
      });
      setSandboxSkills(initialSandbox);

      const lRes = await fetch('/api/logs');
      const lData = await lRes.json();
      setAuditLogs(lData);
      
      setLoading(false);
    } catch (e) {
      console.error("Fetch Data Error:", e);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update target career
  const handleCareerSelect = async (cid) => {
    setLoading(true);
    await fetch(`/api/select-career/${cid}`, { method: 'POST' });
    await fetchData();
  };

  // Submit Counterfactual Slider values
  const handleSandboxCalculate = async (updatedSkills) => {
    if (!profile) return;
    try {
      const res = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          career_id: profile.target_career_id,
          skills: updatedSkills
        })
      });
      const data = await res.json();
      setSandboxReadiness(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Triggered when a sandbox slider moves
  const handleSliderChange = (skillId, field, val) => {
    const updated = {
      ...sandboxSkills,
      [skillId]: {
        ...sandboxSkills[skillId],
        [field]: val
      }
    };
    setSandboxSkills(updated);
    handleSandboxCalculate(updated);
  };

  // Ingest manual / Github evidence
  const handleIngestEvidence = async (e) => {
    e.preventDefault();
    if (!evidenceTitle || !evidenceText) return;
    setIngesting(true);
    try {
      const res = await fetch('/api/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: evidenceTitle,
          type: evidenceType,
          url: evidenceUrl,
          text: evidenceText
        })
      });
      const data = await res.json();
      setEvidenceTitle('');
      setEvidenceText('');
      setEvidenceUrl('');
      await fetchData();
      alert(`Successfully processed evidence. Ingested ${data.extracted.length} skill signals!`);
    } catch (err) {
      console.error(err);
      alert("Failed to process evidence.");
    } finally {
      setIngesting(false);
    }
  };

  // Start a Quiz
  const handleStartQuiz = async (skillId) => {
    try {
      const res = await fetch(`/api/verify/quiz/${skillId}`);
      if (!res.ok) {
        alert("No quiz bank loaded for this skill yet.");
        return;
      }
      const data = await res.json();
      setQuizQuestions(data);
      setQuizSkill(skillId);
      setQuizAnswers({});
      setQuizResult(null);
      setActiveTab('verify');
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Quiz Answers
  const handleSubmitQuiz = async () => {
    const payload = Object.keys(quizAnswers).map(qText => ({
      q: qText,
      ans: quizAnswers[qText]
    }));
    try {
      const res = await fetch(`/api/verify/quiz/${quizSkill}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setQuizResult(data);
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // React Flow configuration mapping Skills
  const getFlowData = () => {
    if (!profile) return { nodes: [], edges: [] };
    
    const nodes = [];
    const edges = [];
    
    // Position mapping
    const positions = {
      git: { x: 50, y: 150 },
      javascript: { x: 50, y: 300 },
      react: { x: 300, y: 300 },
      python: { x: 50, y: 20 },
      statistics: { x: 300, y: 20 },
      machine_learning: { x: 550, y: 20 },
      mlops: { x: 550, y: 150 },
      sql: { x: 300, y: 150 }
    };
    
    profile.skills.forEach(s => {
      const pos = positions[s.id] || { x: Math.random() * 400, y: Math.random() * 300 };
      
      // Determine border color based on confidence boundary
      // Node background correlates to proficiency
      const hasConfidence = s.confidence > 0.05;
      const hue = s.proficiency >= 70 ? 'border-emerald-500 bg-emerald-950 text-emerald-200' : 
                  s.proficiency >= 40 ? 'border-amber-500 bg-amber-950 text-amber-200' : 
                  'border-slate-700 bg-slate-800 text-slate-400';
      
      nodes.push({
        id: s.id,
        position: pos,
        data: { 
          label: (
            <div className="p-2 text-left">
              <div className="font-semibold text-xs capitalize">{s.name}</div>
              <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400">
                <span>Prof: {s.proficiency}</span>
                <span>Conf: {Math.round(s.confidence * 100)}%</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-1 mt-1 overflow-hidden">
                <div 
                  className="bg-sky-400 h-1" 
                  style={{ width: `${s.proficiency * s.confidence}%` }}
                />
              </div>
            </div>
          )
        },
        className: `border-2 rounded-lg shadow-lg w-40 ${hue}`,
        style: { borderStyle: hasConfidence ? 'solid' : 'dashed' }
      });
      
      if (s.prerequisites) {
        s.prerequisites.forEach(pre => {
          edges.push({
            id: `edge-${pre}-${s.id}`,
            source: pre,
            target: s.id,
            animated: s.proficiency > 0 && s.confidence > 0.2,
            style: { stroke: '#64748b' },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' }
          });
        });
      }
    });
    
    return { nodes, edges };
  };

  const { nodes, edges } = getFlowData();

  if (loading) {
    return (
      <div className="flex h-screen w-screen justify-center items-center bg-slate-950">
        <div className="text-center">
          <Activity className="animate-spin text-sky-400 w-12 h-12 mx-auto mb-4" />
          <h2 className="text-xl text-slate-300 font-medium">Synthesizing Digital Twin...</h2>
        </div>
      </div>
    );
  }

  // Formatting gap data for Recharts Bar Chart
  const getContributionData = () => {
    if (!readiness || !readiness.contributions) return [];
    return Object.keys(readiness.contributions).map(key => ({
      name: key.toUpperCase(),
      penalty: readiness.contributions[key]
    })).sort((a,b) => a.penalty - b.penalty); // Show biggest penalties first
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950 font-sans">
      {/* Header bar */}
      <header className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Cpu className="text-sky-400 w-8 h-8" />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              SkillGraph <span className="text-[10px] font-semibold bg-sky-500/10 text-sky-400 px-2 py-0.5 rounded-full border border-sky-400/20">XAI Platform</span>
            </h1>
            <p className="text-[10px] text-slate-400">Continuous Career Readiness Digital Twin</p>
          </div>
        </div>
        
        {/* Navigation tabs */}
        <nav className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button 
            onClick={() => setActiveTab('twin')}
            className={`flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-md transition-colors ${activeTab === 'twin' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Activity className="w-4 h-4" /> Digital Twin
          </button>
          <button 
            onClick={() => setActiveTab('sandbox')}
            className={`flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-md transition-colors ${activeTab === 'sandbox' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Sliders className="w-4 h-4" /> What-If Sandbox
          </button>
          <button 
            onClick={() => setActiveTab('evidence')}
            className={`flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-md transition-colors ${activeTab === 'evidence' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Inbox className="w-4 h-4" /> Evidence Ledger
          </button>
          <button 
            onClick={() => setActiveTab('verify')}
            className={`flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-md transition-colors ${activeTab === 'verify' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <CheckCircle className="w-4 h-4" /> Verify Arena
          </button>
        </nav>

        {/* Career Goal Config */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Target Career:</span>
          <select 
            value={profile?.target_career_id || ''} 
            onChange={(e) => handleCareerSelect(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-sky-500"
          >
            {careers.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 overflow-hidden">
        
        {/* Tab 1: Digital Twin dashboard */}
        {activeTab === 'twin' && (
          <div className="flex h-full w-full overflow-hidden">
            {/* Left side: React Flow graph representation */}
            <div className="flex-1 h-full relative bg-slate-950 border-r border-slate-800">
              <div className="absolute top-4 left-4 z-10 bg-slate-900/90 backdrop-blur border border-slate-800 p-3 rounded-lg max-w-xs shadow-xl">
                <h3 className="text-xs font-bold text-slate-200 mb-1">Jane Doe's Skill Topology</h3>
                <p className="text-[10px] text-slate-400">Dashed borders signify unverified self-claims or decaying evidence weight. Nodes show demonstrated proficiency discounting by confidence bounds.</p>
              </div>
              <ReactFlow nodes={nodes} edges={edges} fitView>
                <Background color="#1e293b" gap={16} />
                <Controls />
                <MiniMap nodeStrokeColor="#0ea5e9" nodeColor="#1e293b" maskColor="rgba(15, 23, 42, 0.6)" />
              </ReactFlow>
            </div>
            
            {/* Right side: Detailed attribution panel */}
            <div className="w-96 h-full overflow-y-auto bg-slate-900 p-6 flex flex-col gap-6">
              
              {/* Readiness Gauge */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl text-center shadow-md">
                <span className="text-[10px] tracking-widest text-slate-400 font-semibold uppercase">Estimated Career Readiness</span>
                <div className="text-4xl font-extrabold text-sky-400 mt-2">{readiness?.readiness_score || 0}%</div>
                <div className="w-full bg-slate-900 rounded-full h-2 mt-3 overflow-hidden">
                  <div className="bg-gradient-to-r from-red-500 via-amber-500 to-sky-400 h-2" style={{ width: `${readiness?.readiness_score || 0}%` }} />
                </div>
                <p className="text-[10px] text-slate-500 mt-2">Target Profile Match: {readiness?.career_title}</p>
              </div>

              {/* Glass-Box XAI gap contribution bar charts */}
              <div>
                <h3 className="text-xs font-bold text-slate-300 mb-3 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-rose-500" /> Mathematical Gap Penalty (Attribution)
                </h3>
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl shadow-md h-48">
                  {getContributionData().length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getContributionData()} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                        <XAxis type="number" domain={[-100, 0]} hide />
                        <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={9} width={45} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#1e293b', fontSize: 10 }} formatter={(v) => [`${v}%`, 'Ready Penalty']} />
                        <ReferenceLine x={0} stroke="#475569" />
                        <Bar dataKey="penalty" fill="#ef4444" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full justify-center items-center text-slate-500 text-xs">No gaps detected! 100% matched.</div>
                  )}
                </div>
              </div>

              {/* Gemini Counselor Explainability Block */}
              <div className="flex-1">
                <h3 className="text-xs font-bold text-slate-300 mb-3 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-emerald-400" /> Explainable Counsel & Roadmap
                </h3>
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl shadow-md text-[11px] text-slate-300 leading-relaxed max-h-96 overflow-y-auto whitespace-pre-line">
                  {readiness?.explanation}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Sandbox counterfactual simulator */}
        {activeTab === 'sandbox' && (
          <div className="h-full overflow-y-auto bg-slate-950 p-8">
            <div className="max-w-4xl mx-auto flex flex-col gap-6">
              
              <div>
                <h2 className="text-lg font-bold text-white mb-1">What-If Counterfactual Sandbox</h2>
                <p className="text-xs text-slate-400">Simulate changes to your proficiency scores and evidence confidence level to evaluate overall impacts on career readiness prior to committing time to study.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Sliders Panel */}
                <div className="md:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-xl flex flex-col gap-6 shadow-xl">
                  <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-800 pb-3">Adjust Hypothetical Profile</h3>
                  
                  {profile?.skills.map(s => {
                    const sbState = sandboxSkills[s.id] || { proficiency: 0, confidence: 0 };
                    return (
                      <div key={s.id} className="bg-slate-950 border border-slate-800 p-4 rounded-lg flex flex-col gap-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold capitalize text-slate-300">{s.name}</span>
                          <button 
                            onClick={() => handleStartQuiz(s.id)}
                            className="text-[10px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2.5 py-1 rounded hover:bg-sky-500/20"
                          >
                            Close Gap In Verify
                          </button>
                        </div>
                        
                        {/* Slide 1: Proficiency */}
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                            <span>Proficiency</span>
                            <span className="font-mono text-sky-400">{sbState.proficiency}/100</span>
                          </div>
                          <input 
                            type="range" min="0" max="100" 
                            value={sbState.proficiency} 
                            onChange={(e) => handleSliderChange(s.id, 'proficiency', parseInt(e.target.value))}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                          />
                        </div>

                        {/* Slide 2: Confidence */}
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                            <span>Evidence Confidence Weight</span>
                            <span className="font-mono text-emerald-400">{Math.round(sbState.confidence * 100)}%</span>
                          </div>
                          <input 
                            type="range" min="0" max="100" 
                            value={Math.round(sbState.confidence * 100)} 
                            onChange={(e) => handleSliderChange(s.id, 'confidence', parseFloat(e.target.value) / 100)}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Score simulation outcomes */}
                <div className="flex flex-col gap-6">
                  
                  {/* Readiness Difference Gauge */}
                  <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-xl text-center">
                    <h3 className="text-xs font-bold tracking-widest text-slate-400 uppercase">Simulated Readiness Score</h3>
                    <div className="text-6xl font-black text-sky-400 my-4">
                      {sandboxReadiness?.readiness_score ?? readiness?.readiness_score}%
                    </div>
                    
                    {sandboxReadiness && (
                      <div className="flex items-center justify-center gap-2 text-xs">
                        <span>Original: {readiness?.readiness_score}%</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span className={`font-bold ${sandboxReadiness.readiness_score > readiness.readiness_score ? 'text-emerald-400' : 'text-slate-400'}`}>
                          {sandboxReadiness.readiness_score > readiness.readiness_score ? `+${sandboxReadiness.readiness_score - readiness.readiness_score}% Delta` : 'No Delta'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Impact Advisor */}
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-xl text-xs text-slate-300 leading-relaxed">
                    <h4 className="font-bold text-slate-200 mb-2 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-sky-400" /> Sandbox Analysis
                    </h4>
                    <p className="mb-2">Drag the sliders to see how your career readiness reacts to higher proficiency or verified confidence credentials.</p>
                    <p className="font-semibold text-slate-200 border-t border-slate-800 pt-2.5 mt-2">
                      💡 Tip: Notice how raising confidence (moving a dashed skill node to solid) has a massive multiplying effect on readiness!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Evidence Ledger */}
        {activeTab === 'evidence' && (
          <div className="h-full overflow-y-auto bg-slate-950 p-8">
            <div className="max-w-4xl mx-auto flex flex-col gap-8">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Upload Form */}
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-xl">
                  <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-sky-400" /> Submit Capabilities Evidence
                  </h2>
                  <form onSubmit={handleIngestEvidence} className="flex flex-col gap-4">
                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Evidence Title</label>
                      <input 
                        type="text" placeholder="e.g., Real Estate Price Estimator Project"
                        value={evidenceTitle} onChange={(e) => setEvidenceTitle(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded focus:outline-none focus:border-sky-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Source Type</label>
                        <select 
                          value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded focus:outline-none"
                        >
                          <option value="github_repo">GitHub Repository</option>
                          <option value="certificate">Online Certificate</option>
                          <option value="manual">Other Project Documentation</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Resource URL (Optional)</label>
                        <input 
                          type="text" placeholder="https://github.com/..."
                          value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Unstructured Project Description (LLM Parsing Target)</label>
                      <textarea 
                        rows="5" placeholder="Explain what technologies, datasets, queries, or scripts were written..."
                        value={evidenceText} onChange={(e) => setEvidenceText(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs px-3 py-2 rounded focus:outline-none focus:border-sky-500 font-mono"
                        required
                      />
                    </div>

                    <button 
                      type="submit" disabled={ingesting}
                      className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-800 text-slate-950 text-xs font-bold py-2.5 rounded transition-colors flex items-center justify-center gap-1"
                    >
                      {ingesting ? 'Analyzing skills...' : 'Extract & Sync to Digital Twin'}
                    </button>
                  </form>
                </div>

                {/* Connected Evidence List */}
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-xl flex flex-col">
                  <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-400" /> Active Evidence Log
                  </h2>
                  <div className="flex-1 overflow-y-auto max-h-96 pr-2 flex flex-col gap-3">
                    {profile?.evidence && profile.evidence.length > 0 ? (
                      profile.evidence.map(ev => (
                        <div key={ev.id} className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs">
                          <div className="flex justify-between items-center font-bold text-slate-200 mb-1">
                            <span>{ev.title}</span>
                            <span className="text-[9px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full uppercase">{ev.type.replace('_',' ')}</span>
                          </div>
                          {ev.url && <p className="text-[10px] text-sky-400 mb-2 truncate">{ev.url}</p>}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {ev.skills.map((s, idx) => (
                              <span key={idx} className="text-[9px] bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded">
                                {s.skill_id.toUpperCase()} (P:{s.proficiency} / W:{s.weight})
                              </span>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex h-48 justify-center items-center text-slate-500 text-xs">No evidence files linked yet.</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Responsible AI Audit Logs */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-xl">
                <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-1.5">
                  <Shield className="w-4.5 h-4.5 text-sky-400" /> System Action & Audit Logs (Human-in-the-Loop accountability)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[10px] text-slate-400">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-200">
                        <th className="py-2.5">Timestamp</th>
                        <th className="py-2.5">Actor</th>
                        <th className="py-2.5">Action</th>
                        <th className="py-2.5">Skill</th>
                        <th className="py-2.5">State Delta</th>
                        <th className="py-2.5">Audit Justification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      {auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-900/40">
                          <td className="py-2.5 text-[9px] text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                          <td className="py-2.5">{log.actor}</td>
                          <td className="py-2.5 font-bold">{log.action}</td>
                          <td className="py-2.5 text-sky-400 capitalize">{log.target_skill}</td>
                          <td className="py-2.5">
                            {log.previous_state ? (
                              <span>
                                P:{log.previous_state.proficiency} C:{Math.round(log.previous_state.confidence*100)}% 
                                <ArrowRight className="inline w-2.5 h-2.5 mx-1" />
                                P:{log.new_state.proficiency} C:{Math.round(log.new_state.confidence*100)}%
                              </span>
                            ) : (
                              <span>Created (P:{log.new_state.proficiency} C:{Math.round(log.new_state.confidence*100)}%)</span>
                            )}
                          </td>
                          <td className="py-2.5 text-slate-300 italic text-[9px]">{log.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Tab 4: Verify Arena */}
        {activeTab === 'verify' && (
          <div className="h-full overflow-y-auto bg-slate-950 p-8">
            <div className="max-w-2xl mx-auto">
              
              {!quizSkill ? (
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl shadow-xl text-center">
                  <Award className="w-12 h-12 text-sky-400 mx-auto mb-4" />
                  <h2 className="text-lg font-bold text-white mb-2">Skill Verification Arena</h2>
                  <p className="text-xs text-slate-400 mb-6">Select any key career skill node to take a micro-assessment and verify your proficiency score. Passing increases your evidence confidence factor to 100%.</p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {profile?.skills.map(s => (
                      <button 
                        key={s.id} 
                        onClick={() => handleStartQuiz(s.id)}
                        className="bg-slate-950 border border-slate-800 p-4 rounded-lg hover:border-sky-500 transition-colors flex justify-between items-center text-xs"
                      >
                        <span className="capitalize font-bold text-slate-300">{s.name}</span>
                        <span className="text-[10px] text-sky-400">Take Assessment &rarr;</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-xl">
                  
                  {/* Active Quiz View */}
                  {!quizResult ? (
                    <div>
                      <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                        <h2 className="text-base font-bold text-white uppercase tracking-wider">Verifying Skill: {quizSkill}</h2>
                        <button 
                          onClick={() => setQuizSkill(null)}
                          className="text-xs text-slate-500 hover:text-slate-300"
                        >
                          Cancel Quiz
                        </button>
                      </div>

                      <div className="flex flex-col gap-6">
                        {quizQuestions.map((q, idx) => (
                          <div key={idx} className="bg-slate-950 border border-slate-800 p-4 rounded-lg flex flex-col gap-3">
                            <span className="text-xs font-medium text-slate-200 font-mono">{idx + 1}. {q.q}</span>
                            <div className="grid grid-cols-2 gap-2 mt-1">
                              {q.options.map((opt, oIdx) => (
                                <button 
                                  key={oIdx} 
                                  onClick={() => setQuizAnswers({ ...quizAnswers, [q.q]: opt })}
                                  className={`text-left text-xs p-2.5 rounded border transition-colors ${quizAnswers[q.q] === opt ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      <button 
                        onClick={handleSubmitQuiz}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded text-xs mt-6 transition-colors"
                      >
                        Submit Answers
                      </button>
                    </div>
                  ) : (
                    /* Quiz Results Card */
                    <div className="text-center py-6">
                      <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                      <h2 className="text-xl font-bold text-white">Quiz Evaluation Completed</h2>
                      <div className="text-3xl font-extrabold text-sky-400 mt-2 mb-4">
                        Score: {quizResult.score_percentage}%
                      </div>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto mb-6">
                        Answered {quizResult.correct} out of {quizResult.total} questions correctly. 
                        Your skill profile has been updated automatically.
                      </p>

                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg max-w-md mx-auto mb-6 text-xs text-left grid grid-cols-2 gap-4">
                        <div>
                          <span className="block text-[10px] text-slate-500 font-mono">NEW PROFICIENCY</span>
                          <span className="font-bold text-slate-200 text-sm">{quizResult.new_proficiency}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-slate-500 font-mono">NEW CONFIDENCE</span>
                          <span className="font-bold text-emerald-400 text-sm">{Math.round(quizResult.new_confidence * 100)}%</span>
                        </div>
                      </div>

                      <button 
                        onClick={() => setQuizSkill(null)}
                        className="bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold px-6 py-2 rounded text-xs transition-colors"
                      >
                        Return to Arena
                      </button>
                    </div>
                  )}

                </div>
              )}

            </div>
          </div>
        )}

      </main>
    </div>
  );
}
