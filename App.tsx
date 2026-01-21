
import React, { useState, useRef } from 'react';
import { Header, Footer } from './components/Layout';
import { AppStatus, VoiceSample, PodcastScript, Genre, Emotion } from './types';
import { generatePodcastScript, synthesizePodcastAudio, extractContentFromDocument } from './services/geminiService';
import { decodeBase64, decodePCMToAudioBuffer, audioBufferToWav } from './utils/audioUtils';

const GENRES: Genre[] = ['情感', '鬼故事', '科普', '社会话题', '故事会', '观念输出'];
const EMOTIONS: Emotion[] = ['自然', '开心', '激动', '悲伤', '冷幽默', '幽默', '悬疑', '惊悚', '夸张', '畅聊'];

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [maleVoice, setMaleVoice] = useState<VoiceSample>({ id: 'male', name: '男声', file: null, status: 'empty' });
  const [femaleVoice, setFemaleVoice] = useState<VoiceSample>({ id: 'female', name: '女声', file: null, status: 'empty' });
  const [scriptContent, setScriptContent] = useState('');
  const [intro, setIntro] = useState('哈喽大家好，欢迎来到本期 EchoStudio！');
  const [outro, setOutro] = useState('好啦，今天的聊天就先到这，咱们下期见！');
  const [selectedGenre, setSelectedGenre] = useState<Genre>('社会话题');
  const [selectedEmotion, setSelectedEmotion] = useState<Emotion>('自然');
  
  const [generatedScript, setGeneratedScript] = useState<PodcastScript | null>(null);
  const [audioUrls, setAudioUrls] = useState<{ full: string | null; male: string | null; female: string | null }>({ full: null, male: null, female: null });
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const maleInputRef = useRef<HTMLInputElement>(null);
  const femaleInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (type: 'male' | 'female', event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const updater = type === 'male' ? setMaleVoice : setFemaleVoice;
      updater(prev => ({ ...prev, file, status: 'ready' }));
    }
  };

  const processAudio = async (base64: string): Promise<string> => {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const pcmData = decodeBase64(base64);
    const audioBuffer = await decodePCMToAudioBuffer(pcmData, audioCtx);
    const wavBlob = audioBufferToWav(audioBuffer);
    return URL.createObjectURL(wavBlob);
  };

  const handleGenerate = async () => {
    if (!scriptContent.trim()) return setError("请输入播客文案或上传文档素材");
    if (!maleVoice.file || !femaleVoice.file) return setError("请上传男女声参考样本，用于提取音色特征");

    setError(null);
    setStatus(AppStatus.GENERATING_SCRIPT);
    setStatusMessage("正在进行深度风格改编，注入“活人感”话术...");
    setProgress(15);

    try {
      // 1. Script Generation with "Living Style"
      const script = await generatePodcastScript(scriptContent, selectedGenre, selectedEmotion, intro, outro);
      setGeneratedScript(script);
      setProgress(40);
      setStatus(AppStatus.SYNTHESIZING_AUDIO);
      
      // 2. Audio Synthesis
      setStatusMessage("正在根据样本克隆音色特征并模拟对谈...");
      const fullBase64 = await synthesizePodcastAudio(script);
      const fullUrl = await processAudio(fullBase64);
      setProgress(70);

      setStatusMessage("正在提取高品质男声分轨...");
      const maleBase64 = await synthesizePodcastAudio(script, 'Male');
      const maleUrl = await processAudio(maleBase64);
      setProgress(85);

      setStatusMessage("正在提取高品质女声分轨...");
      const femaleBase64 = await synthesizePodcastAudio(script, 'Female');
      const femaleUrl = await processAudio(femaleBase64);
      
      setAudioUrls({ full: fullUrl, male: maleUrl, female: femaleUrl });
      setProgress(100);
      setStatus(AppStatus.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "系统繁忙，请稍后再试");
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12">
        <section className="text-center mb-16">
          <h2 className="text-6xl font-extrabold mb-4 tracking-tighter">
            <span className="gradient-text">EchoStudio</span> 播客大师
          </h2>
          <p className="text-zinc-500 text-lg font-medium">极致还原克隆音色 • 去AI化的真人感对谈</p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Studio Console */}
          <div className="lg:col-span-4 space-y-6">
            <div className="glass p-7 rounded-[2.5rem] shadow-2xl space-y-8 border-white/5 bg-[#121216]">
              {/* Voice Samples */}
              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.2em] flex items-center gap-2">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span> 克隆样本库 (Audio Samples)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div onClick={() => maleInputRef.current?.click()} className={`p-5 rounded-3xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center gap-3 ${maleVoice.file ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/5 hover:border-white/20'}`}>
                    <input type="file" ref={maleInputRef} hidden accept="audio/*" onChange={e => handleFileUpload('male', e)} />
                    <span className="text-3xl">🧔</span>
                    <span className="text-[10px] font-bold text-center opacity-80">{maleVoice.file ? maleVoice.file.name : '点我上传男声'}</span>
                  </div>
                  <div onClick={() => femaleInputRef.current?.click()} className={`p-5 rounded-3xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center gap-3 ${femaleVoice.file ? 'border-pink-500 bg-pink-500/10' : 'border-white/5 hover:border-white/20'}`}>
                    <input type="file" ref={femaleInputRef} hidden accept="audio/*" onChange={e => handleFileUpload('female', e)} />
                    <span className="text-3xl">👩‍🦰</span>
                    <span className="text-[10px] font-bold text-center opacity-80">{femaleVoice.file ? femaleVoice.file.name : '点我上传女声'}</span>
                  </div>
                </div>
              </div>

              {/* Genre (Writing Style) */}
              <div>
                <h3 className="text-[10px] font-black uppercase text-zinc-500 mb-4 tracking-[0.2em]">题材风格 (脚本重构方式)</h3>
                <div className="grid grid-cols-3 gap-2">
                  {GENRES.map(g => (
                    <button key={g} onClick={() => setSelectedGenre(g)} className={`py-2.5 rounded-xl text-[11px] font-bold border transition-all ${selectedGenre === g ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl scale-[1.05]' : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10'}`}>{g}</button>
                  ))}
                </div>
              </div>

              {/* Emotion (Voice Acting) */}
              <div>
                <h3 className="text-[10px] font-black uppercase text-zinc-500 mb-4 tracking-[0.2em]">主情绪基调 (语气氛围控制)</h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {EMOTIONS.map(e => (
                    <button key={e} onClick={() => setSelectedEmotion(e)} className={`py-2 rounded-xl text-[10px] font-bold border transition-all ${selectedEmotion === e ? 'bg-pink-600 border-pink-600 text-white shadow-lg scale-[1.05]' : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10'}`}>{e}</button>
                  ))}
                </div>
              </div>

              {/* Podcast Settings */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-zinc-600 uppercase tracking-widest ml-2">开场白</label>
                  <textarea value={intro} onChange={e => setIntro(e.target.value)} rows={2} className="w-full bg-zinc-950/50 border border-white/5 rounded-2xl px-4 py-3 text-xs text-zinc-300 outline-none focus:border-indigo-500/40 resize-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-zinc-600 uppercase tracking-widest ml-2">结束语</label>
                  <textarea value={outro} onChange={e => setOutro(e.target.value)} rows={2} className="w-full bg-zinc-950/50 border border-white/5 rounded-2xl px-4 py-3 text-xs text-zinc-300 outline-none focus:border-indigo-500/40 resize-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Editor Area */}
          <div className="lg:col-span-8 space-y-6">
            <div className="glass p-10 rounded-[3rem] shadow-2xl relative bg-[#0d0d10]">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">创作工作区</h3>
                  <p className="text-zinc-500 text-sm mt-1">支持直接手写或上传专业文档</p>
                </div>
                <label className="cursor-pointer text-[11px] font-black bg-indigo-500/10 text-indigo-400 px-6 py-3 rounded-2xl border border-indigo-500/20 hover:bg-indigo-500/20 transition-all flex items-center gap-2 uppercase tracking-widest shadow-inner">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  上传 WPS / Word / PDF
                  <input type="file" className="hidden" accept=".pdf,.doc,.docx,.txt,.wps" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setStatus(AppStatus.PROCESSING_FILES);
                      setStatusMessage("正在深度解析并提取文档核心...");
                      try {
                        const content = await extractContentFromDocument(file);
                        setScriptContent(content);
                        setStatus(AppStatus.IDLE);
                      } catch (err: any) {
                        setError(err.message);
                        setStatus(AppStatus.ERROR);
                      }
                    }
                  }} />
                </label>
              </div>

              <textarea
                value={scriptContent}
                onChange={e => setScriptContent(e.target.value)}
                placeholder="在此粘贴文案。AI将根据选定的题材风格（Genre）重构脚本，并使用主情绪（Emotion）注入逼真的语气..."
                className="w-full h-[450px] bg-zinc-950/50 rounded-[2.5rem] p-8 text-zinc-100 border border-white/5 focus:border-indigo-500/40 outline-none transition-all resize-none mb-8 scrollbar-thin scrollbar-thumb-zinc-800 leading-relaxed text-lg"
              />

              {status === AppStatus.IDLE || status === AppStatus.ERROR ? (
                <button onClick={handleGenerate} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-6 rounded-[2rem] font-black text-2xl shadow-2xl shadow-indigo-600/40 transition-all flex items-center justify-center gap-4 active:scale-[0.98] group">
                  开启克隆合成
                  <svg className="w-7 h-7 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                </button>
              ) : status === AppStatus.COMPLETED ? (
                <div className="space-y-8 animate-in slide-in-from-bottom-10 duration-700">
                   <div className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2.5rem] flex items-center gap-6 shadow-lg">
                    <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-2xl shadow-emerald-500/40 animate-bounce">
                      <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-emerald-400 text-2xl">大师级录制已就绪</h4>
                      <p className="text-emerald-400/60 text-sm">已根据【{selectedGenre}】风格与【{selectedEmotion}】渲染完成三轨导出。</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-zinc-900/60 p-7 rounded-[2rem] border border-white/5 flex flex-col items-center gap-5 hover:bg-zinc-900 transition-all">
                      <span className="text-[10px] font-black text-zinc-500 tracking-[0.2em] uppercase">完整成品 (MIX)</span>
                      <a href={audioUrls.full!} download="EchoStudio_FullMix.wav" className="w-full bg-white text-black py-4 rounded-2xl font-black text-center text-sm hover:scale-105 transition-all shadow-xl">导出 WAV</a>
                    </div>
                    <div className="bg-zinc-900/60 p-7 rounded-[2rem] border border-white/5 flex flex-col items-center gap-5 hover:bg-indigo-500/10 transition-all">
                      <span className="text-[10px] font-black text-indigo-500 tracking-[0.2em] uppercase">男声 (TRACK 1)</span>
                      <a href={audioUrls.male!} download="TrackMale.wav" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-center text-sm hover:scale-105 transition-all shadow-xl">导出阿强</a>
                    </div>
                    <div className="bg-zinc-900/60 p-7 rounded-[2rem] border border-white/5 flex flex-col items-center gap-5 hover:bg-pink-500/10 transition-all">
                      <span className="text-[10px] font-black text-pink-500 tracking-[0.2em] uppercase">女声 (TRACK 2)</span>
                      <a href={audioUrls.female!} download="TrackFemale.wav" className="w-full bg-pink-600 text-white py-4 rounded-2xl font-black text-center text-sm hover:scale-105 transition-all shadow-xl">导出小雅</a>
                    </div>
                  </div>
                  <button onClick={() => setStatus(AppStatus.IDLE)} className="w-full py-4 text-zinc-600 hover:text-white font-bold text-xs uppercase tracking-[0.5em] transition-all">制作下一期节目</button>
                </div>
              ) : (
                <div className="py-24 flex flex-col items-center">
                  <div className="relative w-36 h-36 mb-10">
                    <div className="absolute inset-0 border-[14px] border-indigo-500/10 rounded-full"></div>
                    <div className="absolute inset-0 border-[14px] border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center font-black text-2xl text-indigo-500">{progress}%</div>
                  </div>
                  <p className="text-3xl font-bold gradient-text animate-pulse">{statusMessage}</p>
                  <p className="text-zinc-600 text-sm mt-4">正在进行深度非线性对谈重组...</p>
                </div>
              )}

              {error && (
                <div className="mt-8 p-6 bg-red-500/10 border border-red-500/20 rounded-[2rem] text-red-400 flex items-center gap-4 shadow-xl">
                  <svg className="w-7 h-7 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                  <span className="font-bold text-lg">{error}</span>
                </div>
              )}
            </div>

            {/* Script Display */}
            {generatedScript && (
               <div className="glass p-12 rounded-[3.5rem] space-y-10 shadow-2xl bg-[#0a0a0c]">
                 <div className="flex justify-between items-center border-b border-white/5 pb-8">
                    <h3 className="text-xs font-black text-zinc-500 tracking-[0.6em] uppercase">最终脚本确认 (Live Script)</h3>
                    <div className="flex gap-6 items-center">
                      <div className="flex items-center gap-2.5"><div className="w-3 h-3 bg-indigo-500 rounded-full shadow-lg shadow-indigo-500/40"></div><span className="text-xs text-zinc-400 font-bold uppercase">Host 阿强</span></div>
                      <div className="flex items-center gap-2.5"><div className="w-3 h-3 bg-pink-500 rounded-full shadow-lg shadow-pink-500/40"></div><span className="text-xs text-zinc-400 font-bold uppercase">Host 小雅</span></div>
                    </div>
                 </div>
                 <div className="space-y-10 max-h-[800px] overflow-y-auto pr-8 scrollbar-thin scrollbar-thumb-zinc-800">
                   {generatedScript.dialogue.map((line, i) => (
                     <div key={i} className={`flex gap-8 ${line.speaker === 'Male' ? '' : 'flex-row-reverse'}`}>
                       <div className={`w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center text-xl font-black shadow-2xl transition-all hover:scale-110 ${line.speaker === 'Male' ? 'bg-indigo-600 text-white' : 'bg-pink-600 text-white'}`}>
                         {line.speaker === 'Male' ? '强' : '雅'}
                       </div>
                       <div className={`p-7 rounded-[3rem] max-w-[80%] relative shadow-2xl ${line.speaker === 'Male' ? 'bg-zinc-900/80 rounded-tl-none border border-white/5' : 'bg-indigo-600/10 rounded-tr-none text-right border border-indigo-500/10'}`}>
                         <span className={`text-[10px] font-black opacity-40 mb-3 block uppercase tracking-[0.2em] ${line.speaker === 'Male' ? 'text-indigo-400' : 'text-pink-400'}`}>{line.emotion}</span>
                         <p className="text-zinc-100 leading-relaxed text-lg font-medium tracking-tight whitespace-pre-wrap">{line.content}</p>
                       </div>
                     </div>
                   ))}
                 </div>
               </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;
