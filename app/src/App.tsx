import PortraitFallback from './scene/PortraitFallback'
import { Suspense, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import Scene from './scene/Scene'
import Resume from './ui/Resume'
import Works from './ui/Works'
import LoadingScreen from './ui/LoadingScreen'
type Lang = 'en' | 'zh'

const hasGL = Boolean(document.createElement("canvas").getContext("webgl2"))
const COPY = {
  en: {title:'About Surya', paragraphs:["I’m Surya, an IT student in Pune working in data science and AI. I build tools that help people explore why customers leave and find the exact clause they need in an insurance policy."]},
  zh: {title:'About Surya', paragraphs:['我是 Surya，在浦那学习信息技术。我专注于数据科学和人工智能，开发客户流失分析工具和保险条款检索助手。']}
}

function Hero({ lang, cueOpacity }: { lang: Lang; cueOpacity: MotionValue<number> }) {
  const { title, paragraphs } = COPY[lang]
  const {scrollY} = useScroll()
  const scrollYProgress = useTransform(scrollY, y => Math.min(1, Math.max(0, y / (innerHeight * .65))))
  const blur = useTransform(scrollYProgress, [0, 0.5], ['blur(0px)', 'blur(16px)'])
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])
  // 视差：标题上升更快、字距随滚动拉开；正文上升慢一点
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -96])
  const bodyY = useTransform(scrollYProgress, [0, 1], [0, -52])
  const titleSpacing = useTransform(scrollYProgress, [0, 1], ['0.01em', '0.42em'])
  return (
    <section className="hero">
      <motion.div
        className="about"
        lang={lang}
        style={{ filter: blur, opacity }}
      >
        {/* 入场动画放内层，避免其 fill 锁住 opacity 覆盖外层滚动 opacity */}
        <div className="about-intro">
          <motion.h1 className="about-title" style={{ y: titleY, letterSpacing: titleSpacing }}>
            {title}
          </motion.h1>
          {paragraphs.map((p, i) => (
            <motion.p key={i} className="about-body" style={{ y: bodyY }}>
              {p}
            </motion.p>
          ))}
        </div>
      </motion.div>
      <motion.div className="scroll-cue" style={{ opacity: cueOpacity }} aria-hidden="true">
        <span className="scroll-cue-label">{lang === 'en' ? 'SCROLL' : '向下滚动'}</span>
        <span className="scroll-cue-track">
          <span className="scroll-cue-dot" />
        </span>
      </motion.div>
    </section>
  )
}

function LangToggle({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
  return (
    <button className="lang-toggle" onClick={onToggle} aria-label="切换语言 / Switch language">
      {lang === 'en' ? '中文' : 'EN'}
    </button>
  )
}

export default function App() {
  const [paused,setPaused]=useState(()=>{
    try {return localStorage.getItem('surya.motion')==='paused'} catch {return false}
  })
  function toggleMotion(){
    try {localStorage.setItem('surya.motion',paused?'playing':'paused')} catch { /* Private browsing */ }
    setPaused(!paused)
  }
  const [ready,setReady]=useState(!hasGL)
  const [lang, setLang] = useState<Lang>('en')
  const motionLabel=lang==='en'?(paused?'Play avatar motion':'Pause avatar motion'):(paused?'播放头像动画':'暂停头像动画')
  const { scrollY } = useScroll()
  // 作品区蒙层：以作品区顶部从视口底进入到视口中部的进度，驱动 3D 渐暗 + 模糊
  const worksRef = useRef(null)
  const { scrollYProgress: worksProgress } = useScroll({
    target: worksRef,
    offset: ['start end', 'start center'],
  })
  const fogBg = useTransform(
    worksProgress,
    [0, 1],
    ['rgba(8, 11, 18, 0)', 'rgba(8, 11, 18, 0.41)'] // 压暗减半（原 0.82）
  )
  // 滚动渐暗：离开首屏后压暗 3D 场景，保证履历文字可读
  const scrimOpacity = useTransform(scrollY, [0, 520], [0, 0.58])
  // 首屏滚动提示随之淡出
  const cueOpacity = useTransform(scrollY, [0, 160], [1, 0])
  // 首屏底部渐变底色：开始滑动后淡出
  // 磨砂右轨：进入履历区后淡入（首屏不磨砂）
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const railOpacity = useTransform(scrollY, [vh * 0.5, vh * 1.1], [0, 1])
  // 首屏装饰画框/角标：滚动后淡出
  const heroChromeOpacity = useTransform(scrollY, [0, 280], [1, 0])

  return (
    <>
      {/* 加载遮罩：模型全部加载完成前覆盖全屏，完成后淡出 */}
      <LoadingScreen ready={ready} />

      {/* 固定的 3D 背景 */}
      <div className={hasGL ? "scene-bg" : "scene-bg static"}>
        {hasGL && <Canvas
          dpr={[1, 1.25]}
          orthographic camera={{position:[0,0,5000],near:1,far:12000}}
          gl={{ alpha: true, antialias: true, stencil: false, depth: true, powerPreference: "high-performance" }}
        >
          <Suspense fallback={null}>

            <Scene paused={paused} onReady={setReady} />
          </Suspense>
        </Canvas>} {!hasGL && <PortraitFallback paused={paused} />}
      </div>

      {/* 滚动渐暗蒙层 */}
      <motion.div className="scrim" style={{ opacity: scrimOpacity }} aria-hidden="true" />

      {/* 作品区固定蒙层：仅压暗（减半），模糊先注释掉 */}
      <motion.div
        className="stage-fog"
        style={{ background: fogBg /* , backdropFilter: fogBlur, WebkitBackdropFilter: fogBlur */ }}
        aria-hidden="true"
      />

      {/* 固定磨砂右轨（进入履历区淡入） */}
      <motion.div className="glass-rail" style={{ opacity: railOpacity }} aria-hidden="true" />

      {/* 首屏底部渐变底色，滚动后淡出 —— 暂时注释查看效果 */}
      {/* <motion.div
        className="hero-gradient"
        style={{ opacity: heroGradientOpacity }}
        aria-hidden="true"
      /> */}

      {/* 中英切换暂时隐藏，默认中文 */}
      <a className="resume-download" download="Surya_Pratap_Singh_AI_ML.pdf" href="./Surya_Pratap_Singh_AI_ML.pdf">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>
        {lang==='en'?'Résumé':'下载简历'}
      </a>
      <button className="motion-toggle" type="button" onClick={toggleMotion} title={motionLabel} aria-label={motionLabel}>
        <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
          <path d={paused?'M5 2.5 17 10 5 17.5Z':'M4 3H8V17H4ZM12 3H16V17H12Z'}/>
        </svg>
      </button>
      <LangToggle lang={lang} onToggle={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))} />
      <a className="github-link" href="https://github.com/Surya1087" aria-label="GitHub" target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1a11 11 0 0 0-3.5 21.43c.55.1.75-.24.75-.53v-2.05c-3.07.67-3.71-1.3-3.71-1.3-.5-1.27-1.23-1.61-1.23-1.61-1-.68.08-.67.08-.67 1.11.08 1.7 1.14 1.7 1.14.98 1.68 2.58 1.19 3.21.91.1-.71.38-1.19.7-1.46-2.45-.28-5.02-1.23-5.02-5.45 0-1.2.43-2.19 1.14-2.96-.12-.28-.5-1.4.1-2.92 0 0 .93-.3 3.03 1.13a10.6 10.6 0 0 1 5.5 0c2.1-1.43 3.03-1.13 3.03-1.13.6 1.52.22 2.64.1 2.92.71.77 1.14 1.76 1.14 2.96 0 4.23-2.58 5.16-5.03 5.44.4.34.75 1.02.75 2.05v3c0 .3.2.64.76.53A11 11 0 0 0 12 1"/></svg></a>

      {/* 首屏装饰：发丝内框 + 四角定位标 + 角标元数据（随滚动淡出） */}
      <motion.div className="hero-chrome" style={{ opacity: heroChromeOpacity }} aria-hidden="true">
        <div className="hero-frame" />
        <span className="hero-mark tl">+</span>
        <span className="hero-mark tr">+</span>
        <span className="hero-mark bl">+</span>
        <span className="hero-mark br">+</span>
        <div className="hero-meta hm-tl">
          <span className="hm-name">Surya Pratap Singh</span>
          <span>Data Science · AI/ML Engineering</span>
        </div>
        <div className="hero-meta hm-tr">Portfolio — 2026</div>
        <div className="hero-meta hm-bl">Code · Data · AI</div>
        <div className="hero-meta hm-right">Based in Pune</div>
      </motion.div>

      {/* 全屏胶片噪点蒙层（multiply 混合） */}
      

      {/* 可滚动内容 */}
      <main className="content">
        <Hero lang={lang} cueOpacity={cueOpacity} />
        <Resume lang={lang} />
        <Works lang={lang} innerRef={worksRef} />
      </main>
    </>
  )
}
