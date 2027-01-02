"""skatista do TRELLIS -> malha limpa, em centímetros, com uma cor por região. Eixos do app: x esquerda da pessoa, y cima, z frente."""
import json,struct,io,colorsys,sys
import numpy as np
from PIL import Image
ALT=178.
b=open('s.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); base=20+n+8
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; k={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
    o=base+v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(b,t,a['count']*k,o).reshape(-1,k).copy()
p=j['meshes'][0]['primitives'][0]; P=acc(p['attributes']['POSITION']).astype(float); U=acc(p['attributes']['TEXCOORD_0']).astype(float); F=acc(p['indices']).reshape(-1,3).astype(int)
for no in j['nodes']: print(no)
print(P.min(0),P.max(0))
# confere eixo: y cima?
k=ALT/(P[:,1].max()-P[:,1].min()); P=P*k; P[:,1]-=P[:,1].min(); P[:,0]-=(P[:,0].min()+P[:,0].max())/2
print('cm',P.min(0).round(1),P.max(0).round(1))
tex=np.asarray(Image.open('tex.png').convert('RGB')).astype(float)/255; H,W=tex.shape[:2]
def cor(uv):
    x=np.clip((uv[:,0]*W).astype(int),0,W-1); y=np.clip((uv[:,1]*H).astype(int),0,H-1); return tex[y,x]
CL=['pele','preto','vermelho','verde','branco']
def classe(rgb):
    mx=rgb.max(1); mn=rgb.min(1); s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0); r,g,bb=rgb.T; d=np.maximum(mx-mn,1e-6)
    h=np.where(mx==r,((g-bb)/d)%6,np.where(mx==g,(bb-r)/d+2,(r-g)/d+4))*60
    o=np.full(len(rgb),4); o[(s>.28)&(h>75)&(h<175)]=3; o[(s>.35)&(h>=11)&(h<=75)]=0; o[(s>.5)&((h<11)|(h>340))]=2; o[(mx<.2)&(s<.55)]=1; o[mx<.11]=1; return o
if __name__=='__main__':
    c=classe(tex.reshape(-1,3)).reshape(H,W); pal=np.array([(185,129,88),(21,23,26),(224,35,28),(31,143,95),(250,250,245)],'uint8'); Image.fromarray(pal[c]).save('classes.png')
    for y in range(4,178,6):
        m=np.abs(P[:,1]-y)<2.2; q=P[m]; e=q[q[:,0]>0]
        print(y,'x %.1f..%.1f z %.1f..%.1f'%(e[:,0].min(),e[:,0].max(),e[:,2].min(),e[:,2].max()),'meio %.1f %.1f'%((e[:,0].min()+e[:,0].max())/2,(e[:,2].min()+e[:,2].max())/2))
