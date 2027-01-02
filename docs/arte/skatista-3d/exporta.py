import numpy as np, json, struct
d=np.load('etapa.npz'); V,N,WT,T,lab,f=[d[k] for k in('V','N','WT','T','lab','f')]; OS=list(d['OS']); J=json.load(open('ossos.json'))
TEN=5
# corte na divisa das cores
ponto={}; nv,nn,nw=[],[],[]; base=len(V)
def corta(a,b):
    k=(min(a,b),max(a,b))
    if k not in ponto:
        a,b=k; la,lb=lab[a],lab[b]; da=f[a,la]-f[a,lb]; db=f[b,lb]-f[b,la]; t=da/(da+db) if da>0 and db>0 else .5; t=min(.8,max(.2,t))
        ponto[k]=base+len(nv); nv.append(V[a]*(1-t)+V[b]*t); n=N[a]*(1-t)+N[b]*t; nn.append(n/np.linalg.norm(n)); nw.append(WT[a]*(1-t)+WT[b]*t)
    return ponto[k]
tri=[]; linhas=set()
for a,b,c in T:
    L=[lab[a],lab[b],lab[c]]
    if L[0]==L[1]==L[2]: tri.append((a,b,c,L[0])); continue
    if len(set(L))==2:
        q=(a,b,c); k=[i for i in range(3) if L.count(L[i])==1][0]; p,q1,q2=q[k],q[(k+1)%3],q[(k+2)%3]; m1,m2=corta(p,q1),corta(p,q2)
        tri+=[(p,m1,m2,lab[p]),(m1,q1,q2,lab[q1]),(m1,q2,m2,lab[q1])]; linhas.add((min(m1,m2),max(m1,m2)))
    else:
        m=[corta(a,b),corta(b,c),corta(c,a)]; g=base+len(nv); nv.append((V[a]+V[b]+V[c])/3); n=N[a]+N[b]+N[c]; nn.append(n/np.linalg.norm(n)); nw.append((WT[a]+WT[b]+WT[c])/3)
        tri+=[(a,m[0],g,lab[a]),(a,g,m[2],lab[a]),(b,m[1],g,lab[b]),(b,g,m[0],lab[b]),(c,m[2],g,lab[c]),(c,g,m[1],lab[c])]
        for x in m: linhas.add((min(x,g),max(x,g)))
V=np.vstack([V,nv]); N=np.vstack([N,nn]); WT=np.vstack([WT,nw]); tri=np.array(tri)
# alisa a linha da divisa
viz={}
for a,b in linhas: viz.setdefault(a,[]).append(b); viz.setdefault(b,[]).append(a)
for _ in range(8):
    nV=V.copy()
    for a,bs in viz.items():
        if len(bs)==2: nV[a]=V[a]*.5+(V[bs[0]]+V[bs[1]])*.25
    V=nV
tri=tri[tri[:,3]!=TEN]
# tira retalhos miúdos de cor
print('triângulos',len(tri),'por cor',np.bincount(tri[:,3]))
face=np.unique(tri[tri[:,3]==0][:,:3]); fv=V[face]
for s in(1,-1):
    cx,cy=s*3.5,161.9; m=(np.abs(fv[:,0]-cx)<2.6)&(np.abs(fv[:,1]-cy)<2.8)&(fv[:,2]>2); q=fv[m]; A_=np.c_[q[:,0]-cx,q[:,1]-cy,np.ones(len(q)),(q[:,0]-cx)**2,(q[:,1]-cy)**2]; co_,*_=np.linalg.lstsq(A_,q[:,2],rcond=None); zz=lambda a,b:co_@np.array([a,b,1,a*a,b*b])
    nn_=np.array([-co_[0],-co_[1],1]); nn_/=np.linalg.norm(nn_); k0=len(V); NP=18; P_=[(0,0)]+[(.82*np.cos(t),1.25*np.sin(t)) for t in np.linspace(0,2*np.pi,NP,endpoint=False)]
    V=np.vstack([V,[[cx+a,cy+b,zz(a,b)+.6] for a,b in P_]]); N=np.vstack([N,np.tile(nn_,(NP+1,1))]); w_=np.zeros((NP+1,len(OS))); w_[:,OS.index('cabeca')]=1; WT=np.vstack([WT,w_])
    tri=np.vstack([tri,[[k0,k0+1+i,k0+1+(i+1)%NP,1] for i in range(NP)]])
# na lista, primeiro as pernas, depois tronco e braços, por último a cabeça: cada etapa desenha até um ponto
alt=V[tri[:,:3]].mean(1); cab=(alt[:,1]>146)&(np.abs(alt[:,0])<13)&(tri[:,3]!=3); per=~cab&((tri[:,3]==4)|((tri[:,3]==1)&(alt[:,1]<115))); tri=np.vstack([tri[per],tri[~cab&~per],tri[cab]]); nPernas=int(per.sum())*3; nCorpo=int((~cab).sum())*3; print('pernas',nPernas//3,alt[per][:,1].min().round(1),alt[per][:,1].max().round(1),np.abs(alt[per][:,0]).max().round(1))
# pontos separados por cor
chave=tri[:,:3]*8+tri[:,3:4]; u,inv=np.unique(chave.ravel(),return_inverse=True); vi=u//8; co=u%8; I=inv.reshape(-1,3).astype('<u2'); assert len(u)<65535
pos=V[vi]; nor=N[vi]; wt=WT[vi]
top=np.argsort(-wt,1)[:,:4]; w4=np.take_along_axis(wt,top,1); w4/=w4.sum(1,keepdims=True)
wq=np.round(w4*255).astype(int); wq[:,0]+=255-wq.sum(1)
# ordem dos triângulos pensada na compressão
I=np.vstack([p_[np.argsort(p_.min(1),kind='stable')] for p_ in np.split(I,[nPernas//3,nCorpo//3])])
mn,mx=pos.min(0),pos.max(0)
bufs=[]; views=[]; accs=[]
def poe(arr,comp,tipo,alvo,extra=None,norm=False,passo=0):
    by=arr.tobytes(); st=arr.strides[0] if arr.ndim>1 else None; off=sum(len(x) for x in bufs); bufs.append(by+b'\0'*(-len(by)%4)); v={'buffer':0,'byteOffset':off,'byteLength':len(by),'target':alvo} if alvo else {'buffer':0,'byteOffset':off,'byteLength':len(by)}
    if passo: v['byteStride']=passo
    views.append(v); a={'bufferView':len(views)-1,'componentType':comp,'count':len(arr) if arr.ndim>1 else arr.size,'type':tipo}
    if norm: a['normalized']=True
    a.update(extra or {}); accs.append(a); return len(accs)-1
M=json.dumps
COR=[(185,129,88),(21,23,26),(224,35,28),(31,143,95),(250,250,245)]
cor=np.array([c+(255,) for c in COR],'u1')[co]
n8=np.zeros((len(pos),4),'i1'); n8[:,:3]=np.round(nor*127)
at={'POSITION':poe(np.c_[np.round(pos*100),np.zeros(len(pos))].astype('<i2'),5122,'VEC3',34962,{'min':[int(round(x*100)) for x in mn],'max':[int(round(x*100)) for x in mx]},passo=8),
'NORMAL':poe(n8,5120,'VEC3',34962,norm=True,passo=4),'COLOR_0':poe(cor,5121,'VEC4',34962,norm=True),'JOINTS_0':poe(top.astype('u1'),5121,'VEC4',34962),'WEIGHTS_0':poe(wq.astype('u1'),5121,'VEC4',34962,norm=True)}
idx=poe(I.reshape(-1),5123,'SCALAR',34963)
PAI={'quadril':None,'coluna':'quadril','peito':'coluna','pescoco':'peito','cabeca':'pescoco'}
for n in 'ED': PAI.update({'coxa'+n:'quadril','canela'+n:'coxa'+n,'braco'+n:'peito','antebraco'+n:'braco'+n,'mao'+n:'antebraco'+n})
# osso em repouso: origem na cabeça do osso, y ao longo dele, z para a frente
def quadro(k):
    a,b=np.array(J[k][0]),np.array(J[k][1]); y=(b-a)/np.linalg.norm(b-a)
    if k in('quadril','cabeca'): y=np.array([0,1.,0])
    z=np.array([0,0,1.])-y*y[2]; z/=np.linalg.norm(z); x=np.cross(y,z); m=np.eye(4); m[:3,0],m[:3,1],m[:3,2],m[:3,3]=x,y,z,a; return m
R={k:quadro(k) for k in OS}; ibm=np.stack([(np.linalg.inv(R[k])@np.diag([.01,.01,.01,1])).T for k in OS]).astype('<f4'); ib=poe(ibm.reshape(len(OS),16),5126,'MAT4',None)
nos=[]
for k in OS:
    m=R[k] if not PAI[k] else np.linalg.inv(R[PAI[k]])@R[k]; nos.append({'name':k,'matrix':[float(round(x,6)) for x in m.T.ravel()],'extras':{'tam':round(float(np.linalg.norm(np.array(J[k][1])-np.array(J[k][0]))),3)}})
for i,k in enumerate(OS):
    f_=[OS.index(c) for c in OS if PAI[c]==k]
    if f_: nos[i]['children']=f_
nos.append({'name':'skatista','mesh':0,'skin':0})
js={'asset':{'version':'2.0','generator':'Shunskating, coordenação'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[0,len(OS)]}],'nodes':nos,'meshes':[{'name':'skatista','primitives':[{'attributes':at,'indices':idx,'material':0,'extras':{'pernas':nPernas,'corpo':nCorpo}}]}],'materials':[{'name':'tinta','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':1}}],'skins':[{'joints':list(range(len(OS))),'inverseBindMatrices':ib,'skeleton':0}],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':sum(len(x) for x in bufs)}]}
jb=M(js,ensure_ascii=False,separators=(',',':')).encode(); jb+=b' '*(-len(jb)%4); bb=b''.join(bufs)
g=struct.pack('<III',0x46546C67,2,12+8+len(jb)+8+len(bb))+struct.pack('<II',len(jb),0x4E4F534A)+jb+struct.pack('<II',len(bb),0x004E4942)+bb
open('skatista.glb','wb').write(g); import gzip; print('pontos',len(pos),'GLB',len(g)//1024,'KB, compactado',len(gzip.compress(g,9))//1024,'KB')
