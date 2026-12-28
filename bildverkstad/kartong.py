"""Frilägger skokartongen ur fraktsidans foto. Kanterna är utmätta för hand, snöret skiljs ut på färgen."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from pathlib import Path
P=str(Path(__file__).resolve().parent.parent/"apps/webb/public/bilder")+"/"
a=Image.open(P+"paket.webp").convert("RGB"); W,H=a.size
x0,y0=round(.36*W),round(.25*H); c=a.crop((x0,y0,round(.86*W),round(.66*H))); w,h=c.size; k=w/1600
poly=[(163,203),(300,197),(540,194),(740,193),(960,194),(1130,196),(1366,205),(1407,218),(1414,221),(1423,360),(1420,367),(1401,368),(1395,638),(1388,647),(1378,649.5),(780,649.5),(160,645.5),(149,639),(140,366),(118,361),(125,224),(136,217)]
s=3; m=Image.new("L",(w*s,h*s)); ImageDraw.Draw(m).polygon([(x*k*s,y*k*s) for x,y in poly],fill=255); box=np.asarray(m.resize((w,h),Image.LANCZOS),float)/255
rgb=np.asarray(c,float)/255; r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
snore=np.clip((b-r-.02)/.16,0,1); yy,xx=np.mgrid[0:h,0:w]
snore[(yy>212*k)|(yy<40*k)|(xx<150*k)|(xx>1380*k)]=0
vagg=np.asarray(c.filter(ImageFilter.GaussianBlur(40*k/2)),float)/255; vagg[...]=np.median(rgb[int(20*k):int(120*k),int(20*k):int(400*k)].reshape(-1,3),0)
al=np.maximum(box,snore)
ren=np.where((al[...,None]>.02),(rgb-(1-al[...,None])*vagg)/np.maximum(al[...,None],.02),rgb); ren=np.where(box[...,None]>.98,rgb,np.clip(ren,0,1))
# Kanten nere ligger mot det blå blocket: låt inte det blå läcka in
nere=(box>.01)&(box<.98)&(yy>400*k); ren[nere]=rgb[np.clip(yy[nere]-int(6*k),0,h-1),xx[nere]]
# Skuggan görs på samma sätt som under skorna, så att kartong och skor står i samma ljus.
from frilagg import fristall
im=Image.fromarray(fristall((ren*255).round().astype(np.uint8),al.astype(np.float32),1400,luft=.03),"RGBA")
im.save(P+"kartong-fri.webp",quality=90,alpha_quality=95,method=6); print(im.size)
