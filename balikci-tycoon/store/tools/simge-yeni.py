from PIL import Image
import math,sys
N=64
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
im=Image.new('RGB',(N,N)); P=im.load()
def put(x,y,c):
    x=int(x);y=int(y)
    if 0<=x<N and 0<=y<N: P[x,y]=hx(c) if isinstance(c,str) else c
# gök: gün batımı kuşakları
sky=['#2a3f7a','#3d4d8c','#5d5a98','#8a6598','#b8708c','#dd8276','#f29a62','#fbb75c','#ffd06a']
for y in range(46):
    for x in range(N):
        t=y/45*(len(sky)-1); i=int(t); f=t-i
        c=sky[i]
        if i+1<len(sky) and f>0.5 and ((x+y)%2==0 or f>0.78): c=sky[i+1]
        put(x,y,c)
# güneş
for y in range(N):
    for x in range(N):
        d=math.hypot(x-33,y-40)
        if y<46 and d<20: put(x,y,'#ffe9a0' if d<17.5 else '#ffdc84')
# karşı dağlar
for x in range(N):
    h=int(5+3*math.sin(x*0.16+0.6)+2.2*math.sin(x*0.37+2)); 
    for y in range(46-h,46): put(x,y,'#7a4a6e' if y>46-h else '#96587a')
# deniz
for y in range(46,N):
    for x in range(N):
        c='#1f6f8f' if y<51 else '#18597c' if y<57 else '#124763'
        w=[17,15,0,16,12,0,13,9,0,11,7,0,8,0,6,0,4,0][y-46]
        if w and abs(x-33+((y*5)%7-3))<w: c='#ffcf7a' if y<53 else '#e8a25e'
        if (x+y*5)%17<4 and y%4==1: c='#4fa6bf'
        put(x,y,c)
KK=0.86
def G(p): return ((p[0]-32)*KK+31.5,(p[1]-32)*KK+33)
A,B,C,D=[G(q) for q in ((9,45),(24,50),(38,40),(55,20))]
def bez(t):
    u=1-t; return tuple(u**3*A[i]+3*u*u*t*B[i]+3*u*t*t*C[i]+t**3*D[i] for i in (0,1))
def thick(t): return thick0(t)*KK
def thick0(t):
    if t<0.1: return 1.8+t*18
    if t<0.62: return 3.6+ (t-0.1)/0.52*7.6
    if t<0.86: return 11.2
    return 11.2*math.sqrt(max(0,1-((t-0.86)/0.14)**2))
pts=[(k/400,)+bez(k/400) for k in range(401)]
B_={}
for y in range(N):
    for x in range(N):
        best=None
        for t,px,py in pts:
            d=(x+.5-px)**2+(y+.5-py)**2
            if best is None or d<best[0]: best=(d,t,px,py)
        d,t,px,py=best; d=math.sqrt(d)
        t2=min(1,t+0.001); q=bez(min(1,t+0.01)); p0=bez(max(0,t-0.01)); dx,dy=q[0]-p0[0],q[1]-p0[1]; L=math.hypot(dx,dy) or 1
        s=((x+.5-px)*dy-(y+.5-py)*dx)/L   # + : sırt tarafı
        if d<=thick(t): B_[(x,y)]=(t,s/ max(1,thick(t)))
def col(t,v):
    if v>0.62: return '#1f3f66'
    if v>0.34: return '#2f5f8c'
    if v>0.18: return '#4f86ae'
    if v>0.02: return '#8fd0e0' if t<0.72 else '#a8c4d4'
    if v>-0.3: return '#f4fbff'
    if v>-0.62: return '#d3e2ea'
    return '#a9c0ce'
# kuyruk
tail=set()
def poly(ps):
    ps=[G(q) for q in ps]
    s=set()
    for y in range(N):
        for x in range(N):
            c=False;n=len(ps);j=n-1
            for i in range(n):
                xi,yi=ps[i];xj,yj=ps[j]
                if (yi>y+.5)!=(yj>y+.5) and x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi: c=not c
                j=i
            if c: s.add((x,y))
    return s
tail=poly([(13,46),(3,33),(1,36),(5,44),(1,52),(3,56),(9,52),(14,49)])
fin=poly([(31,35),(25,27),(33,29),(40,30)])      # sırt yüzgeci
fin2=poly([(37,49),(35,57),(42,52),(44,46)])     # karın yüzgeci
body=set(B_)
allp=body|tail|fin|fin2
cap=poly([(38,14),(41,5),(50,1),(58,4),(61,10),(59,15),(52,11),(45,13)])
vis=poly([(43,15),(53,11),(62,15),(63,18),(56,16),(46,18)])
allp|=cap|vis
for (x,y) in allp:                                 # kontur
    for a in (-1,0,1):
        for b in (-1,0,1):
            if (x+a,y+b) not in allp: put(x+a,y+b,'#0f1c30')
for (x,y) in tail: put(x,y,'#2f5f8c' if y<45 else '#4f86ae')
for (x,y) in tail:
    if (x-1,y) not in tail or (x,y-1) not in tail: put(x,y,'#6fa6c8')
for (x,y) in fin: put(x,y,'#e8762a' if y>30 else '#ffa24a')
for (x,y) in fin2: put(x,y,'#e8762a' if y<51 else '#ffa24a')
for p,(t,v) in B_.items(): put(p[0],p[1],col(t,v))
# yan parıltılar
for p,(t,v) in B_.items():
    if 0.2<t<0.7 and -0.12<v<0.0 and int(t*60)%5==0: put(p[0],p[1],'#8fd0e0')
# solungaç
for p,(t,v) in B_.items():
    if 0.70+0.03*(1-v*v)<t<0.73+0.03*(1-v*v) and -0.55<v<0.4: put(p[0],p[1],'#8aa6b8')
# göz
ex,ey=46.4,26
for y in range(N):
    for x in range(N):
        d=math.hypot(x+.5-ex,y+.5-ey)
        if d<5.2: put(x,y,'#0f1c30')
        if d<4.3: put(x,y,'#ffffff')
        if math.hypot(x+.5-ex-.8,y+.5-ey+0.2)<2.9: put(x,y,'#14202e')
for x,y in ((46,24),(47,24),(46,25),(47,25),(48,27)): put(x,y,'#ffffff')
for x,y in ((42,33),(43,33),(41,32),(42,32),(43,32)): put(x,y,'#f29a9a')
for x,y in ((46,34),(47,35),(48,35),(49,35),(50,34),(51,33),(52,32),(53,31),(53,30)): put(x,y,'#0f1c30')
for x,y in ((48,34),(49,34),(50,33),(51,32)): put(x,y,'#d8485e')
cy=max(y for x,y in cap)
for (x,y) in cap: put(x,y,'#f7f2e4' if y<11 else '#e2d8c0')
for (x,y) in cap:
    if x<41: put(x,y,'#cfc4aa')
for (x,y) in vis: put(x,y,'#16283f' if (x,y+1) not in vis else '#2f5a86' if (x,y-1) not in vis else '#1f3a5a')
for (x,y) in cap:
    if y>=14: put(x,y,'#1f3a5a')
for x,y in ((49,8),(48,9),(50,9),(49,10),(49,11),(49,12),(47,11),(51,11),(47,12),(51,12),(48,13),(50,13),(49,13)): put(x,y,'#ffc93c')
# sıçrama tacı
def dam(x,y,h):
    for k in range(h): put(x,y+k,'#ffffff' if k<2 else '#bfe8f4')
for x,y,h in ((5,53,4),(9,50,3),(13,55,3),(18,54,4),(23,56,3),(28,53,4),(32,56,3),(36,54,3),(21,51,2),(3,49,2),(38,50,2),(8,57,3),(26,58,2)): dam(x,y,h)
for x in range(1,42):
    a=57+(1 if (x//3)%2 else 0); put(x,a,'#ffffff'); put(x,a+1,'#bfe8f4'); 
    if (x//3)%3==0: put(x,a+2,'#7fc4d8')
im.save('./simge64.png')
for s in (512,1024): im.resize((s,s),0).save(f'./simge-{s}.png')
