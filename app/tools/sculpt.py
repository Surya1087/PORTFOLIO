"""Build the clay bust from parametric cross-sections, in portrait pixel space.
Run with numpy and Pillow installed. The PNG is embedded byte for byte, not re-encoded.
"""
import json, struct
from pathlib import Path
import numpy as np
from PIL import Image
from numpy import sin,cos,pi,exp,sqrt,maximum as mx,minimum as mn,abs
out=Path(__file__).resolve().parents[1]/'public'
image=(out/'avatar.png').read_bytes()
source=np.asarray(Image.open(out/'avatar.png').convert('RGB'))
blob=bytearray()
doc=dict(asset={'version':'2.0','generator':'Surya clay portrait lofts'},scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],extensionsUsed=['KHR_materials_unlit'])
def block(data):
    offset=len(blob)
    blob.extend(data)
    blob.extend(bytes(-len(blob)%4))
    doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(data)))
    return len(doc['bufferViews'])-1
doc.update(images=[dict(mimeType='image/png',bufferView=block(image))],textures=[dict(source=0)],materials=[dict(name='Clay portrait',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.84),extensions={'KHR_materials_unlit':{}})])
doc['materials'].append(dict(name='Sculpted clay',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.86),extensions={'KHR_materials_unlit':{}}))
def accessor(a,dtype='<f4'):
    a=np.ascontiguousarray(a,dtype=dtype)
    data=dict(bufferView=block(a.tobytes()),componentType={'<f4':5126,'<u2':5123,'<u4':5125}[dtype],count=len(a),type='SCALAR' if a.ndim==1 else 'VEC'+str(a.shape[1]))
    if data['type']=='VEC3':
        data.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc['bufferViews'][data['bufferView']]['target']=34963 if a.ndim==1 else 34962
    if a.ndim>1 and dtype=='<u2': data['normalized']=True
    doc['accessors'].append(data)
    return len(doc['accessors'])-1
def sat(x):return np.clip(x,0,1)
def smooth(x):
    x=sat(x)
    return x*x*(3-2*x)
def mix(a,b,t):return a+(b-a)*t
def spline(y,rows):
    keys,*values=np.array(rows,dtype=float).T
    i=np.clip(np.searchsorted(keys,y)-1,0,len(keys)-2)
    d=keys[i+1]-keys[i]
    u=sat((y-keys[i])/d)
    for v in values:
        slopes=np.diff(v)/np.diff(keys)
        m=np.r_[slopes[0],(slopes[1:]+slopes[:-1])*.5,slopes[-1]]
        m[1:-1]*=slopes[1:]*slopes[:-1]>0
        yield mix(v[i],v[i+1],smooth(u))+u*(1-u)*d*((1-u)*m[i]-u*m[i+1])
def emit(name,x,y,z,c=1):
    x,y,z,c=np.broadcast_arrays(x,y,z,c)
    h,w=x.shape
    # Closed rings, with a single welded vertex at each pole.
    def flat(*fields):
        a=np.stack(fields,-1)
        return np.vstack((a[0].mean(axis=0),a[1:-1].reshape(-1,len(fields)),a[-1].mean(axis=0)))
    P=flat(x-627,627-y,z)/1254
    color=flat(c,c,c).clip(0,1)
    rings=np.arange(w*(h-2)).reshape(h-2,w)+1
    a=rings[:-1].ravel(); b=np.roll(rings,-1,axis=1)[:-1].ravel()
    start,end=rings[0],rings[-1]
    F=np.concatenate((np.stack((a,a+w,b),1),np.stack((b,a+w,b+w),1),np.stack((start*0,start,np.roll(start,-1)),1),np.stack((end,end*0+len(P)-1,np.roll(end,-1)),1)))
    A,B,C=P[F].transpose(1,0,2)
    if (A*np.cross(B,C)).sum()<0:
        F=F[:,::-1]; A,B,C=C,B,A
    normals=np.cross(B-A,C-A)
    N=np.zeros_like(P)
    for j in range(3):np.add.at(N,F[:,j],normals)
    N/=mx(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
    assert np.isfinite(P).all() and np.linalg.norm(N,axis=1).min()>.99, name
    # Bake the obscured surfaces as per-vertex albedo, keeping direct UVs on
    # the visible front. Avoid interpolating across the eyes and lips at a seam.
    px=P[:,0]*1254+627;py=627-P[:,1]*1254;pz=P[:,2]*1254
    nx,ny,nz=N.T
    side=abs(px-631)
    turn=flat(cos(np.arange(w)[None,:]*2*pi/w)+x*0)[:,0]
    U0=px.copy();V0=py.copy()
    original=source[py.clip(0,1253).astype(int),px.clip(0,1253).astype(int)].astype(float)
    bg=(original[:,1]>original[:,0]+2)&(original[:,1]>original[:,2]+7)&(original[:,1]>95)
    bg &= (side>178)|(py<212)|(py>710)
    clean=(~bg).astype(float)
    paint=original.copy()
    def coat(rgb,strength):
        nonlocal paint
        paint=mix(paint,np.broadcast_to(rgb,paint.shape),sat(strength)[:,None])
    def tone(rgb,k):
        return np.array(rgb)*k[:,None]
    clay=1+.13*nx+.08*ny-.18*mx(-nz,0)
    grain=np.sin(9.4*px+12.3*py+9*pz)
    if name=='Face and cranium':
        # Do not project the mouth, ear or the background onto the nape.
        hide=mx(smooth((.45-turn)/.68),1-clean)
        hide=mx(hide,smooth((py-476)/78)*smooth((696-py)/89)*smooth((side-149)/62))
        hide=mx(hide,(py>690)*smooth((.57-turn)/.44))
        coat(tone([197,127,94],clay*(1-.19*smooth((py-700)/95))+.014*grain),hide)
        temple=smooth((side-207)/16)*smooth((509-py)/65)
        coat(tone([34,35,36],clay),temple)
    elif name.startswith('Ear'):
        coat(tone([212,131,97],clay+.012*grain),mx(1-clean,mx(smooth((.09-turn)/.45),smooth((225-side)/32))))
    elif name.startswith('Hair') or name.startswith('Fringe'):
        k=1+.22*ny-.12*nx+.16*sin(px*.128+py*.05+pz*.079)+.12*grain
        k+=.09*sin((py+pz)*.27+px*.22)
        if name=='Hair crown':
            replace=mx(1-clean,smooth((.47-turn)/.35))
            replace=mx(replace,smooth((py-385)/57))
            replace=mx(replace,smooth((149-py)/92)*smooth((.95-turn)/.25))
        else:
            replace=mx(1-clean,smooth((.1-turn)/.55))
        coat(tone([37,40,44],k),replace)
    elif name=='Neck':
        shade=1-.23*smooth((834-py)/156)
        coat(tone([191,121,86],clay*shade+.012*grain),mx(1-clean,mx(smooth((825-py)/46),smooth((.61-turn)/.57))))
    elif name=='Shirt':
        replace=mx(1-clean,mx(smooth((.6-turn)/.52),smooth((py-1232)/28)))
        replace=mx(replace,(original[:,0]>original[:,2]+23)*1.)
        k=.82+.18*ny+.1*nx+.073*grain+.043*sin(px*.066+py*.039)
        coat(tone([61,61,62],k),replace)
    # One shared index space for both materials, including seam normals.
    tex=np.stack((U0,V0),1).clip(0,1253)/1254
    changed=(abs(paint-original).max(axis=1)>.01)|(py>1252)
    painted=changed[F].any(axis=1)
    rgb=paint.clip(0,255)/255
    linear=np.where(rgb>.04045,((rgb+.055)/1.055)**2.4,rgb/12.92)
    linear*=color
    attrs=dict(POSITION=accessor(P),NORMAL=accessor(N))
    primitives=[]
    for mat,mask in enumerate([~painted,painted]):
        if not mask.any():continue
        if mat==0:
            specific=dict(TEXCOORD_0=accessor(np.rint(tex*65535),'<u2'))
            if color.min()<.999:specific['COLOR_0']=accessor(color)
        else:
            specific=dict(COLOR_0=accessor(linear))
        primitives.append(dict(attributes={**attrs,**specific},indices=accessor(F[mask].ravel(),'<u2' if len(P)<65535 else '<u4'),material=mat))
    idx=len(doc['nodes'])
    doc['nodes'].append(dict(name=name,mesh=idx))
    doc['scenes'][0]['nodes'].append(idx)
    doc['meshes'].append(dict(name=name,primitives=primitives))
    print(name,len(P),len(F))
def grid(n,m,lo,hi):
    return np.linspace(lo,hi,n+1)[:,None],np.arange(m)[None,:]*2*pi/m
# y, left and right silhouettes, front and occipital depths.
skull=[[78,627,629,5,-5],[125,480,785,133,-168],[214,402,855,214,-238],[310,382,874,244,-273],[396,398,863,249,-268],[480,417,850,238,-239],[552,433,837,229,-207],[621,451,817,220,-154],[686,474,795,212,-65],[729,500,770,201,9],[764,543,728,184,59],[796,595,680,160,88],[808,619,655,140,108],[812,635,637,125,124]]
def bone(x,y):
    def bump(u,v,w,h):return exp(-((x-u)/w)**2-((y-v)/h)**2)
    z=24*bump(635,451,38,109)+69*bump(635,522,50,41)+13*bump(635,541,30,17)
    for sign in [-1,1]:
        ex=636+sign*102
        z+=21*bump(635+sign*47,532,22,22)-9*bump(635+sign*38,552,16,9)
        z+=21*bump(636+sign*111,501,70,74)
        z+=17*bump(ex,339,77,32)-15*bump(ex,414,73,49)
        u=(x-ex)/52
        v=(y-416-5*u*u)/33
        z+=19*mx(0,1-u*u-v*v)**1.12
        z+=5*exp(-((v+sqrt(mx(0,1-u*u))+.19)/.21)**2)*smooth((1.1-abs(u))/.3)
        brow=322+23*((x-ex)/82)**2+sign*(x-ex)*.087
        z+=10*exp(-((y-brow)/15)**2-((x-ex)/77)**4)
    u=(x-654)/112
    mid=631-21*u+30*u*u
    e=exp(-u**6)
    z+=31*bump(648,623,122,85)+39*bump(637,735,98,61)
    z+=e*(13*exp(-((y-mid+33)/14)**2)+15*exp(-((y-mid-35)/17)**2)-13*exp(-((y-mid)/19)**2))
    return z
def depth(x,y):
    l,r,f,b=spline(y,skull)
    t=(2*x-r-l)/mx(1,r-l)
    return (f+b)*.5+(f-b)*.5*sqrt(mx(0,1-t*t))+bone(x,y)
y,a=grid(205,208,78,812)
l,r,f,b=spline(y,skull)
x=(r+l)*.5+(r-l)*.5*sin(a)
z=(f+b)*.5+(f-b)*.5*cos(a)+bone(x,y)*smooth(cos(a)*3)
# Fold the UVs into clean cheek texels on the hidden side of the jaw.
behind=mx(0,-cos(a))
emit('Face and cranium',x,y,z,1-.44*behind)
# Ear conchae and raised helices, with volume behind the helix.
for side in [-1,1]:
    q,t=grid(54,80,0,pi)
    y=534-92*cos(q)
    x=632+side*(209-24*(y-534)/92+87*sin(q)*sin(t))
    y=y+side*1.7+sin(t)*sin(q)*8
    z=-9-side*(x-632-side*212)*.75+51*sin(q)*cos(t)
    d=sin(q)*cos(t)
    z-=33*exp(-((y-520)/47)**2-((abs(x-632)-252)/34)**2)*smooth(3*d)
    z+=10*exp(-((d-.47)/.18)**2)
    emit('Ear L' if side<0 else 'Ear R',x,y,z,1-.35*mx(0,-cos(t)))
# Hair occupies the crown and wraps around the nape behind the ears.
cap=[[25,624,690,80,21],[40,566,731,137,-56],[55,521,769,178,-113],[83,471,803,218,-168],[131,394,858,251,-231],[174,366,885,256,-268],[224,342,909,204,-289],[277,346,919,153,-300],[320,343,915,111,-306],[395,370,896,61,-301],[442,388,875,40,-288],[485,406,855,0,-263],[524,431,833,-64,-242],[578,485,778,-151,-222],[604,596,669,-187,-196]]
y,a=grid(96,144,25,604)
l,r,f,b=spline(y,cap)
x=(l+r)*.5+(r-l)*.5*sin(a)
z=(f+b)*.5+(f-b)*.5*cos(a)
# Curved ridges following the growth direction at the sides and back.
wave=sin(26*a+.021*y)+.37*sin(51*a+.046*y)
z+=wave*4*cos(a);x+=wave*3*sin(a)
back=smooth((.19-cos(a))/.21)
emit('Hair crown',x,y,z,1-back*(.34+.093*wave))
# Swept bangs with rounded tips traced in the source view.
locks=[
 [(534,62,1),(484,102,28),(418,151,26),(358,188,1)],
 [(549,83,1),(445,166,43),(374,219,33),(329,260,1)],
 [(543,83,1),(481,158,51),(440,248,37),(396,311,1)],
 [(554,82,1),(522,174,45),(497,261,35),(466,313,1)],
 [(544,85,1),(558,179,17),(575,233,15),(604,269,1)],
 [(553,66,1),(580,139,45),(636,231,29),(690,291,1)],
 [(562,48,1),(626,115,55),(675,178,49),(719,214,1)],
 [(571,53,1),(670,98,56),(741,182,46),(813,289,1)],
 [(681,46,1),(761,108,38),(808,230,39),(835,312,1)],
 [(773,100,1),(852,160,31),(888,222,23),(921,296,1)]]
for k,path in enumerate(locks):
    u,a=grid(37,24,0,3)
    rows=[[i,*p] for i,p in enumerate(path)]
    def center(t):return list(spline(t,rows))
    cx,cy,w=center(u)
    dx,dy,_=[j-i for i,j in zip(center(u-.004),center(u+.004))]
    norm=mx(.001,np.hypot(dx,dy))
    x=cx+w*sin(a)*dy/norm
    y=cy-w*sin(a)*dx/norm
    l,r,f,b=spline(y,cap)
    outer=(f+b)/2+(f-b)/2*sqrt(mx(0,1-((2*x-r-l)/(r-l))**2))
    z=mx(outer,depth(x,y))+w*.83*cos(a)+5
    emit('Fringe %02d'%k,x,y,z,1-.3*mx(-cos(a),0))
# Neck and shirt are independent closed lofts, so turning the head reveals a nape.
for name,rows in [
 ('Neck',[[489,8,-48],[581,111,-39],[704,118,-24],[806,104,-20],[892,107,-16],[945,128,-9],[1001,152,-4],[1046,151,-3]]),
 ('Shirt',[[948,143,-8],[956,158,-7],[982,191,-6],[1016,300,-4],[1046,383,-4],[1093,441,-5],[1161,476,-6],[1254,505,-6],[1360,516,-6],[1370,509,-6]])]:
    y,a=grid(76,128,rows[0][0],rows[-1][0])
    w,offset=spline(y,rows)
    x=631+w*sin(a)
    if name=='Neck':
        z=offset+w*1.04*cos(a)
    else:
        z=offset+(w*.39+125)*cos(a)
        y=y+96*mx(cos(a),0)**2*exp(-((y-948)/119)**2)
    emit(name,x,y,z,1-.28*mx(0,-cos(a)))
doc['buffers']=[dict(byteLength=len(blob))]
meta=json.dumps(doc,separators=(',',':')).encode()
meta+=b' '*(-len(meta)%4)
data=struct.pack('<4sIII4s',b'glTF',2,len(meta)+len(blob)+28,len(meta),b'JSON')
(out/'Surya.glb').write_bytes(data+meta+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
