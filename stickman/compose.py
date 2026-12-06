from PIL import Image, ImageDraw, ImageFont
B="/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"; R="/usr/share/fonts/opentype/inter/Inter-Bold.otf"
f=lambda p,s: ImageFont.truetype(p,s)
E=["neutral","happy","laughing","smug","sad","crying","angry","shocked","scared","confused","disgusted","embarrassed","in_love","tired","determined","nervous"]
P=["idle","wave","cheer","shrug","point","think","sad","angry","scared","run","facepalm","hands_hips"]
C=[("milo","MILO · main"),("boss","The Boss"),("grandma","Grandma"),("thief","The Thief"),("officer","Officer"),("girl","Lily")]
W=1800; pad=40
def label(d,x,y,t,size=26,fill="#1c1c22"):
    ft=f(R,size); w=d.textlength(t,font=ft); d.text((x-w/2,y),t,font=ft,fill=fill)
cw=(W-2*pad)//8; ch=cw; pw=(W-2*pad)//6; ph=int(pw*600/420)
img=Image.new("RGB",(W,4600),"#fffaf2"); d=ImageDraw.Draw(img)
d.text((pad,40),"MILO",font=f(B,90),fill="#ff7a1a")
d.text((pad+300,58),"Character sheet · demo · built 100% with code (Three.js)",font=f(R,34),fill="#1c1c22")
d.text((pad+300,104),"Same model in every frame. Face, pose and outfit change by one line of code.",font=f(R,26),fill="#6b6b75")
y=190; d.text((pad,y),"16 EMOTIONS",font=f(B,40),fill="#1c1c22"); y+=60
for i,e in enumerate(E):
    x=pad+(i%8)*cw; yy=y+(i//8)*(ch+40)
    img.paste(Image.open(f"cells/e_{e}.png").resize((cw-8,ch-8)),(x+4,yy)); label(d,x+cw/2,yy+ch-4,e.replace("_"," ").upper(),24)
y+=2*(ch+40)+30; d.text((pad,y),"12 POSES",font=f(B,40),fill="#1c1c22"); y+=60
for i,p in enumerate(P):
    x=pad+(i%6)*pw; yy=y+(i//6)*(ph+40)
    img.paste(Image.open(f"cells/p_{p}.png").resize((pw-8,ph-8)),(x+4,yy)); label(d,x+pw/2,yy+ph-4,p.replace("_"," ").upper(),24)
y+=2*(ph+40)+30; d.text((pad,y),"SIDE CHARACTERS (swap every video)",font=f(B,40),fill="#1c1c22"); y+=60
for i,(c,n) in enumerate(C):
    x=pad+i*pw; img.paste(Image.open(f"cells/c_{c}.png").resize((pw-8,ph-8)),(x+4,y)); label(d,x+pw/2,y+ph-4,n.upper(),24,"#ff7a1a" if c=="milo" else "#1c1c22")
y+=ph+60; d.text((pad,y),"3D WORLD",font=f(B,40),fill="#1c1c22"); y+=60
hw=W-2*pad; hh=int(hw*1080/1920); img.paste(Image.open("cells/hero.png").resize((hw,hh)),(pad,y)); y+=hh+40
img.crop((0,0,W,y)).save("MILO_character_sheet.png",optimize=True); print(y)
