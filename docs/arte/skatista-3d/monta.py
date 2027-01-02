import numpy as np, json, struct, sys
from malha import *
from scipy import ndimage as nd
cls=classe(tex.reshape(-1,3)).reshape(H,W)
v=np.stack([nd.uniform_filter((cls==i).astype(np.float32),7) for i in range(5)],2); cls=v.argmax(2)
# solda
key=np.round(P,3); uniq,vid=np.unique(key,axis=0,return_inverse=True); vid=vid.ravel(); V=uniq.copy(); T=vid[F]; TU=U[F]
ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]; TU=TU[ok]
def normais(V,T):
    fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
    for c in range(3):   # pesa pelo ângulo do canto
        a=V[T[:,(c+1)%3]]-V[T[:,c]]; b_=V[T[:,(c+2)%3]]-V[T[:,c]]; an=np.arccos(np.clip((a*b_).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b_,axis=1),1e-9),-1,1)); np.add.at(N,T[:,c],fn/np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9)*an[:,None])
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
N=normais(V,T)
vol=(np.cross(V[T[:,0]],V[T[:,1]])*V[T[:,2]]).sum()/6; print('volume',round(vol/1000,1),'L')
if vol<0: T=T[:,::-1]; TU=TU[:,::-1]; N=-N
# pesos no Blender, na malha original soldada
def centro(y,dx,x0,x1,tol=2.):
    m=(np.abs(V[:,1]-y)<tol)&(V[:,0]*dx>x0)&(V[:,0]*dx<x1); q=V[m]; return [(q[:,0].min()+q[:,0].max())/2,y,(q[:,2].min()+q[:,2].max())/2]
J={}
J['quadril']=((0,93,-2.6),(0,105,-2.2)); J['coluna']=((0,105,-2.2),(0,124,-2.8)); J['peito']=((0,124,-2.8),(0,146,-3.2)); J['pescoco']=((0,146,-3.2),(0,158,-1.5)); J['cabeca']=((0,158,-1.5),(0,177,-1))
for s,n in((1,'E'),(-1,'D')):
    J['coxa'+n]=((s*8.6,91,-2.8),(s*12.4,51,-1.6)); J['canela'+n]=((s*12.4,51,-1.6),(s*15.3,9.5,-5.4)); J['pe'+n]=((s*15.3,9.5,-5.4),(s*16.3,3,12))
    c1=centro(117.5,s,20,40); pu=centro(99.5,s,30,60); pt=(s*50.3,82.5,pu[2]+1); J['braco'+n]=((s*16.2,138.5,-3.6),(c1[0],c1[1],c1[2])); J['antebraco'+n]=(J['braco'+n][1],tuple(pu)); J['mao'+n]=(tuple(pu),pt)
for k_,(a,b_) in J.items(): print(k_,np.round(a,1),np.round(b_,1),round(float(np.linalg.norm(np.array(a)-np.array(b_))),1))
PAI={'quadril':None,'coluna':'quadril','peito':'coluna','pescoco':'peito','cabeca':'pescoco'}
for n in 'ED': PAI.update({'coxa'+n:'quadril','canela'+n:'coxa'+n,'pe'+n:'canela'+n,'braco'+n:'peito','antebraco'+n:'braco'+n,'mao'+n:'antebraco'+n})
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bl=lambda p:(p[0]/100,-p[2]/100,p[1]/100)
me=bpy.data.meshes.new('m'); me.from_pydata([bl(p) for p in V],[],[tuple(int(i) for i in t) for t in T]); ob=bpy.data.objects.new('c',me); bpy.context.collection.objects.link(ob)
ar=bpy.data.objects.new('a',bpy.data.armatures.new('a')); bpy.context.collection.objects.link(ar); bpy.context.view_layer.objects.active=ar; bpy.ops.object.mode_set(mode='EDIT')
for k_,(a,b_) in J.items(): e=ar.data.edit_bones.new(k_); e.head=bl(a); e.tail=bl(b_)
for k_,q in PAI.items():
    if q: ar.data.edit_bones[k_].parent=ar.data.edit_bones[q]
bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(True); ar.select_set(True); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
OS=[k_ for k_ in J if not k_.startswith('pe') or k_=='peito' or k_=='pescoco']; gi={g.index:g.name for g in ob.vertex_groups}; WT=np.zeros((len(V),len(OS)))
for i,vv in enumerate(ob.data.vertices):
    for g in vv.groups:
        nm=gi[g.group]; nm={'peE':'canelaE','peD':'canelaD'}.get(nm,nm); WT[i,OS.index(nm)]+=g.weight
print('ossos',OS,'sem peso',int((WT.sum(1)<.01).sum()))
# lado certo: perna e braço de um lado não puxam o outro
for i,nm in enumerate(OS):
    if nm[-1] in 'ED' and nm not in('coluna',): s=1 if nm[-1]=='E' else -1; WT[:,i]*=np.clip((V[:,0]*s+2.5)/5,0,1)
# cabeça dura: nada acima do queixo dobra com o pescoço
h=V[:,1]>159; WT[h]=0; WT[h,OS.index('cabeca')]=1
WT/=np.maximum(WT.sum(1,keepdims=True),1e-9)
# refino 1 -> 4, com a curva das normais
def refina(V,N,WT,T,TU):
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.ravel(); a,b_=u.T
    d=V[b_]-V[a]; w1=(d*N[a]).sum(1,keepdims=True); w2=(-d*N[b_]).sum(1,keepdims=True); cosn=(N[a]*N[b_]).sum(1,keepdims=True); m=(V[a]+V[b_])/2-np.where(cosn>.35,1,0)*(w1*N[a]+w2*N[b_])/8
    nn=N[a]+N[b_]; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9); k=len(V); nT=len(T); m0,m1,m2=[k+inv[i*nT:(i+1)*nT] for i in range(3)]
    V2=np.vstack([V,m]); WT2=np.vstack([WT,(WT[a]+WT[b_])/2]); A,B,C=T.T; ua,ub,uc=TU[:,0],TU[:,1],TU[:,2]; uab,ubc,uca=(ua+ub)/2,(ub+uc)/2,(uc+ua)/2
    T2=np.concatenate([np.stack(x,1) for x in((A,m0,m2),(m0,B,m1),(m2,m1,C),(m0,m1,m2))]); TU2=np.concatenate([np.stack(x,1) for x in((ua,uab,uca),(uab,ub,ubc),(uca,ubc,uc),(uab,ubc,uca))])
    return V2,normais(V2,T2),WT2,T2,TU2
V,N,WT,T,TU=refina(V,N,WT,T,TU); print('refinada',len(V),len(T))
# rótulo por ponto
pt=TU.reshape(-1,2); px=np.clip((pt[:,0]*W).astype(int),0,W-1); py=np.clip((pt[:,1]*H).astype(int),0,H-1); c=cls[py,px]; vot=np.zeros((len(V),6)); np.add.at(vot,(T.ravel(),c),1)
x,y,z=V.T; ax=np.abs(x)
PELE,PRETO,VERM,VERDE,BR,TEN=range(6)
def veta(m,cs): vot[np.ix_(np.where(m)[0],cs)]=-1
mao_=(ax>27+np.clip((100-y),0,20)*.25)
veta((y<99)&~mao_,[PELE,PRETO,VERDE]); veta((y>12.5)&(y<99)&~mao_,[VERM]); veta(mao_&(y<108),[PRETO,VERM,VERDE,BR])
veta((y>108)&(y<147),[PRETO,VERM,BR]); veta(y>150,[VERDE]); veta((y>147)&(y<168),[BR]); veta(y>168.5,[PELE,PRETO,BR]); veta((y>150)&(z>7.)&(y<160),[PRETO,VERM]); veta((y>150)&(y<166)&(z>5)&(ax<8),[PRETO]); veta(z>11.9,[PRETO,PELE]) if False else None
e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); import scipy.sparse as sp
A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr(); A.data[:]=1
pro=vot<0; f=np.maximum(vot,0); f/=np.maximum(f.sum(1,keepdims=True),1e-9)
for _ in range(3): f=.5*f+.5*(A@f)/np.maximum(A.sum(1),1); f=np.asarray(f); f[pro]=0
lab=f.argmax(1)
cint=(y>96)&(y<106)&(ax<22)&(lab!=VERDE)&(lab!=PELE); rel=np.clip((y-100.2)/2.4+.5,0,1); f[cint]=0; f[cint,PRETO]=rel[cint]; f[cint,BR]=1-rel[cint]; lab[cint]=np.where(y[cint]>100.2,PRETO,BR)
# tênis: some. Os do app entram no lugar
BARRA=15.; pern=(y<22)&(ax<29); f[pern]=0; rel=np.clip((BARRA-y)/3+.5,0,1); f[pern,TEN]=rel[pern]; f[pern,BR]=1-rel[pern]; lab[pern]=np.where(y[pern]<BARRA,TEN,BR)
# a barra afina um pouco para o tênis aparecer
for s_ in(1,-1):
    m=(V[:,0]*s_>0)&(V[:,1]<40)&(np.abs(V[:,0])<29); q=V[m]; h_=q[:,1]; cx=np.interp(h_,[9.5,51],[15.3,12.4])*s_; cz=np.interp(h_,[9.5,51],[-4.6,-1.6]); k_=np.interp(h_,[14,38],[.8,1]); q[:,0]=cx+(q[:,0]-cx)*k_; q[:,2]=cz+(q[:,2]-cz)*k_; V[m]=q
N=normais(V,T)
for _ in range(3):
    o=np.eye(6)[lab]; viz=np.asarray(A@o); g_=np.asarray(A.sum(1)).ravel(); mais=viz.argmax(1); troca=(viz[np.arange(len(V)),lab]<=.25*g_)&(viz.max(1)>.5*g_); lab[troca]=mais[troca]
# calça: tira o ruído miúdo sem perder volume (vai e volta)
g1=np.asarray(A.sum(1)); calc=(lab==BR)&(V[:,1]<97); peso=calc[:,None]*1.0
for _ in range(7):
    for k_ in(.5,-.53): V=V+k_*peso*(np.asarray(A@V)/g1-V)
# cinto e barra da camisa seguem o quadril; quem estica é a camisa
iq,ic=OS.index('quadril'),OS.index('coluna'); pq=np.interp(V[:,1],[99,107,119],[1,1,0])*((V[:,1]>99)&(lab!=PELE)); mv=WT[:,ic]*pq; WT[:,ic]-=mv; WT[:,iq]+=mv; ip=OS.index('peito'); mv=WT[:,ip]*pq; WT[:,ip]-=mv; WT[:,iq]+=mv
cin=(lab==PRETO)&(V[:,1]<108); WT[cin]=0; WT[cin,iq]=1
firme=np.interp(V[:,1],[86,97],[0,1])*((lab==BR)&(V[:,1]<108)); WT*=(1-firme)[:,None]; WT[:,iq]+=firme
N=normais(V,T)
print('pontos por cor',np.bincount(lab,minlength=6))
np.savez('etapa.npz',f=f,V=V,N=N,WT=WT,T=T,lab=lab,OS=np.array(OS)); json.dump({k_:[list(map(float,a)),list(map(float,b_))] for k_,(a,b_) in J.items()},open('ossos.json','w'))
