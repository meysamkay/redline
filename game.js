import * as T from './assets/three.js'
const {instance}=await WebAssembly.instantiate(await (await fetch('engine.wasm?v=2')).arrayBuffer())
const {drive,lateral,rival}=instance.exports
const $=id=>document.getElementById(id),pi=Math.PI,{sin,cos,min,max,abs}=Math
let seed=312
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.08,950)
scene.fog=new T.FogExp2(0xfd9989,.0049)
const loader=new T.TextureLoader()
const [clouds,paving,grain,rough,cliff,stone]=await Promise.all([
 'assets/sky.jpg','assets/paving.jpg','assets/grain.jpg','assets/rough.jpg','assets/cliff.jpg','assets/stone.jpg'
].map(url=>loader.loadAsync(url)))
for(const map of [paving,grain,rough,cliff,stone]){
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 map.repeat.setScalar(map===cliff||map===stone?5:3)
}
for(const map of [clouds,paving,cliff])map.colorSpace=T.SRGBColorSpace
clouds.mapping=T.EquirectangularReflectionMapping
const lighting=texture(1024,512,(c,w,h)=>c.drawImage(clouds.image,0,0,w,h))
lighting.mapping=T.EquirectangularReflectionMapping
scene.environment=lighting
const sky=texture(4096,1400,(c,w,h)=>{
 c.drawImage(clouds.image,0,375,4096,1900,0,0,w,h)
 const tint=c.createLinearGradient(0,0,0,500)
 tint.addColorStop(0,'#36225655');tint.addColorStop(.6,'#ff85462a');tint.addColorStop(1,'#ff905a80')
 c.fillStyle=tint;c.fillRect(0,0,w,h)
 const x=2530,y=326
 const g=c.createRadialGradient(x,y,10,x,y,290)
 g.addColorStop(0,'#fffedc');g.addColorStop(.18,'#ffb643cc');g.addColorStop(1,'#ffa95000')
 c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fffaed';c.beginPath();c.arc(x,y,22,0,7);c.fill()
})
scene.background=sky
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const reflection=new T.WebGLRenderTarget(512,288)
const mirror=new T.PerspectiveCamera()
cam.far=470
function wetSurface(mat,amount){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.mirrorMap={value:reflection.texture}
  shader.vertexShader='varying vec4 projected;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n projected=gl_Position;')
  shader.fragmentShader='uniform sampler2D mirrorMap; varying vec4 projected;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 coord=projected.xy/projected.w*vec2(.5,-.5)+.5;
   vec2 offset=(texture2D(normalMap,vNormalMapUv).rg-.5)*vec2(.06,.42);
   float dist=length(vViewPosition);
   float strength=${amount.toFixed(3)}*smoothstep(2.,20.,dist)*(1.-smoothstep(90.,190.,dist));
   vec3 reflected=texture2D(mirrorMap,coord+offset).rgb;
   outgoingLight=mix(outgoingLight,reflected,strength);
   #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=>String(amount)
 return mat
}
const asphalt=texture(2048,2048,(c,w,h)=>{
 c.scale(2,2)
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)c.drawImage(paving.image,i*1024/3,j*1024/3,1024/3,1024/3)
 c.fillStyle='#13182765';c.fillRect(0,0,w,h)
 for(let i=0;i<4;i++)for(let j of [-1,1]){
  const x=176+i*224+j*54,g=c.createLinearGradient(x-28,0,x+28,0)
  g.addColorStop(0,'#18152600');g.addColorStop(.5,'#18152642');g.addColorStop(1,'#18152600')
  c.fillStyle=g;c.fillRect(x-28,0,56,h)
 }
 c.fillStyle='#f2e2d7'
 for(let x of [50,968])c.fillRect(x,0,6,h)
 for(let x of [288,736])for(let y of [0,512])c.fillRect(x,y,9,205)
 c.fillStyle='#ffbd42';for(let x of [502,517])c.fillRect(x,0,6,h)
 for(let i=0;i<18000;i++){
  c.fillStyle='#28243270';c.fillRect(rand()*1024,rand()*1024,rand()*2,rand()*3)
 }
 for(let x of [0,1024]){
  let g=c.createLinearGradient(x,0,x?930:94,0);g.addColorStop(0,'#080911ce');g.addColorStop(1,'#10121d00')
  c.fillStyle=g;c.fillRect(x?930:0,0,95,1024)
 }
})
asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=8
const windows=texture(512,1024,(c,w,h)=>{
 c.fillStyle='#141724';c.fillRect(0,0,w,h)
 for(let j=0;j<h;j+=32){
  let floor=rand()
  for(let i=0;i<w;i+=32){
   const lit=rand()<floor*.33
   c.fillStyle=lit?['#f6ca8f','#c7daef','#eea86d'][Math.floor(rand()*3)]:'#444e62'
   c.fillRect(i,j,29,24);c.fillStyle='rgba(20,26,40,'+(rand()*.6)+')';c.fillRect(i,j+4,29,20)
   c.fillStyle='#101322a1';c.fillRect(i+14,j,1,24);c.fillRect(i,j+19,29,5)
   if(rand()<.5)c.fillRect(i,j,29,rand()*18)
  }
  c.fillStyle='#656777';c.fillRect(0,j+25,w,1)
 }
})
const basicCity=new T.MeshStandardMaterial({map:windows,emissiveMap:windows,emissive:0x837570,metalness:.54,roughness:.26})
const basic=color=>new T.MeshBasicMaterial({color}),lit=color=>new T.MeshStandardMaterial({color,roughness:.64})
const light=new T.DirectionalLight(0xffcf90,2.3);light.position.set(-50,28,-70);scene.add(light,new T.HemisphereLight(0xffedf9,0x9986aa,1.18))
light.castShadow=true;light.shadow.mapSize.set(1536,1536)
Object.assign(light.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:.1,far:175})
light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.00025;light.shadow.normalBias=.025
scene.add(light.target)
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat);parent.add(o);o.position.set(x,y,z);return o
}
const routes=[
 ['Pacific Run',3200,'none'],['Alpine Pass',2700,'saturate(.7) hue-rotate(185deg)'],['Neon Express',4400,'brightness(.75) hue-rotate(282deg) saturate(1.6)'],['Mesa Ridge',2400,'sepia(.35) saturate(1.35)']]
const cars=[
 ['Ford Mustang GT',0xff4908,1,1],['Nissan GT-R',0x1564ec,1.08,.94],['Porsche 911',0xffbc09,.97,1.16],['Chevrolet Corvette C8',0xe52e46,1.13,.9]]
let track=Number(localStorage.routeIndex)||0,model=Number(localStorage.carIndex)||0,length=routes[track][1]
const road=s=>instance.exports.road(s,track),curve=s=>instance.exports.curve(s,track)
const angle=s=>Math.atan((road(s+1)-road(s-1))/2)
const cube=new T.BoxGeometry(),black=lit(0x10101b),metal=lit(0x646079),lamp=basic(0xfff3bc),red=basic(0xff3a18),concrete=new T.MeshStandardMaterial({map:texture(512,128,c=>{
 c.drawImage(paving.image,0,0,512,128)
 c.fillStyle='#dcd6c256';c.fillRect(0,0,512,128)
 c.fillStyle='#29293060';c.fillRect(0,0,4,128);c.fillRect(0,105,512,23)
 for(let x of [36,476])for(let y of [22,86]){
  c.fillStyle='#38373a';c.beginPath();c.arc(x,y,3,0,7);c.fill()
 }
}),roughness:.86}),leaf=basic(0x211e32)
const city=basicCity,ground=basic(0x423b54)
const firGeo=new T.PlaneGeometry()
const firMat=new T.MeshStandardMaterial({side:T.DoubleSide,alphaTest:.48,roughness:1,map:texture(512,1024,c=>{
 let rng=11
 function random(){return (rng=rng*16807%2147483647)/2147483647}
 c.fillStyle='#412d25';c.fillRect(251,32,10,992)
 function twig(x,y,r,a,n){
  const u=x+cos(a)*r,v=y+sin(a)*r
  c.strokeStyle=['#203b34','#2d443b','#162f29','#3c5045'][Math.floor(random()*4)]
  c.lineWidth=1.8+n
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  if(!n)return
  for(let j=1;j<7;j++)twig(x+(u-x)*j/7,y+(v-y)*j/7,r*(.22+random()*.24),a+(j%2?1:-1)*(.28+random()*.9),n-1)
 }
 for(let i=0;i<175;i++){
  const y=20+i*5
  for(let k of [0,1])twig(256,y,(25+y*.18)*(.38+.62*random()),k?pi-random()*.65:random()*.65,3)
 }
})})
const worlds=[]
function selectWorld(){
 worlds.forEach(w=>w.visible=false)
 length=routes[track][1]
 $('route').textContent=routes[track][0].toUpperCase()
 scene.background=sky
 scene.backgroundIntensity=track===2?.22:1
 basicCity.emissive.set(track===2?0xb298f9:0x837570)
 light.color.set([0xffcf90,0xfff4e3,0x977bff,0xffc680][track])
 scene.fog.color.set([0xffbc95,0xbacbde,0x573375,0xfbab71][track])
 if(!worlds[track]){
  const w=new T.Group()
  worlds[track]=w;scene.add(w);buildWorld(w)
 }
 worlds[track].visible=true
}
function buildWorld(scene){
seed=312+track
const peak=new T.DodecahedronGeometry(1,4),pine=new T.ConeGeometry(1,1,7)
const sign=new T.MeshBasicMaterial({map:texture(512,152,c=>{
 c.fillStyle='#095444';c.fillRect(0,0,512,152)
 c.strokeStyle='#fff9e8';c.lineWidth=5;c.strokeRect(7,7,498,138)
 c.fillStyle='#fff9e8';c.font='bold 43px sans-serif';c.fillText(routes[track][0],30,69)
 c.font='bold 23px sans-serif';c.fillText('ROUTE  0'+(track+1)+'    /    EXPRESS',32,112)
 c.font='bold 86px sans-serif';c.fillText('↑',409,105)
})})
const points=peak.attributes.position
for(let j=0;j<points.count;j++){
 const x=points.getX(j),y=points.getY(j),z=points.getZ(j)
 const k=.94+.085*sin(x*16+y*7)*cos(z*9)+.045*sin(y*39+z*24)
 points.setXYZ(j,x*k,y*k,z*k)
}
peak.computeVertexNormals()
const rock=new T.MeshStandardMaterial({color:track===3?0xe69669:0x8c8990,map:cliff,normalMap:stone,roughness:.92}),snow=lit(0xe1edff),neon=basic(0xff3388)
function ribbon(offset,width,y,mat){
 let pos=[],uv=[],idx=[]
 for(let s=-100,i=0;s<=length+400;s+=2,i+=2){
  for(let j of [0,1]){pos.push(road(s)+offset+(j-.5)*width,y,-s);uv.push(j,s/18)}
  if(i)idx.push(i-2,i-1,i,i,i-1,i+1)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const o=mesh(scene,g,mat);o.receiveShadow=true;o.layers.set(1)
}
ribbon(0,18,0,wetSurface(new T.MeshStandardMaterial({map:asphalt,roughnessMap:rough,normalMap:grain,normalScale:new T.Vector2(.48,.48),roughness:.66,metalness:.22}),[.19,.095,.5,.065][track]))
ribbon(36,56,-.1,ground)
const ripple=grain.clone();ripple.repeat.set(11,9)
ribbon(-240,470,-2,wetSurface(new T.MeshStandardMaterial({color:0x385467,normalMap:ripple,normalScale:new T.Vector2(.3,1.3),roughness:.25,metalness:.35}),.68))
const frond=new T.BufferGeometry(),verts=[]
for(let i=0;i<16;i++){
 let a=i*2.4,l=2.6+rand()*2.5,h=1+rand()*2
 const p=(t,w)=>[cos(a)*t*l-sin(a)*w,sin(t*2.8)*h-t*t*1.65,sin(a)*t*l+cos(a)*w]
 for(let j=0;j<18;j++){
  let t=j/18
  for(let sign of [-1,1])verts.push(...p(t,0),...p(t+.15,sign*sin(t*pi)*.54),...p(t+.054,0))
 }
}
frond.setAttribute('position',new T.Float32BufferAttribute(verts,3));leaf.side=T.DoubleSide
const trunk=new T.CylinderGeometry(.12,.31,1,7),dummy=new T.Object3D()
for(let start=-80;start<length+360;start+=80){
 const batches=new Map()
 function put(mat,x,y,z,w,h,d,a=0,geo=cube){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,0);dummy.updateMatrix()
  if(!batches.has(mat))batches.set(mat,new Map())
  const m=batches.get(mat);if(!m.has(geo))m.set(geo,[]);m.get(geo).push(dummy.matrix.clone())
 }
 for(let s=start;s<start+80;s+=4)for(let k of [-1,1]){
  let a=angle(s),x=road(s)+k*8.84,z=-s,d=4.06/cos(a)
  if(s>=0&&s%400===80&&k===1){
   for(let side of [-1,1])put(metal,road(s)+side*8.52,4,z,.23,8,.23)
   put(metal,road(s),7.77,z,17,.27,.22)
   put(metal,road(s),6.57,z,17,.16,.16)
   for(let j=-8;j<=8;j+=2)put(metal,road(s)+j,7.18,z,.09,1.32,.09)
   put(sign,road(s)+3.85,7.15,z+.2,6.3,1.87,.11)
   put(lamp,road(s)+3.85,6.14,z+.42,4,.062,.23)
  }
  if(!(s%12)){
   put(metal,x-k*.28,.13,z,.11,.14,.68,-a)
   put(lamp,x-k*.35,.15,z,.05,.055,.17,-a)
  }
  if(track===2&&!(s%64)){
   put(neon,x,5,z,.23,10,.25)
   put(neon,road(s)+4.4*k,10,z,9,.18,.2)
  }
  put(concrete,x,.32,z,.42,.78,d,-a)
  put(black,x,.79,z,.18,.14,d,-a)
  put(metal,x,.59,z,.12,.44,.15)
  put(s%8?lamp:red,x-k*.23,.48,z,.09,.1,.35)
  if(s>0&&s%800>=540&&s%800<700){
   put(black,x,4,z,.45,8,d,-a)
   put(ground,x-k*4.5,8,z,10.5,.5,d*1.4,-a)
   put(lamp,x-k*3,7.7,z,.24,.16,d,-a)
   put(red,x-k*.26,1,z,.09,.08,d,-a)
  }else if(!(s%40)){
   put(black,x,5,z,.135,10,.135)
   put(black,x-k*1.45,10,z,3,.12,.18)
   put(lamp,x-k*2.45,9.9,z,1.1,.12,.33)
  }
  if(!(s%16)){
   let h=6+rand()*9,b=x+k*(2+rand()*4)
   if(track===1||track===3){
    const height=22+rand()*60
    put(rock,x+k*38,height*.15,z,24,height,25,rand(),peak)
    if(track===1){
     put(snow,x+k*38,height*.88,z,11,height*.46,15,0,pine)
     put(leaf,b,h/2,z,.7,h,.7,0,trunk)
     for(let tree=0;tree<4;tree++){
      let tx=b+k*tree*1.5,tz=z-tree*4,th=h*(.66+tree*.16)
      for(let yaw of [0,1.57])put(firMat,tx,th*.47,tz,th*.6,th,1,yaw,firGeo)
     }
    }else{
     put(rock,b+k*4,h*.15,z,3,h*.5,4,rand(),peak)
    }
    continue
   }
   if(track===2){
    put(city,x+k*19,18,z,14,48+rand()*66,16)
    put(neon,x+k*11,6,z,.15,12,.24)
    put(lamp,x+k*10.95,3,z,.18,.15,16)
    continue
   }
   put(leaf,b,h/2-1,z,1,h+2,1,0,trunk);put(leaf,b,h,z,1,1,1,rand()*6,frond)
   let f=10+rand()**2*74,bx=x+k*(k<0?100+rand()*100:19+rand()*46)
   put(city,bx,f/2-3,z,12+rand()*14,f,14)
   put(black,bx,f-3,z,5,4,5);put(red,bx,f,z,.45,.45,.45)
  }
 }
 for(let [mat,geos] of batches)for(let [geo,ms] of geos){
  let m=new T.InstancedMesh(geo,mat,ms.length);m.castShadow=mat!==city&&mat!==rock;m.receiveShadow=true;ms.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
 }
}
for(let k of [-1,1])mesh(scene,cube,black,road(length)+k*8.5,4,-length).scale.set(.4,8,.4)
mesh(scene,cube,label('FINISH','#d3ff39','#131321'),road(length),7,-length).scale.set(17,2,.4)
 }
selectWorld()
const contact=texture(256,256,c=>{
 c.fillStyle='black';c.filter='blur(12px)';c.fillRect(34,38,188,180)
})
const glow=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.3,'#ffffff77');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
function label(text,bg,fg){
 return new T.MeshBasicMaterial({map:texture(512,128,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='bold italic 86px sans-serif';c.textAlign='center';c.fillText(text,256,94)
 })})
}
const chrome=new T.MeshStandardMaterial({color:0xe0e4ea,metalness:.86,roughness:.19})
const trim=new T.MeshStandardMaterial({color:0x171923,metalness:.57,roughness:.32})
const rubber=new T.MeshStandardMaterial({color:0x0b0c10,roughness:.98})
const grille=new T.MeshStandardMaterial({map:texture(512,64,c=>{
 c.fillStyle='#060709';c.fillRect(0,0,512,64);c.strokeStyle='#3a3c42'
 for(let j=0;j<=10;j++)for(let i=0;i<66;i++){
  c.beginPath()
  for(let n=0;n<7;n++)c.lineTo(8*i+j%2*4+4*cos(n*pi/3),7*j+4*sin(n*pi/3))
  c.stroke()
 }
}),metalness:.32})
const rim=texture(256,256,c=>{
 c.translate(128,128)
 c.fillStyle='#0c0b0e';c.fillRect(-128,-128,256,256)
 for(let j=0;j<8;j++){
  c.rotate(pi/4)
  c.fillStyle='#7a8293';c.fillRect(-9,12,18,115)
  c.fillStyle='#353741';c.fillRect(-7,12,9,115)
  c.fillStyle='#10141a';c.fillRect(-4,55,7,73)
  c.fillStyle='#ced8dd';c.fillRect(-6,22,9,9)
 }
 c.strokeStyle='#afacac';c.lineWidth=8;c.beginPath();c.arc(0,0,120,0,7);c.stroke()
})
const wheelFace=new T.MeshStandardMaterial({map:rim,metalness:.5})
function car(color,id){
 const group=new T.Group();scene.add(group)
 const paint=new T.MeshPhysicalMaterial({color,metalness:.47,roughness:.21,clearcoat:1,clearcoatRoughness:.11}),glass=new T.MeshStandardMaterial({color:0x3c4050,metalness:.82,roughness:.09})
 const box=(m,x,y,z,w,h,d)=>{let o=mesh(group,cube,m,x,y,z);o.scale.set(w,h,d);return o}
 function shell(rows,mat){
  let p=[],idx=[]
  rows.forEach(([z,w,b,t],i)=>{
   for(let [x,y] of [[-.955,0],[-1,.67],[-.97,.87],[-.79,1],[0,1.045],[.79,1],[.97,.87],[1,.67],[.955,0]])p.push(w*x,b+(t-b)*y,z)
   if(i)for(let j=i*9;j<i*9+8;j++)idx.push(j-9,j,j+1,j-9,j+1,j-8)
  })
  for(let i of [0,(rows.length-1)*9]){
   const cap=p.length/3
   p.push(...p.slice(i*3,i*3+27))
   for(let j=1;j<8;j++)idx.push(cap,cap+j+1,cap+j)
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();mat.side=T.DoubleSide;mesh(group,g,mat)
 }
 shell([[-2.26,.91,.18,.52],[-1.6,1.04,.18,.81],[-.55,.99,.16,.76],[.5,1,.15,.8],[1.36,1.09,.16,.92],[2.12,1.04,.23,.88],[2.24,.95,.31,.82]],paint)
 shell([[-1.22,.9,.72,.74],[-.43,.76,.74,1.21],[.28,.75,.77,1.27],[.69,.78,.79,1.21],[1.68,.88,.82,.89]],glass)
 shell([[-.44,.69,1.199,1.24],[.22,.74,1.278,1.31],[.65,.71,1.19,1.25]],paint)
 box(trim,0,.655,2.244,1.907,.257,.035)
 box(grille,0,.64,2.264,1.846,.194,.009)
 box(grille,0,.29,2.286,1.83,.14,.01)
 box(trim,0,.422,2.265,.58,.18,.012)
 box(red,0,.973,1.55,.55,.022,.04)
 box(trim,0,.851,2.191,1.52,.014,.055)
 for(let k of [-1,1]){
  box(trim,k*.95,.21,.02,.14,.105,2.56)
  box(trim,k*.986,.685,.13,.028,.042,.26)
  box(trim,k*1.027,.913,-.55,.244,.056,.181)
  box(glass,k*1.027,.957,-.449,.227,.073,.023)
  box(black,k*.865,.434,2.247,.152,.103,.039)
  box(red,k*.865,.444,2.271,.135,.021,.014)
  box(trim,k*.32,.418,2.254,.016,.186,.025)
  box(chrome,k*.216,.478,2.29,.016,.012,.012)
  box(paint,k*.953,.755,1.72,.105,.077,.67).rotation.x=.085
  for(let n=0;n<3;n++)box(trim,k*(.315+n*.071),.222,2.311,.015,.163,.172)
 }
 box(black,0,.247,2.19,1.85,.23,.18)
 box(glass,0,.14,2.21,2,.055,.24)
 box(label(['GT','GT-R','911','C8'][id],'#151528','#f6f4ff'),0,.42,2.269,.47,.125,.02)
 if(id===2)box(red,0,.716,2.271,1.85,.052,.012)
 if(id===1)box(paint,0,.83,2.2,1.82,.085,.16)
 mesh(group,new T.TorusGeometry(.071,.009,8,32),chrome,0,.65,2.288);box(label(['GT','R','911','V'][id],'#101017','#f1efe5'),0,.65,2.288,.112,.052,.016)
 const brakes=[],jets=[],wheels=[]
 for(let k of [-1,1]){
  for(let z of [-1.41,1.41]){
   let o=mesh(group,new T.CylinderGeometry(.369,.369,.325,40),rubber,k*.93,.37,z);o.rotation.z=pi/2
   const wheel=mesh(group,new T.CircleGeometry(.267,36),wheelFace,k*1.096,.37,z)
   wheel.rotation.y=k*pi/2;wheels.push(wheel)
   mesh(group,new T.TorusGeometry(.358,.017,8,36),rubber,k*1.09,.37,z).rotation.y=pi/2
  }
  box(paint,k*.775,1.05,1.144,.14,.084,1.19).rotation.x=.31
  box(paint,k*1.03,.937,-.55,.255,.105,.18)
  if(id<2)box(black,k*.64,.976,2,.06,.22,.14)
  if(id<2)box(black,k*.94,1.086,2,.034,.1,.28)
  if(id===1){
   for(let j of [0,1])mesh(group,new T.TorusGeometry(j?.103:.077,.025,8,32),red,k*(.52+j*.257),.662,2.29)
  }else if(id===2){
   box(red,k*.77,.66,2.28,.32,.045,.019)
   box(glass,k*.725,1,1.21,.19,.093,1.09).rotation.x=.32
  }else if(id===3){
   for(let j of [0,1])box(red,k*(.54+j*.23),.67,2.28,.194,.069,.015).rotation.z=k*.29
   box(black,k*.71,.45,2.27,.42,.16,.054)
  }else for(let i=0;i<3;i++){
   box(basic(0x820a0d),k*(.54+i*.142),.666,2.275,.124,.17,.019).rotation.z=-k*.32
   box(red,k*(.54+i*.142),.669,2.289,.086,.148,.01).rotation.z=-k*.32
   box(basic(0xffc084),k*(.54+i*.142),.669,2.298,.033,.108,.01).rotation.z=-k*.32
  }
  for(let i=0;i<2;i++){
   let x=k*(.64+i*.157)
   mesh(group,new T.CircleGeometry(.073,24),basic(0x070609),x,.267,2.313)
   mesh(group,new T.TorusGeometry(.071,.009,8,28),chrome,x,.267,2.32)
   box(black,k*(.19+i*.2),.2,2.24,.035,.2,.25)
  }
  for(let j of [0,1]){
   let o=new T.Sprite(new T.SpriteMaterial({map:glow,color:j?0x38aaff:0xff1905,blending:T.AdditiveBlending,depthWrite:false}))
   o.position.set(k*.69,j?.27:.68,2.36);o.scale.set(1.26,.42,1);group.add(o);(j?jets:brakes).push(o)
  }
 }
 if(id<2)box(black,0,1.058,2,1.94,.047,.23)
 if(id===3)for(let i=0;i<5;i++)box(black,0,1.18-i*.046,.91+i*.147,1.36,.018,.057)
 if(id===0){
  for(let j=0;j<11;j++)box(trim,0,1.203-j*.025,.827+j*.078,1.29,.005,.009)
  for(let k of [-1,1])box(trim,k*.57,1.097,1.22,.013,.015,.89).rotation.x=.31
 }
 group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
 let shadow=mesh(group,new T.PlaneGeometry(3.2,6.45),new T.MeshBasicMaterial({map:contact,color:0,transparent:true,opacity:.83,depthWrite:false}),0,.018,0);shadow.rotation.x=-pi/2
 group.scale.set([1,1.045,.94,1.07][id],[1,1.07,.95,.87][id],[1,.98,.91,1][id])
 return {group,brakes,jets,id,wheels}
}
const fleet=cars.map(([name,color],i)=>car(color,i))
let player=fleet[model],racers=[player,...fleet.filter(r=>r!==player)]
const glowLight=new T.PointLight(0xff2807,3,3)
scene.add(glowLight)
const smoke=Array.from({length:32},()=>{
 const o=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xc4bed0,depthWrite:false,transparent:true}))
 scene.add(o);o.visible=false;return o
})
// Two opposing lanes. Fixed speed within each lane keeps the spacing stable.
const traffic=[],trafficLamps=basic(0xfff9de)
function commuter(color,tall){
 const group=new T.Group()
 scene.add(group)
 const paint=lit(color),glass=lit(0x172332)
 function part(m,x,y,z,w,h,d){
  const o=mesh(group,cube,m,x,y,z);o.scale.set(w,h,d);o.castShadow=true;return o
 }
 const roof=tall?1.69:1.39
 part(paint,0,.53,0,1.84,.65,4.28)
 part(glass,0,1.02,-.36,1.67,(roof-.78),tall?2.69:1.97)
 part(paint,0,roof,-.45,1.63,.09,tall?2.7:1.88)
 part(glass,0,(roof+.78)/2,.83,1.61,.12,Math.hypot(.74,roof-.78)).rotation.x=Math.atan((roof-.78)/.74)
 part(black,0,.56,2.15,1.04,.35,.05)
 part(black,0,.24,2.13,1.76,.12,.1)
 part(metal,0,.4,2.19,.43,.12,.02)
 for(let k of [-1,1]){
  part(paint,k*.81,(roof+.78)/2,.83,.063,.13,1.06).rotation.x=Math.atan((roof-.78)/.74)
  part(paint,k*.86,1.04,-.43,.05,.57,.1)
  part(black,k*.975,.98,.57,.22,.12,.15)
  part(trafficLamps,k*.68,.68,2.16,.39,.14,.06)
  part(red,k*.68,.68,-2.15,.4,.12,.03)
  for(let z of [-1.38,1.38])mesh(group,new T.CylinderGeometry(.34,.34,.22,12),rubber,k*.865,.34,z).rotation.z=pi/2
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffe7ae,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  halo.position.set(k*.68,.68,2.24);halo.scale.set(1.8,.82,1);group.add(halo)
 }
 return group
}
for(let i=0;i<10;i++){
 const lane=i%2
 traffic.push({group:commuter([0x9ba9ba,0x244770,0x802124,0xf0ede3,0x3d4453][i%5],i%3===1),
  x:lane?-1.98:-5.94,v:lane?24:19,start:[82,184,306,383,492,615,731,814,923,1008][i]})
}
let lastCrash=-10
function moveTraffic(p,dt){
 for(const t of traffic){
  t.s-=t.v*dt*cos(angle(t.s))
  if(t.s<p.s-170){t.s+=1060;t.hit=false}
  if(t.s<=length+65&&!t.hit&&abs(t.s-p.s)<4.4&&abs(t.x-p.x)<2){
   t.hit=true
   const offset=p.x-t.x
   p.v=instance.exports.impact(p.v,offset)
   const dir=offset<0?-1:1
   side=dir*max(3,abs(side)*.55)
   p.x=max(-7.4,t.x+dir*2.02)
   lastCrash=elapsed
  }
 }
}

let puff=0
let mode='ready',keys={},elapsed,side,steer,nos,boost,brake,slide,place,best=+localStorage["best"+track]||Infinity
function reset(){
 smoke.forEach(o=>o.visible=false)
 lastCrash=-10
 for(const t of traffic){t.s=t.start;t.hit=false}
 place=4
 elapsed=side=steer=boost=brake=slide=0;nos=1;puff=0
 racers.forEach((r,i)=>Object.assign(r,{s:[0,7,16,24][i],x:[2,6,2.95,6][i],v:0,finish:0}))
}
reset()
const clock=t=>[Math.floor(t/60),Math.floor(t%60),Math.floor(t*100)%100].map(x=>String(x).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1')
let ctx,gain,osc,filter,muted=false,inside=localStorage.cockpit==='1'
const music=new Audio('assets/cruise.mp3')
music.loop=true
function mix(){
 music.volume=muted?0:$('music').value/100
 if(ctx&&(muted||mode!=='race'))gain.gain.setTargetAtTime(0,ctx.currentTime,.06)
 $('mute').textContent=muted?'Unmute':'Mute all'
 icon()
}
for(const name of ['music','motor']){
 const slider=$(name)
 slider.value=localStorage[name+'Volume']??slider.value
 slider.oninput=()=>{localStorage[name+'Volume']=slider.value;mix()}
}
function audio(){
 if(!ctx){
  ctx=new AudioContext();gain=ctx.createGain();gain.gain.value=0
  filter=ctx.createBiquadFilter();filter.Q.value=.32;filter.connect(gain);gain.connect(ctx.destination)
  // Uneven exhaust pulses and a softer second bank. Roll off harsh upper harmonics.
  osc=[[0,.55,.32,.1,.46,.09,.16,.08,.12],[0,.32,.17,.29,.13,.05,.08]].map(partials=>{
   const o=ctx.createOscillator()
   o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials)))
   o.connect(filter);o.start();return o
  })
 }
 ctx.resume();music.play().catch(()=>{})
}
function icon(){
 $('sound').innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9H7L12 5V19L7 15H3Z M16 8'+(muted?'L23 16M23 8L16 16':'Q20 12 16 16 M19 5Q26 12 19 19')+'"/></svg>'
}
mix()
$('mute').onclick=()=>{muted=!muted;mix()}
$('sound').onclick=()=>{$('mix').hidden=!$('mix').hidden}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#sound,#mix'))$('mix').hidden=true})
for(const [name,items,value] of [['model',cars,model],['track',routes,track]]){
 items.forEach(([title,dist],i)=>$(name).add(new Option(title+(name==='track'?' · '+dist/1000+' km':''),i)))
 $(name).value=value
 $(name).onchange=()=>{
  $(name).blur()
  model=+$('model').value;track=+$('track').value
  localStorage.routeIndex=track;localStorage.carIndex=model
  player=fleet[model];racers=[player,...fleet.filter(r=>r!==player)]
  best=+localStorage['best'+track]||Infinity
  selectWorld();reset();mode='ready';dirty=true;$('pause').textContent='▶'
  $('message').textContent='';$('go').textContent='START RACE　❯❯';$('hint').textContent='WASD　 DRIVE　　 SHIFT　 NITRO　　 SPACE　 DRIFT　　 C　 CAMERA'
 }
}
const rearTarget=new T.WebGLRenderTarget(600,154)
const rearQuad=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
const quad=mesh(rearQuad,new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:rearTarget.texture}),0,0,-1)
quad.scale.x=-1
const mirrorTop=()=>mode==='race'?.135:.22
const rearCam=new T.PerspectiveCamera(28,3.9,.2,165)
rearCam.layers.enable(1)
function rearview(){
 if(!inside)return
 const w=Math.round(min(innerWidth*.33,innerHeight*.51)),h=Math.round(w/3.9)
 const x=Math.floor((innerWidth-w)/2),y=Math.floor(innerHeight*(1-mirrorTop())-h)
 rearCam.position.copy(cam.position);rearCam.position.y=1.34
 rearCam.rotation.order='YXZ';rearCam.rotation.set(-.09,cam.rotation.y+pi,0)
 rearCam.updateProjectionMatrix()
 renderer.setRenderTarget(rearTarget);renderer.render(scene,rearCam);renderer.setRenderTarget(null)
 renderer.setScissorTest(true)
 renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h)
 renderer.render(rearQuad,flatCam)
 renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
}
const dash=document.createElement('canvas')
dash.style='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
$('view').after(dash)
$('camera').classList.toggle('active',inside)
$('camera').onclick=()=>{
 inside=!inside;dirty=true;localStorage.cockpit=inside?'1':'0'
 $('camera').classList.toggle('active',inside)
}
function cockpit(v,gear,rpm){
 dash.style.display=inside?"block":"none"
 if(!inside)return
 const w=dash.width,h=dash.height,c=dash.getContext('2d')
 c.clearRect(0,0,w,h)
 c.save()
 const mw=Math.round(min(innerWidth*.33,innerHeight*.51))*1.5,mh=Math.round(mw/1.5/3.9)*1.5
 const y=h-Math.floor(innerHeight*(1-mirrorTop())-mh/1.5)*1.5-mh
 c.lineWidth=10;c.strokeStyle='#101116';c.beginPath();c.roundRect((w-mw)/2,y,mw,mh,9);c.stroke()
 c.lineWidth=2;c.strokeStyle='#55545f';c.stroke()
 c.translate(w/2,h);c.scale(h/800,h/800)
 const b=w/h*400
 const color='#'+cars[model][1].toString(16).padStart(6,'0')
 function shape(fill,points){
  c.fillStyle=fill;c.beginPath()
  points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
 }
 const leather=c.createLinearGradient(0,-230,0,-40)
 leather.addColorStop(0,'#484450');leather.addColorStop(.24,'#21212c');leather.addColorStop(1,'#070710')
 shape(color,[[-b,-187],[-b*.6,-222],[b*.6,-222],[b,-187],[b,0],[-b,0]])
 shape(leather,[[-b,-211],[-b*.62,-194],[-222,-197],[-141,-236],[141,-236],[222,-197],[b*.62,-194],[b,-211],[b,0],[-b,0]])
 for(let k of [-1,1]){
  shape('#101019',[[k*b,-800],[k*b*.69,-800],[k*b*.97,-205],[k*b,0]])
  for(let j=0;j<10;j++)shape('#070809',[[k*(270+j*16),-192],[k*(282+j*16),-192],[k*(292+j*16),-181],[k*(280+j*16),-181]])
  shape('#07080c',[[k*230,-156],[k*b,-181],[k*b,-133],[k*230,-121]])
  shape(color,[[k*230,-121],[k*b,-133],[k*b,-129],[k*230,-117]])
  for(let j=0;j<4;j++)shape('#34343c',[[k*240,-150+j*7],[k*b,-173+j*9],[k*b,-171+j*9],[k*240,-148+j*7]])
 }
 shape('#070912',[[-181,-73],[-146,-192],[146,-192],[181,-73]])
 c.textAlign='center'
 c.fillStyle='white';c.font='italic 700 68px race';c.fillText(Math.round(v),0,-103)
 c.font='italic 700 26px race';c.fillStyle='#d3ff39';c.fillText('D'+gear,92,-116)
 for(let j=0;j<34;j++){c.fillStyle=j<rpm*34?(j>28?'#ff3900':'#d3ff39'):'#373745';c.fillRect(-101+j*6,-175,4,10)}
 c.translate(0,17);c.rotate(steer*.89)
 function ring(r,width,color){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
 ring(242,44,'#08080f');ring(260,3,'#494859');ring(226,2,'#8e5743')
 c.setLineDash([4,4]);ring(230,2,color);c.setLineDash([])
 for(let k of [-1,1]){
  c.fillStyle='#515259';c.fillRect(168*k-14,-138,28,84)
  c.fillStyle='#14151b';c.font='bold 20px Arial';c.fillText(k>0?'+':'−',168*k,-116)
 }
 c.fillStyle=color;c.fillRect(-8,-264,16,44)
 shape('#24242d',[[-237,-56],[-122,-33],[0,-65],[122,-33],[237,-56],[222,-6],[0,60],[-222,-6]])
 c.fillStyle='#f5f5fb';c.font='italic 700 20px race';c.fillText(cars[model][0].split(' ')[0].toUpperCase(),0,-33)
 c.restore()
}
function play(){
 if(mode==='race')return
 last=performance.now()
 audio()
 if(mode!=='paused')reset()
 mode='race';$('setup').hidden=true;$('prompt').hidden=true;$('pause').textContent='Ⅱ'
}
function pause(){
 if(mode==='paused')return play()
 if(mode!=='race')return
 music.pause();$('setup').hidden=false;dirty=true;mode='paused';$('prompt').hidden=false;$('message').textContent='PAUSED';$('go').textContent='RESUME　❯❯';$('pause').textContent='▶'
 $('hint').textContent='R　 RESTART'
}
$('go').onclick=play;$('pause').onclick=()=>mode==='race'?pause():play()
onkeydown=e=>{
 if(e.repeat||e.target.tagName==='SELECT')return
 if(e.code==='KeyC')$('camera').click()
 keys[e.code]=1
 if(e.code==='Escape'||e.code==='KeyP')pause()
 if(e.code==='KeyR'){mode='ready';play()}
 if(['Enter','KeyW','ArrowUp','Space'].includes(e.code)){e.preventDefault();if(mode!=='race')play()}
}
onkeyup=e=>keys[e.code]=0
onblur=()=>{keys={};if(mode==='race')pause()}
for(let btn of document.querySelectorAll('[data-key]')){
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys[btn.dataset.key]=1;play()}
 btn.onlostpointercapture=()=>keys[btn.dataset.key]=0
}
const down=(a,b)=>keys[a]||keys[b]||0
function step(dt){
 elapsed+=dt
 let p=player
 brake=down('KeyS','ArrowDown');slide=down('Space')
 boost=+(down('ShiftLeft','ShiftRight')&&nos>0&&!brake)
 nos=max(0,min(1,nos+dt*(boost?-.22:down('ShiftLeft','ShiftRight')?0:.028+slide*.05)))
 steer+=(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')-steer)*dt*9
 p.v=drive(p.v,down('KeyW','ArrowUp')*cars[model][2],brake+slide*.22,boost,side,dt)
 side=lateral(p.v,side,steer*cars[model][3],curve(p.s),slide,dt)
 p.x+=side*dt
 for(const o of smoke)if(o.visible){
  o.material.opacity-=dt*.68
  o.position.y+=dt*.97
  o.scale.addScalar(dt*3)
  if(o.material.opacity<=0)o.visible=false
 }
 if(p.v>9&&(slide||brake||abs(p.x)>7.4)&&elapsed-puff>.04){
  puff=elapsed
  for(let k of [-1,1]){
   const o=smoke.find(o=>!o.visible)
   if(o){o.visible=true;o.material.opacity=.41;o.scale.setScalar(.7);o.position.set(road(p.s)+p.x+k*.95,.16,-p.s+1.7)}
  }
 }
 moveTraffic(p,dt)
 if(abs(p.x)>7.4){p.x=Math.sign(p.x)*7.4;p.v=max(0,p.v-abs(side)*.42-dt*8);side*=-.32}
 racers.forEach((r,i)=>{
  if(i){
   r.v=rival(r.s,r.v,2*i-4,dt,track)
   r.x=[0,6,2.95,6][i]+.22*sin(r.s/34+i)
   if(abs(p.s-r.s)<4.52&&abs(p.x-r.x)<2.09){
    let sign=p.s>r.s?1:-1
    if(abs(p.s-r.s)>3.85){
     p.s=r.s+sign*4.53
     if((p.v-r.v)*sign<0){let delta=(p.v-r.v)*.67;p.v-=delta;r.v+=delta}
    }else{p.x=r.x+Math.sign(p.x-r.x)*2.1;side=-side*.25;p.v*=.98}
   }
  }
  r.s+=r.v*dt*cos(angle(r.s))
  if(r.s>=length&&!r.finish)r.finish=elapsed
 })
 place=1+racers.slice(1).filter(r=>r.s>p.s).length
 if(p.finish){
  music.pause();$('setup').hidden=false;dirty=true;mode='finished';best=min(elapsed,best);localStorage["best"+track]=best
  $('prompt').hidden=false;$('pause').textContent='▶';$('message').textContent=place===1?'VICTORY':'FINISHED　P'+place
  $('go').textContent='RACE AGAIN　❯❯';$('hint').textContent='PERSONAL BEST　'+clock(best)
 }
}
function hud(){
 const p=player,v=p.v*3.6,gear=min(6,1+Math.floor(v/53)),rpm=min(1,.14+.84*v/(gear*53))
 $('time').textContent=clock(elapsed);$('rank').textContent=place||4
 $('distance').textContent=((max(0,length-p.s))/1000).toFixed(2)+' KM　 /　 FINISH'
 const c=$('meter').getContext('2d'),lime='#d3ff39'
 c.clearRect(0,0,600,430)
 c.save();c.translate(356,244)
 for(let i=0;i<61;i++){
  let a=3.38+i*.058
  c.strokeStyle=i<=rpm*60?lime:i>50?'#ff533a':'#ffffff89'
  c.lineWidth=7;c.beginPath();c.moveTo(206*cos(a),206*sin(a));let r=i%5?184:170;c.lineTo(r*cos(a),r*sin(a));c.stroke()
 }
 c.textAlign='center';c.fillStyle='white';c.font='italic 700 172px race';c.fillText(String(Math.round(v)).padStart(3,'0'),0,33)
 c.font='bold 26px Arial';c.fillText('KM/H',0,84);c.fillStyle=lime;c.font='italic 700 52px race';c.fillText(gear,-5,-106)
 c.font='italic 700 36px race';c.fillText('NITRO',-180,161)
 for(let i=0;i<20;i++){c.fillStyle=i<nos*20?(boost?'#56eaff':lime):'#ffffff45';c.fillRect(-121+i*16,136,13,24)}
 c.restore()
 const m=$('map').getContext('2d')
 m.clearRect(0,0,540,350)
 const x=s=>258+road(s)*2.1,y=s=>270-(s-p.s)*.84
 m.beginPath();for(let s=p.s-80;s<p.s+300;s+=3)m.lineTo(x(s),y(s))
 m.lineCap='round';m.strokeStyle='#0c102899';m.lineWidth=43;m.stroke();m.strokeStyle='#ffffffcb';m.lineWidth=25;m.stroke()
 for(let r of racers.slice(1)){m.fillStyle='#f54e32';m.beginPath();m.arc(x(r.s)+r.x*1.6,y(r.s),9,0,7);m.fill()}
 let danger=false
 for(const t of traffic){
  const gap=t.s-p.s
  if(gap<0||gap>300||t.s>length+65)continue
  m.fillStyle='#ffad24';m.fillRect(x(t.s)+t.x*1.6-6,y(t.s)-6,12,12)
  if(abs(p.x-t.x)<2&&gap<(p.v+t.v)*1.75)danger=true
 }
 const hit=elapsed-lastCrash<.75
 $('warning').textContent=mode==='race'?(hit?'IMPACT':danger?'⚠  ONCOMING':''):''
 m.save();m.translate(x(p.s)+p.x*1.6,270);m.rotate(angle(p.s));m.beginPath();m.moveTo(0,-27);m.lineTo(21,21);m.lineTo(0,13);m.lineTo(-21,21);m.closePath();m.strokeStyle='#141622';m.lineWidth=6;m.stroke();m.fillStyle=lime;m.fill();m.restore()
 cockpit(v,gear,rpm)
 if(ctx){
  const now=ctx.currentTime,load=down('KeyW','ArrowUp'),on=mode==='race'&&!muted
  const tone=(34+rpm*62)*[.93,1.04,1.11,.89][model]
  gain.gain.setTargetAtTime(on?$('motor').value*.00175*(.66+.44*load+.12*boost):0,now,.065)
  filter.frequency.setTargetAtTime((190+105*load+rpm*75)*(inside?.82:1),now,.09)
  osc[0].frequency.setTargetAtTime(tone,now,.055)
  osc[1].frequency.setTargetAtTime(tone*1.504+sin(elapsed*11)*.65,now,.06)
 }
}
onresize=()=>{
 dash.width=innerWidth*1.5;dash.height=innerHeight*1.5;globalThis.resized=true;renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(min(1.6,devicePixelRatio));cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize()
let dirty=true
document.fonts.ready.then(()=>dirty=true)
let frameCost=16,frames=0
let last=performance.now()
function frame(now){
 const delta=now-last
 let dt=min(.12,delta/1000);last=now
 if(mode==='race'){
  frameCost+=.1*(min(150,delta)-frameCost)
  if(++frames%60===0){
   const scale=renderer.getPixelRatio()
   const limit=min(devicePixelRatio,1.6)
   if(frameCost>30&&scale>.75)renderer.setPixelRatio(max(.75,scale-.25))
   if(frameCost<17&&scale<limit)renderer.setPixelRatio(min(limit,scale+.125))
  }
 }
 while(dt>0&&mode==='race'){let t=min(dt,1/100);step(t);dt-=t}
 if(mode!=='race'&&!dirty&&!globalThis.resized){requestAnimationFrame(frame);return}
 dirty=mode==='race';globalThis.resized=false
 for(const t of traffic){
  t.group.visible=t.s>player.s-(inside?165:8)&&t.s<min(length+65,player.s+360)
  if(t.group.visible){
   t.group.position.set(road(t.s)+t.x,0,-t.s)
   t.group.rotation.y=-angle(t.s)
  }
 }
 for(let r of racers){
  r.group.position.set(road(r.s)+r.x,0,-r.s)
  r.group.rotation.y=-angle(r.s)-(r===player?side*(slide?.033:.009):0)
  r.wheels.forEach(w=>w.rotation.z=-r.s/.369*Math.sign(w.position.x))
  r.group.rotation.z=r===player?steer*r.v*.00042:0
  r.group.visible=r.s>player.s-(inside?165:5)&&r.s<player.s+410
  r.jets.forEach(o=>o.visible=!!boost&&r===player)
  r.brakes.forEach(o=>o.material.opacity=brake&&r===player?1:.58)
 }
 let p=player,a=angle(p.s),d=cam.aspect<1?11:8.05
 glowLight.position.set(road(p.s)+p.x-sin(a)*2.7,.42,-p.s+cos(a)*2.7)
 glowLight.color.set(boost?0x199cff:0xff2208);glowLight.intensity=boost?18:brake?11:1.7
 const tunnel=min(1,max(0,min(p.s%800-535,705-p.s%800)/8))
 light.target.position.set(road(p.s+17),0,-p.s-17)
 light.position.copy(light.target.position).add(new T.Vector3(-60,34,-56))
 light.intensity=(track===2?.6:2.35)*(1-.88*tunnel)
 scene.environmentIntensity=(track===2?.5:1.1)*(1-.8*tunnel)
 cam.position.set(road(p.s)+p.x*.92-sin(a)*d,2.47,-p.s+cos(a)*d)
 cam.rotation.order='YXZ';cam.rotation.set(-.164,-a-side*.003,-steer*p.v*.00026)
 if(inside){
  p.group.visible=false
  cam.position.set(road(p.s)+p.x-.32,1.16,-p.s)
  cam.rotation.set(-.058,-a-side*.008,-steer*p.v*.0004)
 }
 cam.fov=(inside?76:54)+min(8,p.v*.1)+boost*4;cam.updateProjectionMatrix()
 sky.repeat.set(min(.74,cam.aspect*.285),1);sky.offset.set(.68-sky.repeat.x/2+a*.24,inside?.105:0)
 cam.layers.enable(1)
 mirror.copy(cam);mirror.layers.set(0);mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1
 mirror.far=185;mirror.updateProjectionMatrix()
 renderer.shadowMap.autoUpdate=true;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 renderer.shadowMap.autoUpdate=false
 hud();renderer.render(scene,cam);rearview();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
