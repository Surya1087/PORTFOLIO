// 作品集数据（双语）。5 大板块 → 点击展开作品详情。
// 纯数据驱动：增删板块 / 作品只改本文件，Works.jsx 仅负责渲染。
//
// 板块字段：
//   id        唯一标识（用于 framer layoutId 共享元素动画）
//   no        编号 '01'…'05'
//   title     板块标题
//   tagline   索引行右侧一句话
//   items[]   扁平作品列表：{ name, meta?, tags?, link? }
//             点击 item 弹出全屏详情，可补充可选媒体/文案字段：
//             { image?, video?, year?, desc? }（缺省时媒体用占位、简介回退 meta/标签）
//   groups[]  分组作品（与 items 二选一）：{ heading, items: string[] }
//   awards[]  奖项 chip（可选）
//   footer    底部技术/备注一行（可选）

export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  slug?: string
}

export interface WorkGroup {
  heading: string
  items: string[]
}

export interface WorkSection {
  id: string
  no: string
  title: string
  tagline: string
  items?: WorkListItem[]
  groups?: WorkGroup[]
  awards?: string[]
  footer?: string
}

export interface WorksLang {
  title: string
  closeLabel: string
  openLabel: string
  hint: string
  awardsLabel: string
  visitLabel: string
  detailPlaceholder: string
  phImageLabel: string
  phButtonLabel: string
  countLabel: (n: number) => string
  sections: WorkSection[]
}


export const SECTION_COVERS:Record<string,string> = {workit:'./workit.svg',policy:'./policy.svg',churn:'./churn.svg'}
function gallery(zh:boolean):WorksLang {
 const t=(en:string,cn:string)=>zh?cn:en
 return {title:t('Selected Works','精选作品'),closeLabel:t('Close','关闭'),openLabel:t('Open','打开'),hint:t('Scroll to explore','向下滚动'),awardsLabel:'',visitLabel:t('Visit project','查看项目'),detailPlaceholder:'',phImageLabel:'',phButtonLabel:'',countLabel:n=>String(n),
 sections:[
 ['policy','PolicyLens',t('Insurance Policy Q&A','保险条款问答'),t('Ask a question and see the exact policy page.','提出问题，直接查看保单中给出答案的那一页。'),'Python,LangChain,BM25','https://policylens-nhjd3xrtzoaubqwhytngcf.streamlit.app/'],
 ['churn',t('Customer Churn','客户流失'),t('Data science','数据科学'),t('Prediction and analytics','预测与分析'),'Streamlit,XGBoost,SQL','https://customer-churn-prediction-analytics-kxei69ckceet6xz3lnfirk.streamlit.app/'],
 ['workit','Workit',t('Full stack','全栈开发'),t('Freelance marketplace','自由职业平台'),'React,Node.js,MongoDB','https://workit-neon.vercel.app/'],
 ].map(([id,name,title,tagline,tags,link],i)=>({id,no:'0'+(i+1),title,tagline,items:[{name,slug:id+(zh?'-zh':''),tags:tags.split(','),link}]}))}
}
export const WORKS = {en:gallery(false),zh:gallery(true)}
