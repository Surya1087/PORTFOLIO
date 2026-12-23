import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {EffectComposer, DepthOfField} from '@react-three/postprocessing'
import type {DepthOfFieldEffect} from 'postprocessing'
import * as T from 'three'

function portrait(){
 const bust=new T.Group(), head=new T.Group(),eyes:{socket:T.Group,gaze:T.Vector2,openLid:{value:number}}[]=[]
 bust.add(head)
 const skin='#b97353', hair='#171c25',shirt='#202939'
 const sphere=new T.SphereGeometry(1,36,24)
 function oval(parent:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const m=new T.Mesh(sphere,new T.MeshStandardMaterial({color:c,roughness:.68}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;parent.add(m);return m
 }
 function form(parent:T.Group,color:string,rows:number[][]){
  const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),96)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
  mesh.scale.z=.86;parent.add(mesh);return mesh
 }
 // A continuous face surface keeps the bridge, cheeks and jaw blended in profile.
 const profile=[[-1.16,0],[-1.117,.286],[-1.019,.49],[-.82,.689],[-.54,.788],[-.27,.866],[.04,.88],[.36,.88],[.63,.85],[.92,.738],[1.14,.49],[1.29,0]]
 const curve=new T.SplineCurve(profile.map(([y,r])=>new T.Vector2(y,r)))
 const samples=curve.getPoints(144)
 function radius(y:number){
  const j=samples.findIndex(p=>p.x>=y)
  if(j<=0)return 0
  const a=samples[j-1],b=samples[j]
  return T.MathUtils.lerp(a.y,b.y,(y-a.x)/(b.x-a.x))
 }
 function swell(x:number,y:number){
  const g=(cx:number,cy:number,w:number,h:number)=>Math.exp(-(((Math.abs(x)-cx)/w)**2+((y-cy)/h)**2))
  return .116*g(0,.012,.126,.335)+.187*g(0,-.179,.167,.136)
   +.079*g(.133,-.209,.079,.069)+.059*g(.452,-.19,.261,.219)
   -.029*g(.34,.116,.245,.151)+.064*g(.335,.373,.223,.102)
   +.052*g(0,-.548,.342,.155)+.068*g(0,-.855,.36,.19)
 }
 function depth(x:number,y:number){
  return Math.sqrt(Math.max(0,radius(y)**2-x*x))*.86+swell(x,y)
 }
 const face=new T.LatheGeometry(samples.map(p=>new T.Vector2(p.y,p.x)),160)
 const pos=face.attributes.position,colors=[]
 const complexion=new T.Color(skin),flush=new T.Color('#cf624f')
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const front=T.MathUtils.smoothstep(z,.04,.32)
  pos.setZ(i,z*.86+front*swell(x,y))
  const warmth=.5*Math.exp(-(((Math.abs(x)-.48)/.28)**2+((y+.18)/.21)**2))+.37*Math.exp(-((x/.17)**2+((y+.2)/.11)**2))
  const ax=Math.abs(x)
  const cheekLine=-.63+.62*ax**2+.19*ax**6
  const beard=T.MathUtils.smoothstep(cheekLine-y,0,.29)
  const moustache=Math.exp(-(((y+.414+.057*(ax/.27)**2)/.047)**2+(ax/.279)**6))
  const jaw=T.MathUtils.smoothstep(-y,.684,1.045)
  const shadow=Math.exp(-(((ax-.34)/.285)**2+((y-.169)/.145)**2))
  const col=complexion.clone().lerp(flush,warmth*front*.64)
  col.multiplyScalar(1-.32*shadow*front-.15*T.MathUtils.smoothstep(y,.62,.9))
  col.lerp(new T.Color('#271e21'),Math.min(.89,.57*beard+.281*jaw+.765*moustache*front))
  colors.push(...col.toArray())
 }
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3));face.computeVertexNormals()
 const skinMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.681})
 skinMaterial.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 point;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n point=position;')
  shader.fragmentShader='varying vec3 point;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float x=abs(point.x),y=point.y;
    float line=-.608+.565*x*x+.22*pow(x,6.);
    float beard=smoothstep(.0,.18,line-y);
    float stache=1.-smoothstep(.02,.066,abs(y+.426+.056*pow(x/.27,2.)));
    vec2 grid=vec2(atan(point.x,point.z)*108.,point.y*123.);
    vec2 cell=floor(grid);
    float seed=fract(sin(dot(cell,vec2(123.4,69.1)))*4861.56);
    vec2 d=fract(grid)-vec2(.21+.58*seed,.26+.45*fract(seed*37.));
    float follicle=1.-smoothstep(.05,.245,length(d*vec2(1.3,.72)));
    diffuseColor.rgb*=1.-.51*max(beard,stache*(1.-smoothstep(.15,.315,x)))*follicle;
  `)
 }
 head.add(new T.Mesh(face,skinMaterial))
 oval(bust,skin,0,-1.33,-.13,.387,.84,.375)
 const torso=form(bust,shirt,[[-4,1.82],[-2.55,1.74],[-2.22,1.68],[-2.01,1.56],[-1.87,1.39],[-1.61,.66],[-1.51,.42],[-1.5,.31]])
 torso.scale.z=.54;torso.position.y=-.075
 oval(bust,'#1b2025',0,-1.61,0,.51,.114,.365)
 // Elliptical cross-sections with rounded ends for brows and wavy locks.
 function sweep(points:number[][],width:number,thickness:number,color:string,taper=.6){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const geometry=new T.TubeGeometry(path,32,1,16)
  const vertices=geometry.attributes.position
  for(let row=0;row<=32;row++){
   const t=row/32,p=path.getPointAt(t),tangent=path.getTangentAt(t)
   const right=new T.Vector3().crossVectors(tangent,new T.Vector3(0,0,1)).normalize()
   const out=right.clone().cross(tangent)
   const r=.002+Math.pow(Math.sin(Math.PI*t),.36)*(1+taper*(.5-t))
   for(let k=0;k<=16;k++){
    const a=-k*Math.PI/8
    const q=p.clone().addScaledVector(right,width*r*Math.cos(a)).addScaledVector(out,thickness*r*Math.sin(a))
    vertices.setXYZ(row*17+k,q.x,q.y,q.z)
   }
  }
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({color,roughness:.615,side:T.DoubleSide})
  if(width>.065){
   // Tangential grooves break up the broad highlight on the swept hair.
   material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 along;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n along=uv;')
    shader.fragmentShader='varying vec2 along;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float wave=along.y*6.283185+0.12*sin(along.x*4.0+along.y*7.0);
     float lines=sin(58.*wave+1.8*sin(7.*wave))+0.6*sin(111.*wave);
     roughnessFactor+=.043*lines;
     diffuseColor.rgb*=1.+.16*lines;
    `)
   }
  }
  head.add(new T.Mesh(geometry,material))
 }
 const lids:T.Group[]=[]
 oval(head,hair,0,.655,-.282,.938,.836,.942)
 for(const side of [-1,1]){
  const x=side*.345
  oval(head,skin,side*.87,-.148,-.02,.189,.299,.147,-side*.22)
  oval(head,'#a34c3c',side*.92,-.157,.101,.101,.194,.047,-side*.22)
  oval(head,skin,side*.898,-.234,.131,.074,.092,.036)
  oval(head,hair,side*.817,.434,.015,.118,.527,.361,side*.081)
  // A domed almond-shaped surface shares the facial contour at both corners.
  const socket=new T.Group()
  socket.position.set(x,.107,depth(x,.107));head.add(socket);lids.push(socket)
  const mat=new T.ShaderMaterial({
   uniforms:{gaze:{value:new T.Vector2()},openLid:{value:1}},
   vertexShader:`
    varying vec2 local;
    void main(){
     local=position.xy;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 local;
    uniform vec2 gaze;
    uniform float openLid;
    void main(){
     vec2 delta=(local*vec2(1.,openLid)-gaze)*vec2(.99,1.);
     float r=length(delta);
     float angle=atan(delta.y,delta.x);
     float strand=sin(angle*65.+sin(angle*13.)*3.)*.028;
     vec3 iris=mix(vec3(.039,.014,.006),vec3(.26,.113,.041),clamp(.45-delta.y*6.+strand*2.,0.,1.));
     iris=mix(iris,vec3(.023,.009,.006),smoothstep(.072,.084,r));
     iris=mix(vec3(.005,.004,.005),iris,smoothstep(.046,.049,r));
     float shade=smoothstep(.002,.093,local.y);
     vec3 sclera=mix(vec3(.842,.733,.61),vec3(.57,.37,.295),pow(abs(local.x)/.21,3.));
     vec3 color=mix(iris,sclera,smoothstep(.083,.087,r))*(1.-.49*shade);
     color+=vec3(1.)*(1.-smoothstep(.011,.016,length(delta-vec2(-.024,.032))));
     color+=vec3(.61)*(1.-smoothstep(.004,.008,length(delta-vec2(.029,.012))));
     gl_FragColor=vec4(color,1.);
    }`
  })
  eyes.push({socket,gaze:mat.uniforms.gaze.value,openLid:mat.uniforms.openLid})
  function patch(part:number){
   const geo=new T.PlaneGeometry(2,2,56,16),v=geo.attributes.position
   for(let i=0;i<v.count;i++){
    const u=v.getX(i),t=(v.getY(i)+1)/2,dx=u*.198
    const a=Math.pow(Math.max(0,1-u*u),.737)
    const lower=-.078*a,upper=.097*a
    const dy=.018*side*u+(part===0?T.MathUtils.lerp(lower,upper,t):part===1?upper+.061*t*a:lower-.039*(1-t)*a)
    const base=depth(x+dx,.107+dy)-socket.position.z
    const z=base+.009+a*(part===0?.093*(1-.68*(2*t-1)**2):part===1?.034*(1-t)+.024*Math.sin(Math.PI*t):.032*t+.012*Math.sin(Math.PI*t))
    v.setXYZ(i,dx,dy,z)
   }
   geo.computeVertexNormals()
   socket.add(new T.Mesh(geo,part===0?mat:new T.MeshStandardMaterial({color:part===1?'#8e4b35':'#be7457',side:T.DoubleSide})))
  }
  patch(0);patch(1);patch(2)
  const lift=side===-1?.029:0
  const brow=[[.135,.309],[.235,.341+lift],[.395,.36+lift],[.519,.339],[.621,.271]]
  sweep(brow.map(([u,y])=>[side*u,y,depth(u,y)+.014]),.044,.026,hair,.58)
  const nx=side*.099,ny=-.242
  oval(head,'#5d291f',nx,ny,depth(nx,ny)+.007,.028,.012,.009,-side*.19)
 }
 // Smile follows the actual cheek surface. One continuous ivory strip avoids gaps.
 function band(color:string,center:(u:number)=>number,half:number,offset:number,bulge:number,width=.328){
  const geo=new T.PlaneGeometry(2,2,72,10),v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   const u=v.getX(j),t=v.getY(j),x=width*u
   const fade=Math.pow(Math.max(0,1-u*u),.77)
   const y=center(u)+t*half*fade
   v.setXYZ(j,x,y,depth(x,y)+offset+bulge*fade*(1-t*t))
  }
  geo.computeVertexNormals()
  head.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.66})))
 }
 const smile=(u:number)=>-.554+.063*u*u+.011*u
 band('#8d4538',u=>smile(u)+.018*(1-u*u),.071,.004,.015)
 band('#c46955',u=>smile(u)-.031*(1-u*u),.068,.006,.021)
 band('#512526',smile,.042,.029,.004)
 band('#fff3dd',u=>smile(u*.936)+.009*(1-u*u),.024,.036,.004,.287)
 // Swept quiff, layered from the temples towards the side part.
 const locks=[
 [[.22,1.31,-.19],[-.26,1.423,.025],[-.805,1.093,.165],[-.902,.452,.178]],
 [[.504,1.141,.159],[.136,1.471,.206],[-.509,1.36,.394],[-.872,.841,.299],[-.903,.282,.142]],
 [[.547,1.155,.354],[.08,1.406,.466],[-.592,1.233,.533],[-.858,.769,.409],[-.861,.411,.199]],
 [[.538,1.077,.434],[.181,1.36,.598],[-.269,1.34,.784],[-.753,.944,.553],[-.857,.48,.277]],
 [[.542,1.023,.471],[.252,1.287,.695],[-.119,1.199,.834],[-.546,.958,.718],[-.812,.577,.397]],
 [[.521,1.046,.486],[.246,1.045,.784],[-.173,.902,.858],[-.641,.819,.589],[-.855,.61,.268]],
 [[.42,1.175,.197],[.767,1.114,.247],[.909,.742,.27],[.879,.34,.132]],
 [[.469,1.118,.402],[.653,1.073,.51],[.87,.726,.354],[.852,.285,.175]],
 [[.444,.994,.493],[.566,.967,.621],[.764,.794,.528],[.872,.446,.198]],
 [[.234,1.154,.619],[.382,.974,.77],[.565,.815,.663],[.801,.537,.353]]
 ]
 locks.forEach((pts,i)=>sweep(pts,[.24,.222,.181,.174,.156,.119,.205,.154,.103,.091][i],i<7?.155:.109,i%2?'#191a20':'#13151c',.22))
 return {bust,head,eyes,lids}
}

// Scroll stop, aim point, yaw, pitch, view height and lateral framing.
// The opening moves to screen right before the camera closes on the near eye.
const shots=[
 [0,0,-.48,0,0,-.04,5.44,0],
 [.29,0,-.48,0,0,-.04,5.44,0],
 [.484,.02,-.175,.17,.306,-.108,3.35,-.531],
 [.582,.18,-.061,.48,.593,-.122,1.91,.014],
 [.72,.415,-.012,.713,.816,-.104,1.32,.474],
 [1.12,.415,-.012,.713,.816,-.104,1.32,.474],
 [1.85,.495,-.213,.626,1.264,.047,1.145,.411],
 [2.12,.495,-.213,.626,1.264,.047,1.145,.411],
 [2.49,.018,.073,.814,.008,.061,.931,.238],
 [2.86,-.391,-.038,.683,-.765,.362,1.135,.465],
 [3.12,-.391,-.038,.683,-.765,.362,1.135,.465],
 [3.86,-.451,-.119,.67,-.883,-.623,1.369,.493],
 [4.1,-.451,-.119,.67,-.883,-.623,1.369,.493],
 [4.54,-.26,-.29,.32,-.49,-.265,2.803,.499],
 [4.9,0,-.45,0,-.09,-.046,5.18,.36],
 [5.16,0,-.45,0,-.09,-.046,5.18,.36],
 [6,0,-.35,0,.32,.05,4.5,.43],
 [7,0,-.2,0,-.25,.04,3.8,.54]
]
// Monotone cubic interpolation preserves continuity without overshooting a pose.
function cameraTrack(f:number){
 let j=0
 while(j<shots.length-2 && f>shots[j+1][0]) j++
 const start=shots[j],end=shots[j+1],span=end[0]-start[0],u=T.MathUtils.clamp((f-start[0])/span,0,1)
 return (col:number)=>{
  const k=col+1
  const value=(n:number)=>k===6?Math.log(shots[n][k]):shots[n][k]
  function slope(n:number){
   if(n===0||n===shots.length-1)return 0
   const a=(value(n)-value(n-1))/(shots[n][0]-shots[n-1][0])
   const b=(value(n+1)-value(n))/(shots[n+1][0]-shots[n][0])
   return a*b<=0?0:2*a*b/(a+b)
  }
  const v=T.MathUtils.lerp(value(j),value(j+1),u*u*(3-2*u))+span*u*(1-u)*((1-u)*slope(j)-u*slope(j+1))
  return k===6?Math.exp(v):v
 }
}

export default function Scene(){
 const {bust,eyes,lids,head}=useMemo(portrait,[])
 const dof=useRef<DepthOfFieldEffect>(null)
 const state=useMemo(()=>({
  pointer:new T.Vector2(),parallax:new T.Vector2(),projected:new T.Vector3(),target:new T.Vector3(),
  orbit:new T.Vector3(),offset:new T.Vector3(),progress:0,velocity:0,stops:[0],reduce:false,active:false
 }),[])
 useEffect(()=>{
  const entries=Array.from(document.querySelectorAll('.tl-entry'))
  const gallery=document.querySelector('.wk-gallery')
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  function measure(){
   state.reduce=media.matches
   const top=(el:Element)=>el.getBoundingClientRect().top+scrollY
   const end=gallery?top(gallery):document.body.scrollHeight
   state.stops=[0,...entries.map(e=>top(e)-innerHeight*.3),end,end+innerWidth]
  }
  function move(e:PointerEvent){
   state.active=true
   state.pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  }
  function reset(){state.active=false;state.pointer.set(0,0)}
  const observer=new ResizeObserver(measure)
  observer.observe(document.body);entries.forEach(el=>observer.observe(el))
  measure()
  media.addEventListener('change',measure)
  window.addEventListener('resize',measure)
  window.addEventListener('pointermove',move,{passive:true,capture:true})
  window.addEventListener('blur',reset)
  document.addEventListener('pointerleave',reset)
  return ()=>{
   observer.disconnect();media.removeEventListener('change',measure)
   window.removeEventListener('resize',measure)
   window.removeEventListener('pointermove',move,true)
   window.removeEventListener('blur',reset)
   document.removeEventListener('pointerleave',reset)
  }
 },[state])
 useFrame(({camera,size,clock},dt)=>{
  const {stops,parallax,pointer,projected,target,orbit,offset,reduce}=state
  const ratio=size.width/size.height
  let i=0
  while(i<stops.length-2 && scrollY>=stops[i+1])i++
  const portion=T.MathUtils.clamp((scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]),0,1)
  // Exact critically damped response. Preserve velocity across scroll reversals.
  const goal=i+portion
  const step=Math.min(dt,.11), rate=12.4, decay=Math.exp(-rate*step)
  const delta=state.progress-goal, impulse=state.velocity+rate*delta
  state.progress=goal+(delta+impulse*step)*decay
  state.velocity=(state.velocity-rate*impulse*step)*decay
  const f=reduce?0:T.MathUtils.clamp(state.progress,0,7)
  const at=cameraTrack(f)
  const time=clock.elapsedTime
  const blink=reduce?1:1-.964*Math.exp(-(((time%5.7-3.6)/.079)**2))
  lids.forEach(socket=>{socket.scale.y=blink})
  head.rotation.z=reduce?0:.013+.016*Math.sin(.85*time)
  head.rotation.x=reduce?0:-.006+.014*Math.sin(1.01*time)
  parallax.lerp(pointer,1-Math.exp(-3.5*dt))
  target.set(at(0),at(1),at(2))
  const yaw=at(3)+(reduce?0:parallax.x*.078),pitch=at(4)+(reduce?0:parallax.y*.058)
  const height=at(5)*Math.max(1,T.MathUtils.lerp(.59,.835,T.MathUtils.smoothstep(f,0,.94)*(1-T.MathUtils.smoothstep(f,4,5)))/ratio)
  const dist=height/(2*Math.tan(T.MathUtils.degToRad(12)))
  orbit.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  camera.position.copy(target).addScaledVector(orbit,dist)
  camera.lookAt(target)
  offset.set(1,0,0).applyQuaternion(camera.quaternion)
  camera.position.addScaledVector(offset,at(6)*height*Math.min(ratio,1.94)*.5*(ratio<.85?.69:1))
  camera.updateMatrixWorld()
  if(dof.current){
   dof.current.target?.copy(target)
   dof.current.bokehScale=reduce?0:.08+3.05*T.MathUtils.smoothstep(5.2-height,0,3.3)
  }
  eyes.forEach(({socket,gaze,openLid},index)=>{
   openLid.value=blink
   socket.getWorldPosition(projected).project(camera)
   const dx=pointer.x-projected.x,dy=pointer.y-projected.y
   const near=state.active?Math.max(0,1-Math.hypot(dx*ratio,dy)*2.65):0
   const a=(state.active?Math.tanh(dx*2.18)*.076+(index?-1:1)*near*.031:0)+Math.sin(yaw)*.014
   const b=(state.active?Math.tanh(dy*2.35)*.031:0)+.011
   gaze.x=T.MathUtils.damp(gaze.x,a,18,dt)
   gaze.y=T.MathUtils.damp(gaze.y,b,18,dt)
  })
 })
 return <>
  <hemisphereLight args={['#fff7ef','#d9beb3',1.68]}/>
  <directionalLight position={[4,4,5]} intensity={2.28} color="#ffe1c8"/>
  <directionalLight position={[-4,2,-2]} intensity={3.6} color="#95ceff"/>
  <directionalLight position={[4,0,-3]} intensity={4} color="#ffcc98"/>
  <primitive object={bust}/>
  <EffectComposer multisampling={0}>
    <DepthOfField ref={dof} target={[0,0,0]} worldFocusRange={.09} height={300} bokehScale={2}/>
  </EffectComposer>
 </>
}
