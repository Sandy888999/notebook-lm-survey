import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp, query } from 'firebase/firestore';
import { 
  Star, Cpu, MessageSquare, Send, ChevronRight, ChevronLeft, CheckCircle2, 
  LayoutDashboard, Download, Users, Video, Map, Briefcase, HelpCircle, FileText,
  Check, Lightbulb, BarChart3, Settings, Square, CheckSquare, AlertCircle, PlusCircle
} from 'lucide-react';

// --- Firebase 初始化 ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'notebook-lm-v5-dynamic';

export default function App() {
  const [user, setUser] = useState(null);
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [view, setView] = useState('survey');
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // --- 表單狀態集 (取消預設值) ---
  const [formData, setFormData] = useState({
    overall: 0,
    instructor: 0,
    // Step 2 改為複選陣列
    selected_features: [],
    work_scenarios: [],
    work_scenarios_other: '', // 新增 Step 3 其他輸入
    takeaway: '',
    // 工作應用計畫
    work_plan_options: [],
    work_plan_other: '',
    // 未來希望學習
    future_learn_options: [],
    future_learn_other: '',
    course_suggest: ''
  });

  // --- 選項定義 ---
  const FEATURE_LIST = [
    { id: 'f_source', label: '文獻分析 (PDF/網頁匯入)', icon: <FileText className="text-blue-500" size={18}/> },
    { id: 'f_video', label: 'YouTube 內容解析與摘要', icon: <Video className="text-purple-500" size={18}/> },
    { id: 'f_mindmap', label: '結構化筆記轉化', icon: <Map className="text-emerald-500" size={18}/> },
    { id: 'f_audio', label: 'Audio Overview 音訊 Podcast', icon: <Users className="text-pink-500" size={18}/> },
    { id: 'f_summary', label: '自動摘要與筆記指南', icon: <BarChart3 className="text-amber-500" size={18}/> }
  ];

  const SCENARIO_LIST = [
    "市場研究分析", 
    "合約法規審閱", 
    "會議摘要整理", 
    "教學文件產出", 
    "知識庫管理", 
    "影音內容筆記", 
    "行銷文案發想", 
    "跨部門資訊同步",
    "其他"
  ];

  const WORK_PLAN_LIST = [
    "建立個人化知識庫 (PKM)",
    "跨部門文件共享與協作 QA",
    "定期進行競爭對手情報整理",
    "產品說明書/合約智慧化導讀",
    "影音會議記錄自動化總結",
    "其他"
  ];

  const FUTURE_LEARN_LIST = [
    "進階 Prompt Engineering 技巧",
    "NotebookLM API 與外部系統串接",
    "Podcast 音訊素材生成策略",
    "大數據文獻自動化標籤與分類",
    "企業知識內化流程 (Workflow) 設計",
    "其他"
  ];

  // --- 認證與監聽 ---
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- 頁面切換自動置頂邏輯 ---
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (!user || view !== 'admin') return;
    const q = collection(db, 'artifacts', appId, 'public', 'data', 'responses');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setResponses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => console.error(err));
    return () => unsubscribe();
  }, [user, view]);

  // --- 處理勾選邏輯 ---
  const toggleArrayItem = (field, val) => {
    const current = formData[field];
    const nextValue = current.includes(val) ? current.filter(i => i !== val) : [...current, val];
    setFormData({ ...formData, [field]: nextValue });
    setErrorMsg("");
  };

  // --- 驗證邏輯 ---
  const validateStep = () => {
    setErrorMsg("");
    if (step === 1) {
      if (formData.overall === 0 || formData.instructor === 0) {
        setErrorMsg("必填欄位尚未填寫：請完成星級評分項目。");
        return false;
      }
    } else if (step === 2) {
      if (formData.selected_features.length === 0) {
        setErrorMsg("必填欄位尚未填寫：請至少勾選一項您覺得實用的功能。");
        return false;
      }
    } else if (step === 3) {
      if (formData.work_scenarios.length === 0) {
        setErrorMsg("必填欄位尚未填寫：請至少勾選一個應用領域。");
        return false;
      }
      if (formData.work_scenarios.includes("其他") && formData.work_scenarios_other.trim() === "") {
        setErrorMsg("必填欄位尚未填寫：請說明「其他」應用領域。");
        return false;
      }
    } else if (step === 4) {
      if (formData.takeaway.trim().length < 5) {
        setErrorMsg("必填欄位尚未填寫：請分享您的心得（至少 5 個字）。");
        return false;
      }
      if (formData.work_plan_options.length === 0) {
        setErrorMsg("必填欄位尚未填寫：請勾選工作應用計畫。");
        return false;
      }
      if (formData.work_plan_options.includes("其他") && formData.work_plan_other.trim() === "") {
        setErrorMsg("必填欄位尚未填寫：請說明「其他」應用計畫。");
        return false;
      }
      if (formData.future_learn_options.length === 0) {
        setErrorMsg("必填欄位尚未填寫：請勾選未來希望學習的功能。");
        return false;
      }
      if (formData.future_learn_options.includes("其他") && formData.future_learn_other.trim() === "") {
        setErrorMsg("必填欄位尚未填寫：請說明「其他」學習需求。");
        return false;
      }
    }
    return true;
  };

  const processSubmit = async (e) => {
    e.preventDefault();
    if (!user || !validateStep()) return;
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'responses'), {
        ...formData,
        userId: user.uid,
        timestamp: serverTimestamp()
      });
      setIsSubmitted(true);
    } catch (error) {
      alert("提交失敗，請檢查網路。");
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ["時間", "整體評分", "實用功能", "工作場景", "工作計畫", "未來學習", "收穫"];
    const rows = responses.map(r => [
      r.timestamp?.toDate()?.toLocaleString() || '',
      r.overall,
      `"${(r.selected_features || []).join(', ')}"`,
      `"${(r.work_scenarios || []).join(', ') + (r.work_scenarios_other ? ' - ' + r.work_scenarios_other : '')}"`,
      `"${(r.work_plan_options || []).join(', ') + (r.work_plan_other ? ' - ' + r.work_plan_other : '')}"`,
      `"${(r.future_learn_options || []).join(', ') + (r.future_learn_other ? ' - ' + r.future_learn_other : '')}"`,
      `"${(r.takeaway || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `NotebookLM_Survey_Detailed.csv`;
    link.click();
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 text-center animate-in zoom-in duration-300">
          <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 size={56} />
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-4">回饋成功！</h2>
          <p className="text-slate-500 mb-10 leading-relaxed">您的建議是我們進步的動力，祝您在 NotebookLM 的應用中取得成功。</p>
          <button onClick={() => window.location.reload()} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all">返回首頁</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900 leading-relaxed">
      {/* Navbar */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 h-18 flex justify-between items-center py-4">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-200">
              <Cpu size={24} />
            </div>
            <div>
              <span className="block font-black text-lg leading-tight">NotebookLM 進階問卷</span>
              <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-widest tracking-tighter">Enterprise Masterclass</span>
            </div>
          </div>
          <button 
            onClick={() => setView(view === 'survey' ? 'admin' : 'survey')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
          >
            {view === 'survey' ? <LayoutDashboard size={16} /> : <FileText size={16} />}
            {view === 'survey' ? '講師後台' : '回到問卷'}
          </button>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 mt-10">
        {view === 'survey' ? (
          <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden border border-white">
            <div className="bg-slate-100 h-2">
              <div className="bg-indigo-600 h-full transition-all duration-700" style={{ width: `${(step / 4) * 100}%` }}></div >
            </div>

            <div className="p-8 md:p-14">
              <div className="mb-10">
                <span className="text-indigo-600 font-black text-xs tracking-tighter uppercase">Step {step} of 4</span>
                <h1 className="text-3xl font-black text-slate-900 mt-2">
                  {step === 1 && "基礎體驗評估"}
                  {step === 2 && "功能應用評核"}
                  {step === 3 && "產業應用領域"}
                  {step === 4 && "未來展望與需求"}
                </h1>
                {/* 驗證錯誤提醒 */}
                {errorMsg && (
                  <div className="mt-6 flex items-start gap-3 text-red-600 bg-red-50 p-4 rounded-2xl animate-in fade-in slide-in-from-top-2">
                    <AlertCircle size={20} className="shrink-0 mt-0.5" />
                    <span className="text-sm font-bold leading-tight">{errorMsg}</span>
                  </div>
                )}
              </div>

              {/* Step 1: 基礎體驗評估 */}
              {step === 1 && (
                <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6">
                  {/* 星號必填提醒 */}
                  <p className="text-red-500 text-sm font-bold bg-red-50/50 p-2 rounded-lg inline-block border border-red-100">
                    * 標註星號為必填項目
                  </p>

                  <section>
                    <label className="text-lg font-bold flex items-center gap-2 mb-6">1. 課程內容整體滿意度？<span className="text-red-500">*</span></label>
                    <div className="flex gap-3">
                      {[1, 2, 3, 4, 5].map(v => (
                        <button key={v} type="button" onClick={() => { setFormData({...formData, overall: v}); setErrorMsg(""); }}
                          className={`flex-1 py-5 rounded-2xl border-2 font-black text-xl transition-all ${formData.overall === v ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl scale-105' : 'border-slate-100 text-slate-300 hover:border-indigo-200 hover:text-indigo-400'}`}
                        >{v}</button>
                      ))}
                    </div>
                  </section>
                  <section>
                    <label className="text-lg font-bold flex items-center gap-2 mb-6">2. 講師引導與實作互動？<span className="text-red-500">*</span></label>
                    <div className="flex gap-3">
                      {[1, 2, 3, 4, 5].map(v => (
                        <button key={v} type="button" onClick={() => { setFormData({...formData, instructor: v}); setErrorMsg(""); }}
                          className={`flex-1 py-5 rounded-2xl border-2 font-black text-xl transition-all ${formData.instructor === v ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl scale-105' : 'border-slate-100 text-slate-300 hover:border-indigo-200 hover:text-indigo-400'}`}
                        >{v}</button>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {/* Step 2: 功能應用評核 (改為複選方塊) */}
              {step === 2 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-6">
                  <p className="text-slate-500 text-sm font-bold flex items-center gap-2">
                    請勾選您覺得最有幫助的功能：(可複選)<span className="text-red-500">*</span>
                  </p>
                  <div className="grid grid-cols-1 gap-4">
                    {FEATURE_LIST.map(f => (
                      <div 
                        key={f.id}
                        onClick={() => toggleArrayItem("selected_features", f.label)}
                        className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${formData.selected_features.includes(f.label) ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-bold' : 'border-slate-100 bg-white hover:border-indigo-200 text-slate-600'}`}
                      >
                        <div className={`${formData.selected_features.includes(f.label) ? 'text-indigo-600' : 'text-slate-300'}`}>
                          {formData.selected_features.includes(f.label) ? <CheckSquare size={26} /> : <Square size={26} />}
                        </div>
                        <div className="flex items-center gap-3">
                          {f.icon}
                          <span className="text-base">{f.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: 產業應用領域 (增加其他選項及動態方框) */}
              {step === 3 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-6">
                  <p className="text-slate-500 text-sm font-bold">預計應用領域？(複選)<span className="text-red-500">*</span></p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {SCENARIO_LIST.map(scene => (
                      <div 
                        key={scene}
                        onClick={() => toggleArrayItem("work_scenarios", scene)}
                        className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${formData.work_scenarios.includes(scene) ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 bg-white hover:border-indigo-200'}`}
                      >
                        <div className={`${formData.work_scenarios.includes(scene) ? 'text-indigo-600' : 'text-slate-300'}`}>
                          {formData.work_scenarios.includes(scene) ? <CheckSquare size={24} /> : <Square size={24} />}
                        </div>
                        <span className="text-sm font-black">{scene}</span>
                      </div>
                    ))}
                  </div>
                  {/* 動態顯示其他輸入框 */}
                  {formData.work_scenarios.includes("其他") && (
                    <div className="mt-2 animate-in slide-in-from-top-2 duration-300">
                      <textarea 
                        className="w-full p-4 bg-white rounded-xl border-2 border-indigo-200 focus:border-indigo-500 outline-none shadow-sm transition-all"
                        rows="2" placeholder="請具體說明您的應用領域內容..."
                        value={formData.work_scenarios_other}
                        onChange={(e) => { setFormData({...formData, work_scenarios_other: e.target.value}); setErrorMsg(""); }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: 心得、計畫與未來 */}
              {step === 4 && (
                <div className="space-y-10 animate-in fade-in slide-in-from-right-6">
                  <section>
                    <label className="block text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <Lightbulb className="text-amber-500" size={20}/>
                      課程最有收穫的地方？<span className="text-red-500">*</span>
                    </label>
                    <textarea 
                      className="w-full p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all placeholder:text-slate-300"
                      rows="3" placeholder="請填寫心得，至少 5 個字..."
                      value={formData.takeaway}
                      onChange={(e) => { setFormData({...formData, takeaway: e.target.value}); setErrorMsg(""); }}
                    />
                  </section>

                  <section>
                    <label className="block text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <Briefcase className="text-blue-500" size={20}/>
                      具體的工作應用計畫？(複選)<span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 gap-3 mb-4">
                      {WORK_PLAN_LIST.map(opt => (
                        <div 
                          key={opt}
                          onClick={() => toggleArrayItem("work_plan_options", opt)}
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${formData.work_plan_options.includes(opt) ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold' : 'border-slate-100 bg-white hover:border-blue-200 text-slate-600'}`}
                        >
                          {formData.work_plan_options.includes(opt) ? <CheckSquare size={20} /> : <Square size={20} />}
                          <span className="text-sm">{opt}</span>
                        </div>
                      ))}
                    </div>
                    {formData.work_plan_options.includes("其他") && (
                      <div className="mt-2 animate-in slide-in-from-top-2 duration-300">
                        <textarea 
                          className="w-full p-4 bg-white rounded-xl border-2 border-blue-200 focus:border-blue-500 outline-none shadow-sm transition-all"
                          rows="2" placeholder="請具體說明您的應用計畫內容..."
                          value={formData.work_plan_other}
                          onChange={(e) => { setFormData({...formData, work_plan_other: e.target.value}); setErrorMsg(""); }}
                        />
                      </div>
                    )}
                  </section>

                  <section>
                    <label className="block text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <PlusCircle className="text-emerald-500" size={20}/>
                      未來希望學習的其他功能？(複選)<span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 gap-3 mb-4">
                      {FUTURE_LEARN_LIST.map(opt => (
                        <div 
                          key={opt}
                          onClick={() => toggleArrayItem("future_learn_options", opt)}
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${formData.future_learn_options.includes(opt) ? 'border-emerald-600 bg-emerald-50 text-emerald-700 font-bold' : 'border-slate-100 bg-white hover:border-emerald-200 text-slate-600'}`}
                        >
                          {formData.future_learn_options.includes(opt) ? <CheckSquare size={20} /> : <Square size={20} />}
                          <span className="text-sm">{opt}</span>
                        </div>
                      ))}
                    </div>
                    {formData.future_learn_options.includes("其他") && (
                      <div className="mt-2 animate-in slide-in-from-top-2 duration-300">
                        <textarea 
                          className="w-full p-4 bg-white rounded-xl border-2 border-emerald-200 focus:border-emerald-500 outline-none shadow-sm transition-all"
                          rows="2" placeholder="請具體說明您感興趣的主題或功能..."
                          value={formData.future_learn_other}
                          onChange={(e) => { setFormData({...formData, future_learn_other: e.target.value}); setErrorMsg(""); }}
                        />
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* 按鈕區域 */}
              <div className="mt-16 flex items-center justify-between pt-8 border-t border-slate-100">
                {step > 1 ? (
                  <button type="button" onClick={() => { setStep(step - 1); setErrorMsg(""); }} className="flex items-center text-slate-400 font-bold hover:text-slate-900 transition-colors">
                    <ChevronLeft size={20} /> 上一步
                  </button>
                ) : <div />}

                {step < 4 ? (
                  <button type="button" onClick={(e) => { e.preventDefault(); if (validateStep()) setStep(step + 1); }} className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-indigo-700 transition-all flex items-center gap-2">
                    下一部分 <ChevronRight size={20} />
                  </button>
                ) : (
                  <button type="button" onClick={processSubmit} disabled={loading}
                    className={`bg-green-600 text-white px-12 py-4 rounded-2xl font-black shadow-xl hover:bg-green-700 transition-all flex items-center gap-2 ${loading ? 'opacity-50' : ''}`}
                  >
                    {loading ? '正在提交...' : <><Send size={20} /> 確認提交回饋</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* 管理後台 */
          <div className="animate-in fade-in duration-500 space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <h2 className="text-3xl font-black text-slate-900 leading-tight">教學成效追蹤</h2>
                <p className="text-slate-500 font-medium">即時獲取 {responses.length} 份企業學員洞察</p>
              </div>
              <button onClick={exportCSV} className="bg-slate-900 text-white px-8 py-3 rounded-2xl font-bold hover:bg-black transition-all flex items-center gap-2 shadow-lg">
                <Download size={18} /> 匯出詳細報表 (CSV)
              </button>
            </div>

            <div className="space-y-6">
              {responses.sort((a,b) => b.timestamp - a.timestamp).map(res => (
                <div key={res.id} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-lg transition-all">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex gap-2">
                      <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-xs font-black">整體 {res.overall}</span>
                      <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg text-xs font-black">講師 {res.instructor}</span>
                    </div>
                    <span className="text-[10px] text-slate-300 font-bold">{res.timestamp?.toDate()?.toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="bg-slate-50/50 p-5 rounded-2xl">
                      <p className="font-black text-slate-800 mb-2 border-b border-slate-200 pb-1 flex items-center gap-1"><Briefcase size={14}/> 應用場景</p>
                      <ul className="list-disc list-inside text-slate-600 space-y-1">
                        {(res.work_scenarios || []).map(o => <li key={o}>{o === '其他' ? `其他: ${res.work_scenarios_other}` : o}</li>)}
                      </ul>
                    </div>
                    <div className="bg-slate-50/50 p-5 rounded-2xl">
                      <p className="font-black text-slate-800 mb-2 border-b border-slate-200 pb-1 flex items-center gap-1"><Lightbulb size={14}/> 未來學習</p>
                      <ul className="list-disc list-inside text-slate-600 space-y-1">
                        {(res.future_learn_options || []).map(o => <li key={o}>{o === '其他' ? `其他: ${res.future_learn_other}` : o}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
              {responses.length === 0 && <div className="py-20 text-center text-slate-300 font-black text-xl">目前尚無學員數據</div>}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}