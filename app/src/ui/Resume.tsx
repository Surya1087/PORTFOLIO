import { motion } from 'framer-motion'
import { FOCUS_POINTS } from '../data/focusPoints'

interface ResumeGroup {
  heading?: string
  logo?: string
  logoImg?: string
  sub?: string
  link?: string
  items?: string[]
  links?: { id: string; label: string; href: string }[]
}
interface ResumeEntry {
  period: string
  place: string
  role?: string
  logo?: { src: string; alt: string }
  points?: string[]
  groups?: ResumeGroup[]
}

function profile(zh:boolean): {title:string; entries:ResumeEntry[]} {
 const t=(en:string,cn:string)=>zh?cn:en
 return {title:t('Résumé','个人履历'),entries:[
 {period:'2023 — 2027',place:'Dr. D. Y. Patil Institute of Technology',role:t('B.E. in Information Technology','信息技术工程学士'),points:['Pune, India','CGPA 8.80 / 10']},
 {period:'01.2026 — 02.2026',place:'Prodigy Infotech',role:t('Data Science Intern','数据科学实习生'),points:[t('Built a Streamlit dashboard to explore why telecom customers leave.','使用 Streamlit 开发电信客户流失分析面板。'),t('Compared five models on 7,043 customer records. XGBoost reached a mean ROC-AUC of 0.85 in cross-validation.','基于 7,043 条记录比较五个模型，XGBoost 交叉验证平均 ROC-AUC 为 0.85。')]},
 {period:t('Tools','工具'),place:t('Development & AI','开发与人工智能'),groups:[{heading:t('Full stack','全栈开发'),items:['React, Node.js, JavaScript, C++','MongoDB, SQL, Git, Docker, CI/CD']},{heading:t('Machine learning','机器学习'),items:['Python, scikit-learn, XGBoost','NLP, RAG, LangChain, LangGraph, ChromaDB']}]},
 {period:t('Certifications','认证'),place:t('Coursework','课程'),groups:[{heading:'NPTEL',items:['Cloud Computing']},{heading:'Anthropic',items:['Claude 101','AI Fluency']}]},
 {period:'Pune, India',place:t('Get in touch','联系我'),groups:[{heading:'suryaujjain8@gmail.com',link:'mailto:suryaujjain8@gmail.com'},{heading:'LinkedIn ↗',link:'https://www.linkedin.com/in/surya6d6/'},{heading:'GitHub ↗',link:'https://github.com/Surya1087'},
   {heading:'Instagram @surya6d6 ↗',link:'https://www.instagram.com/surya6d6/'}]}
 ]}
}
const RESUME = {en:profile(false),zh:profile(true)}
const POINT_ORDER = FOCUS_POINTS

const EASE = [0.22, 1, 0.36, 1]
const containerV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
}
const itemV = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
}

function Group({ group }: { group: ResumeGroup }) {
  const heading =
    group.link ? (
      <a className="about-link" href={group.link} target="_blank" rel="noopener noreferrer">
        {group.heading}
      </a>
    ) : (
      <span>{group.heading}</span>
    )

  return (
    <motion.div className="tl-group" variants={itemV}>
      <div className="tl-group-head">
        {group.logoImg && (
          <span className="tl-group-logo">
            <img src={group.logoImg} alt={group.heading || ''} loading="lazy" />
          </span>
        )}
        {heading}
        {group.sub && <span className="tl-group-sub">{group.sub}</span>}
      </div>
      {group.items && (
        <ul className="tl-points">
          {group.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}

function Entry({ entry, index }: { entry: ResumeEntry; index: number }) {
  return (
    <motion.div
      className="tl-entry"
      data-point={POINT_ORDER[index]}
      variants={containerV}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-12% 0px -12% 0px' }}
    >
      <motion.span className="tl-dot" variants={itemV} aria-hidden="true" />
      {/* tl-body 包住文字内容（点保持在外做时间轴标记）：移动端可给它加卡片衬底，
          且它紧贴内容高度，不含 tl-entry 用于排布的大 padding。
          用普通 div（非 motion）：framer 变体经 React context 穿透它，叶子元素仍是
          tl-entry 的直接 stagger 子级，入场动画与包裹前完全一致。 */}
      <div className="tl-body">
        <motion.div className="tl-period" variants={itemV}>
          {entry.period}
        </motion.div>
        <motion.div className="tl-head" variants={itemV}>
          {entry.logo && (
            <span className="tl-logo-chip">
              <img src={entry.logo.src} alt={entry.logo.alt} loading="lazy" />
            </span>
          )}
          <h3 className="tl-place">{entry.place}</h3>
        </motion.div>
        {entry.role && (
          <motion.div className="tl-role" variants={itemV}>
            {entry.role}
          </motion.div>
        )}
        {entry.points && (
          <motion.ul className="tl-points" variants={itemV}>
            {entry.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </motion.ul>
        )}
        {entry.groups && entry.groups.map((g, i) => <Group key={i} group={g} />)}
      </div>
    </motion.div>
  )
}

export default function Resume({ lang }: { lang: 'en' | 'zh' }) {
  const data = RESUME[lang]
  return (
    <section className="resume" lang={lang}>
      <motion.h2
        className="resume-title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {data.title}
      </motion.h2>
      <div className="timeline">
        {data.entries.map((e, i) => (
          <Entry key={i} entry={e} index={i} />
        ))}
      </div>
    </section>
  )
}
