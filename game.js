import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const mount=document.querySelector('#game');
const scene=new THREE.Scene();
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power',alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.55)); renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.14;
mount.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,700);
const clock=new THREE.Clock();
const mats={};
function mat(color,roughness=.7,metalness=0,extra={}){return new THREE.MeshStandardMaterial({color,roughness,metalness,...extra})}
const asphalt=mat('#20272d',.94), sidewalk=mat('#737b7d',.95), concrete=mat('#343e45',.9), dark=mat('#11171c',.68), rubber=mat('#101316',.92), chrome=mat('#b5c3c6',.3,.82), glass=mat('#071822',.19,.45,{transparent:true,opacity:.85}), bodyMat=mat('#d51d36',.27,.72), bodyDark=mat('#8b1329',.33,.68), interior=mat('#111820',.62), whiteLamp=mat('#c9f8ff',.2,.1,{emissive:'#72deff',emissiveIntensity:2.4}), redLamp=mat('#ff152e',.24,.15,{emissive:'#ed0520',emissiveIntensity:2.1});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,material,pos,scale,rotY=0){const m=new THREE.Mesh(boxGeo,material);m.position.set(...pos);m.scale.set(...scale);m.rotation.y=rotY;m.castShadow=false;m.receiveShadow=false;parent.add(m);return m}
function cyl(parent,material,r1,r2,h,pos,segments=16,rotation=[0,0,0]){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(...pos);m.rotation.set(...rotation);parent.add(m);return m}
function addGridMarkings(){
 const white=mat('#bdc5c3',.9,0,{emissive:'#242b2d',emissiveIntensity:.1}), yellow=mat('#e6c344',.8);
 const whiteMarks=[],yellowMarks=[];const mark=(list,pos,scale)=>list.push({pos,scale});
 // asphalt grid with slim sidewalks
 box(scene,asphalt,[0,-.18,0],[520,.3,520]);
 for(let k=-2;k<=2;k++){
  const p=k*90;
  box(scene,sidewalk,[p,-.015,0],[18,.22,520]); box(scene,sidewalk,[0,-.015,p],[520,.22,18]);
  box(scene,asphalt,[p,.12,0],[14,.12,520]); box(scene,asphalt,[0,.12,p],[520,.12,14]);
  for(let n=-25;n<25;n++){
   const q=n*10;mark(yellowMarks,[p,.19,q],[.13,.025,5]);mark(yellowMarks,[p,.19,q],[5,.025,.13]);
   for(const side of [-1,1]){mark(whiteMarks,[p+side*3.4,.185,q],[.09,.018,4]);mark(whiteMarks,[q,.185,p+side*3.4],[4,.018,.09]);}
  }
  for(const s of [-1,1])for(let i=-4;i<=4;i++){mark(whiteMarks,[p+i*1.35,.2,s*9],[.75,.025,3.8]);mark(whiteMarks,[s*9,.2,p+i*1.35],[3.8,.025,.75]);}
 }
 const dummy=new THREE.Object3D();
 for(const [material,items] of [[white,whiteMarks],[yellow,yellowMarks]]){const batch=new THREE.InstancedMesh(boxGeo,material,items.length);items.forEach((v,i)=>{dummy.position.set(...v.pos);dummy.scale.set(...v.scale);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)});batch.instanceMatrix.needsUpdate=true;scene.add(batch)}
}
function buildingTexture(seed){
 const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
 const hue=(seed*47+205)%360; x.fillStyle=`hsl(${hue},18%,${13+seed%9}%)`;x.fillRect(0,0,128,256);
 x.fillStyle='rgba(220,237,240,.09)';for(let i=0;i<5;i++)x.fillRect(i*27,0,2,256);
 for(let y=9;y<250;y+=19){for(let xx=8;xx<124;xx+=18){const lit=((seed*13+xx*3+y*7)%11)<(seed%4+3);x.fillStyle=lit?`rgba(${180+seed%60},${190+seed%55},${155+seed%70},.82)`:'rgba(12,26,34,.9)';x.fillRect(xx,y,10,9);if(lit){x.fillStyle='rgba(240,189,86,.18)';x.fillRect(xx,y,10,2)}}}
 x.fillStyle='rgba(230,242,242,.12)';x.fillRect(4,4,120,2);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;return t;
}
const buildingBounds=[];
function addCity(){
 const roofMats=['#293842','#37424a','#242e37','#3a3434','#28373c'].map(c=>mat(c,.85));
 let seed=1;
 for(let bx=-2;bx<=2;bx++)for(let bz=-2;bz<=2;bz++){
  if((bx===0&&bz===0)||(Math.abs(bx)+Math.abs(bz)<2))continue;
  const cx=bx*90+45,cz=bz*90+45;
  for(let j=0;j<2+(seed%2);j++){
   const w=12+(seed*7%12),d=12+(seed*11%13),h=18+(seed*17%60);
   const ox=((seed*23)%32)-16,oz=((seed*31)%32)-16;
   const x=cx+ox,z=cz+oz;
   const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({map:buildingTexture(seed),roughness:.78,metalness:.18}));
   b.position.set(x,h/2,z);scene.add(b);buildingBounds.push({x,z,w:w*.5+1,d:d*.5+1});
   box(scene,roofMats[seed%roofMats.length],[x,h+.15,z],[w+.3,.3,d+.3]);
   // rooftop HVAC and signage, low-cost silhouette details
   if(seed%2===0){box(scene,dark,[x-w*.2,h+.65,z],[w*.22,.7,d*.2]);box(scene,chrome,[x,h+.52,z-d*.32],[w*.5,.48,.12]);}
   seed++;
  }
 }
}
function addStreetFurniture(){
 const poleMat=mat('#29353a',.43,.68), lampMat=mat('#cdeeff',.24,.05,{emissive:'#8ceaff',emissiveIntensity:1.2});
 for(let road=-2;road<=2;road++)for(let n=-2;n<=2;n++)for(const side of [-1,1]){
  // twin lamp posts per block edge
  for(const along of [-1,1]){
   let x=road*90+side*10,z=n*90+along*31;
   const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
   cyl(g,poleMat,.09,.13,6,[0,3,0],8);
   box(g,poleMat,[side*1.0,5.75,0],[2.2,.11,.13]);
   box(g,lampMat,[side*2.0,5.67,0],[.52,.13,.36]);
   if(road===0&&n>=-1&&n<=1){const l=new THREE.PointLight('#9deaff',.38,15,2);l.position.set(side*2,5.5,0);g.add(l)}
  }
 }
 // stylized street trees on selected corners
 const trunk=mat('#51483b'), leaf=mat('#254a43',.92);
 for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if((x+z)%2===0){
  const px=x*90+13,pz=z*90+15;
  cyl(scene,trunk,.22,.28,2.4,[px,1.2,pz],7);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7,1),leaf);crown.position.set(px,3.2,pz);scene.add(crown);
 }
}
function addSkyline(){
 // Distant low-poly towers keep the horizon framed without expensive geometry
 const colors=['#101e29','#172632','#1a2830'];
 for(let i=0;i<38;i++){
  const a=i/38*Math.PI*2,r=220+(i%4)*8,h=25+(i*29%55),w=10+(i*7%14);
  const b=new THREE.Mesh(boxGeo,mat(colors[i%3],.95));b.position.set(Math.sin(a)*r,h/2,Math.cos(a)*r);b.scale.set(w,h,12);scene.add(b);
 }
}
addGridMarkings();addCity();addStreetFurniture();addSkyline();

// Hero car: layered sculpted panels, glass canopy, functional wheels and emissive lamps
const car=new THREE.Group();scene.add(car);
const visual=new THREE.Group();car.add(visual);
// underbody and lower shell
box(visual,dark,[0,.42,0],[1.82,.38,4.35]);
box(visual,bodyMat,[0,.71,-.05],[1.86,.48,3.72]);
box(visual,bodyMat,[0,.77,1.31],[1.75,.34,1.18]); // long bonnet
box(visual,bodyDark,[0,.53,2.02],[1.88,.25,.25]);
box(visual,bodyDark,[0,.5,-2.05],[1.9,.26,.28]);
// front and rear aero, side skirts
box(visual,dark,[0,.37,2.17],[2.05,.14,.24]);box(visual,dark,[0,.48,-2.18],[1.92,.1,.18]);
for(const side of [-1,1]){
 box(visual,bodyDark,[side*.92,.42,0],[.13,.22,3.55]);
 box(visual,chrome,[side*.94,.84,.35],[.07,.08,.56]); // mirrors
 // wheel arch lips
 box(visual,bodyDark,[side*.91,.67,1.2],[.13,.31,1.16]);box(visual,bodyDark,[side*.91,.67,-1.2],[.13,.31,1.16]);
}
// sculpted cabin and panoramic windshield
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.44,.68,1.9),glass);cabin.position.set(0,1.11,-.15);visual.add(cabin);
box(visual,bodyMat,[0,1.48,-.17],[1.37,.12,1.14]);
for(const side of [-1,1]){
 box(visual,bodyDark,[side*.69,1.15,-.79],[.14,.55,.13]);box(visual,bodyDark,[side*.69,1.14,.53],[.14,.58,.14]);
 box(visual,bodyMat,[side*.75,1.02,-.1],[.12,.16,1.36]);
}
// windshield front, rear glass tint bands
const wind=new THREE.Mesh(new THREE.BoxGeometry(1.34,.08,.12),glass);wind.position.set(0,1.41,.7);wind.rotation.x=-.58;visual.add(wind);
const rearGlass=new THREE.Mesh(new THREE.BoxGeometry(1.25,.08,.12),glass);rearGlass.position.set(0,1.4,-1.04);rearGlass.rotation.x=.58;visual.add(rearGlass);
// nose vents, grille, racing splitter
box(visual,dark,[0,.61,2.05],[.72,.23,.055]);
for(let i=-2;i<=2;i++)box(visual,chrome,[i*.13,.61,2.084],[.025,.16,.012]);
for(const side of [-1,1]){
 box(visual,whiteLamp,[side*.62,.84,2.03],[.46,.17,.12]);
 box(visual,chrome,[side*.62,.95,1.97],[.48,.025,.09]);
 box(visual,redLamp,[side*.63,.83,-2.08],[.48,.15,.1]);
 box(visual,bodyMat,[side*.42,1.01,-1.72],[.58,.09,.09]); // rear spoiler
}
box(visual,bodyMat,[0,1.04,-1.72],[1.55,.1,.11]);
// dashboard, seats and steering wheel for cockpit mode
box(visual,interior,[0,1.04,.42],[1.36,.2,.3]);
for(const x of [-.42,.42]){box(visual,interior,[x,.87,-.25],[.38,.55,.43]);box(visual,interior,[x,.54,-.22],[.42,.14,.45]);}
const wheelGeo=new THREE.TorusGeometry(.24,.035,8,18);const steering=new THREE.Mesh(wheelGeo,chrome);steering.position.set(0,1.13,.42);visual.add(steering);steering.rotation.x=.28;
box(visual,mat('#111b22',.35),[0,1.13,.45],[.08,.08,.08]);
// wheels with multi-piece alloy details, front wheels steer visually
const wheelGroups=[];
for(const side of [-1,1])for(const z of [-1.25,1.25]){
 const wg=new THREE.Group();wg.position.set(side*.96,.43,z);visual.add(wg);wheelGroups.push({group:wg,z});
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.29,20,1),rubber);tire.rotation.z=Math.PI/2;wg.add(tire);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.275,.275,.305,16),chrome);rim.rotation.z=Math.PI/2;wg.add(rim);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.32,12),dark);hub.rotation.z=Math.PI/2;wg.add(hub);
 for(let s of [-1,1]){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,5,12),chrome);ring.rotation.y=Math.PI/2;ring.position.x=s*.16;wg.add(ring);
 }
 for(let k=0;k<5;k++){
  const spoke=box(wg,chrome,[0,0,0],[.035,.38,.045]);spoke.rotation.x=k*Math.PI*2/5;
 }
}
const headLights=[];
for(const side of [-1,1]){const l=new THREE.SpotLight('#d6f5ff',0,42,.35,.55,1.5);l.position.set(side*.62,.91,2.15);l.target.position.set(side*.8,.2,18);car.add(l,l.target);headLights.push(l)}
car.position.set(0,0,-12);

const hemi=new THREE.HemisphereLight('#b7d9ec','#242931',1.45);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d6',2.2);sun.position.set(-80,120,50);scene.add(sun);
scene.fog=new THREE.FogExp2('#9aadb8',.0019);
const ambientNight=new THREE.AmbientLight('#7093b1',.12);scene.add(ambientNight);

const presets=[
 {name:'DAY',bg:'#a8c9d8',fog:'#a8c9d8',fogD:.00135,hemi:2.05,sun:3.05,sunColor:'#fff2d6',night:0,exposure:1.04},
 {name:'SUNSET',bg:'#bd7459',fog:'#bd8065',fogD:.00165,hemi:1.15,sun:2.45,sunColor:'#ff9b55',night:0,exposure:1.25},
 {name:'NIGHT',bg:'#08121e',fog:'#111d2a',fogD:.00225,hemi:.48,sun:.22,sunColor:'#688cb7',night:1,exposure:1.35}
];
let presetIndex=2,cameraMode=0;
function applyPreset(){const p=presets[presetIndex];scene.background=new THREE.Color(p.bg);scene.fog.color.set(p.fog);scene.fog.density=p.fogD;hemi.intensity=p.hemi;sun.intensity=p.sun;sun.color.set(p.sunColor);ambientNight.intensity=p.night?.4:.03;renderer.toneMappingExposure=p.exposure;headLights.forEach(l=>l.intensity=p.night?10:0);document.querySelector('#timeBtn b').textContent='◈ '+p.name;document.querySelector('#mobileTime').textContent='◈ '+p.name;document.querySelector('#toast').textContent=p.name+' LIGHTING // DISTRICT 09';showToast();}
function showToast(){const el=document.querySelector('#toast');el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),1050)}
function cycleTime(){presetIndex=(presetIndex+1)%presets.length;applyPreset()}
applyPreset();
const checkpoints=[[0,84],[86,90],[90,0],[0,-6],[-86,0],[-90,-90],[0,-96],[0,84]];
let gateIndex=0,passed=0,lapTime=0,bestTime=0;
const gate=new THREE.Group();scene.add(gate);
const gateRing=new THREE.Mesh(new THREE.TorusGeometry(3.2,.12,8,32),new THREE.MeshBasicMaterial({color:'#d8ff3f'}));gate.add(gateRing);
const gateGlow=new THREE.PointLight('#d8ff3f',3,20,2);gate.add(gateGlow);
const gateBase=new THREE.Mesh(new THREE.CylinderGeometry(.3,.5,.5,8),mat('#d8ff3f',.3,.2,{emissive:'#d8ff3f',emissiveIntensity:1.3}));gateBase.position.y=.25;gate.add(gateBase);
function placeGate(){const [x,z]=checkpoints[gateIndex];gate.position.set(x,3.8,z);}
placeGate();

const input={left:false,right:false,accelerate:false,brake:false,handbrake:false,nitro:false};
const keys=new Set();let yaw=0,vx=0,vz=0,nitro=100,boostTime=0,steerInput=0,kmh=0,wasMoving=false;
const heldMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake',Space:'handbrake',ShiftLeft:'nitro',ShiftRight:'nitro'};
function syncInput(){for(const key of Object.keys(input))input[key]=[...keys].some(k=>heldMap[k]===key)||input[key+'_touch']===true;}
window.addEventListener('keydown',e=>{if(heldMap[e.code]){e.preventDefault();keys.add(e.code);syncInput();}if(e.code==='KeyC'&&!e.repeat)toggleCamera();if(e.code==='Digit1'){presetIndex=0;applyPreset()}if(e.code==='Digit2'){presetIndex=1;applyPreset()}if(e.code==='Digit3'){presetIndex=2;applyPreset()}if(e.code==='KeyR'&&!e.repeat)resetCar();});
window.addEventListener('keyup',e=>{keys.delete(e.code);syncInput()});window.addEventListener('blur',()=>{keys.clear();for(const k of Object.keys(input))input[k]=false});
document.querySelectorAll('[data-control]').forEach(btn=>{
 const action=btn.dataset.control;
 const down=e=>{e.preventDefault();btn.classList.add('active');input[action+'_touch']=true;syncInput();if(btn.setPointerCapture&&e.pointerId!==undefined)btn.setPointerCapture(e.pointerId)};
 const up=e=>{e.preventDefault();btn.classList.remove('active');input[action+'_touch']=false;syncInput()};
 btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);
});
document.querySelector('#timeBtn').addEventListener('click',cycleTime);document.querySelector('#mobileTime').addEventListener('click',cycleTime);
document.querySelector('#camBtn').addEventListener('click',toggleCamera);document.querySelector('#mobileCam').addEventListener('click',toggleCamera);document.querySelector('#resetBtn').addEventListener('click',resetCar);
function toggleCamera(){cameraMode=1-cameraMode;document.querySelector('#camBtn b').textContent=cameraMode?'COCKPIT':'CHASE';document.querySelector('#mobileCam').textContent='CAM · '+(cameraMode?'COCKPIT':'CHASE');showToast();}
function resetCar(){car.position.set(0,0,-12);yaw=0;vx=0;vz=0;boostTime=0;document.querySelector('#driveStatus').textContent='SYSTEMS ONLINE';showToast();}

// A quiet synthesized motor tone starts only after the first driving input.
let audioCtx=null,engineOsc=null,engineGain=null;
function startEngineAudio(){if(audioCtx)return;try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audioCtx.createOscillator();const overtone=audioCtx.createOscillator();const mix=audioCtx.createGain();engineGain=audioCtx.createGain();engineOsc.type='sawtooth';overtone.type='triangle';engineOsc.frequency.value=44;overtone.frequency.value=89;mix.gain.value=.18;engineGain.gain.value=.0001;engineOsc.connect(mix);overtone.connect(mix);mix.connect(engineGain);engineGain.connect(audioCtx.destination);engineOsc.start();overtone.start()}catch(e){}}
function updateAudio(){if(!audioCtx)return;const rev=820+Math.abs(kmh)*28+(input.accelerate?400:0)+(input.nitro&&nitro>0?360:0);engineOsc.frequency.setTargetAtTime(rev/14,audioCtx.currentTime,.08);engineGain.gain.setTargetAtTime(wasMoving?.025:.0001,audioCtx.currentTime,.16)}

const mapCanvas=document.querySelector('#minimap'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){const w=mapCanvas.width,h=mapCanvas.height,cx=w/2,cy=h/2,s=.53;mapCtx.clearRect(0,0,w,h);mapCtx.fillStyle='rgba(16,26,34,.82)';mapCtx.fillRect(0,0,w,h);mapCtx.strokeStyle='rgba(155,178,188,.42)';mapCtx.lineWidth=7*s;for(let i=-2;i<=2;i++){mapCtx.beginPath();mapCtx.moveTo(cx+i*90*s,0);mapCtx.lineTo(cx+i*90*s,h);mapCtx.stroke();mapCtx.beginPath();mapCtx.moveTo(0,cy+i*90*s);mapCtx.lineTo(w,cy+i*90*s);mapCtx.stroke()}mapCtx.strokeStyle='rgba(220,255,255,.35)';mapCtx.lineWidth=1;for(let i=-2;i<=2;i++){mapCtx.beginPath();mapCtx.moveTo(cx+i*90*s,0);mapCtx.lineTo(cx+i*90*s,h);mapCtx.stroke();mapCtx.beginPath();mapCtx.moveTo(0,cy+i*90*s);mapCtx.lineTo(w,cy+i*90*s);mapCtx.stroke()}const gx=cx+(gate.position.x-car.position.x)*s,gy=cy+(gate.position.z-car.position.z)*s;mapCtx.fillStyle='#d8ff3f';mapCtx.beginPath();mapCtx.arc(gx,gy,4,0,Math.PI*2);mapCtx.fill();mapCtx.save();mapCtx.translate(cx,cy);mapCtx.rotate(-yaw);mapCtx.fillStyle='#ff334b';mapCtx.beginPath();mapCtx.moveTo(0,-7);mapCtx.lineTo(5,5);mapCtx.lineTo(0,3);mapCtx.lineTo(-5,5);mapCtx.closePath();mapCtx.fill();mapCtx.restore();}

let prevX=car.position.x,prevZ=car.position.z;
function update(dt){
 // smooth controller inputs and believable rear-wheel-drive weight transfer
 const throttle=input.accelerate?1:0,brake=input.brake?1:0,steer=(input.left?-1:0)+(input.right?1:0);
 const hb=input.handbrake,boosting=input.nitro&&nitro>0&&throttle>0;
 if(throttle||brake||steer)startEngineAudio();
 let forward=vx*Math.sin(yaw)+vz*Math.cos(yaw),lateral=vx*Math.cos(yaw)-vz*Math.sin(yaw);
 if(throttle)forward+= (boosting?25:17.5)*dt;
 if(brake){if(forward>.5)forward=Math.max(0,forward-31*dt);else forward-=10*dt;}
 if(!throttle&&!brake)forward*=Math.max(0,1-1.08*dt);
 if(hb)forward*=Math.max(0,1-1.25*dt);
 const max=boosting?69:58;forward=THREE.MathUtils.clamp(forward,-9,max);
 if(boosting){nitro=Math.max(0,nitro-23*dt);boostTime=.22}else{nitro=Math.min(100,nitro+3.1*dt);boostTime=Math.max(0,boostTime-dt)}
 const speedFactor=THREE.MathUtils.clamp(Math.abs(forward)/7,0,1.35);
 const steerTarget=steer;
 steerInput=THREE.MathUtils.damp(steerInput,steerTarget,7.5,dt);
 yaw-=steerInput*(hb?1.95:1.62)*speedFactor*Math.sign(forward||1)*dt;
 // lateral grip softens at speed and releases dramatically for handbrake drift
 const grip=hb?1.0:THREE.MathUtils.lerp(9.8,4.7,THREE.MathUtils.clamp(Math.abs(forward)/48,0,1));
 lateral*=Math.max(0,1-grip*dt);
 vx=Math.sin(yaw)*forward+Math.cos(yaw)*lateral;
 vz=Math.cos(yaw)*forward-Math.sin(yaw)*lateral;
 prevX=car.position.x;prevZ=car.position.z;car.position.x+=vx*dt;car.position.z+=vz*dt;
 // keep the ride in the district and stop at solid building facades
 for(const b of buildingBounds){if(Math.abs(car.position.x-b.x)<b.w+1.25&&Math.abs(car.position.z-b.z)<b.d+2.25){car.position.x=prevX;car.position.z=prevZ;vx*=-.12;vz*=-.12;document.querySelector('#driveStatus').textContent='BODYWORK CONTACT';setTimeout(()=>{if(document.querySelector('#driveStatus').textContent==='BODYWORK CONTACT')document.querySelector('#driveStatus').textContent='SYSTEMS ONLINE'},700);break}}
 // keep the player inside the modeled district
 car.position.x=THREE.MathUtils.clamp(car.position.x,-245,245);car.position.z=THREE.MathUtils.clamp(car.position.z,-245,245);
 car.rotation.y=yaw;
 const speedAbs=Math.hypot(vx,vz);kmh=speedAbs*3.6;wasMoving=kmh>4;
 visual.rotation.z=THREE.MathUtils.damp(visual.rotation.z,-steerInput*Math.min(speedAbs/42,.12),3,dt);
 visual.position.y=.018*Math.sin(clock.elapsedTime*speedAbs*.55);
 for(const w of wheelGroups){w.group.rotation.y=(w.z>0?steerInput*.38:0);const tire=w.group.children[0];tire.rotation.x+=forward*dt/.42;}
 steering.rotation.z=-steerInput*.52;
 // checkpoint triggers, consecutive route targets guide a full district lap
 const [gx,gz]=checkpoints[gateIndex];if(Math.hypot(car.position.x-gx,car.position.z-gz)<6.5){passed++;gateIndex=(gateIndex+1)%checkpoints.length;placeGate();if(gateIndex===0){bestTime=lapTime;lapTime=0}showToast();document.querySelector('#toast').textContent='CHECKPOINT '+String(passed).padStart(2,'0')+' // CLEAN LINE';}
 lapTime+=dt;
 kmh=Math.max(0,kmh);const display=Math.round(kmh).toString().padStart(3,'0');document.querySelector('#speed').textContent=display;document.querySelector('#rpm').textContent=Math.round(850+Math.min(kmh/240,1)*6300+(throttle?420:0)).toString().padStart(4,'0');document.querySelector('#gear').textContent=kmh<1?'N':Math.min(6,Math.floor(kmh/38)+1);document.querySelector('#tach').style.width=Math.min(100,(kmh/240)*100)+'%';document.querySelector('#nitroFill').style.width=nitro+'%';document.querySelector('#nitroHint').textContent=boosting?'BOOST ACTIVE':(nitro>99?'SHIFT · BOOST':'RECHARGING');
 updateAudio();updateCamera(dt);drawMap();
}
const camPos=new THREE.Vector3(),camAim=new THREE.Vector3(),desiredPos=new THREE.Vector3(),desiredAim=new THREE.Vector3();
function updateCamera(dt){
 if(cameraMode===0){desiredPos.copy(car.localToWorld(new THREE.Vector3(0,4.8,-10.7)));desiredAim.copy(car.localToWorld(new THREE.Vector3(0,1.05,4.2)));camera.position.lerp(desiredPos,1-Math.exp(-4.3*dt));camAim.lerp(desiredAim,1-Math.exp(-5.5*dt));camera.lookAt(camAim);camera.fov=THREE.MathUtils.damp(camera.fov,kmh>130?68:62,2,dt);camera.updateProjectionMatrix();}
 else{desiredPos.copy(car.localToWorld(new THREE.Vector3(0,1.25,.04)));desiredAim.copy(car.localToWorld(new THREE.Vector3(0,1.28,12)));camera.position.lerp(desiredPos,1-Math.exp(-12*dt));camAim.lerp(desiredAim,1-Math.exp(-12*dt));camera.lookAt(camAim);camera.fov=67;camera.updateProjectionMatrix();}
}
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.035);update(dt);renderer.render(scene,camera)}
updateCamera(.016);frame();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight)});
document.querySelector('#loading').classList.add('hidden');
