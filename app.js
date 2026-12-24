const $ = id => document.getElementById(id);
const video=$("video"), overlay=$("overlay"), ctx=overlay.getContext("2d");
let stream=null, points=[], baseline=null, estimate=null, score=501, darts=3, visit=0, history=[];
let challengeTimer=null;

function setStatus(text){$("cameraStatus").textContent=text}
function sizeCanvas(){const r=video.getBoundingClientRect();overlay.width=Math.max(1,Math.round(r.width*devicePixelRatio));overlay.height=Math.max(1,Math.round(r.height*devicePixelRatio));drawPoints()}
function drawPoints(){ctx.clearRect(0,0,overlay.width,overlay.height);points.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x*overlay.width,p.y*overlay.height,7*devicePixelRatio,0,Math.PI*2);ctx.fillStyle="#c8f36a";ctx.fill();ctx.fillStyle="#10151d";ctx.font=`bold ${10*devicePixelRatio}px sans-serif`;ctx.textAlign="center";ctx.fillText(String(i+1),p.x*overlay.width,p.y*overlay.height+3*devicePixelRatio)})}
async function startCamera(){
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});video.srcObject=stream;await video.play();$("placeholder").style.display="none";setStatus("CAMERA LIVE");$("startCamera").disabled=true;$("stopCamera").disabled=false;$("calibrate").disabled=false;$("baseline").disabled=false;sizeCanvas();$("cameraHint").textContent="Camera is live. Keep the phone still and make sure the whole board is visible."}
 catch(e){$("cameraHint").textContent="Could not start camera: "+e.message+". Open this page in Safari over HTTPS and allow camera access.";setStatus("CAMERA ERROR")}
}
function stopCamera(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;$("placeholder").style.display="flex";setStatus("CAMERA OFF");$("startCamera").disabled=false;$("stopCamera").disabled=true;$("baseline").disabled=true;$("analyze").disabled=true;$("calibrate").disabled=true}
$("startCamera").onclick=startCamera;$("stopCamera").onclick=stopCamera;
$("calibrate").onclick=()=>{points=[];$("calStatus").textContent="Tap top, right, bottom, left edge of the scoring area in the video.";overlay.style.pointerEvents="auto";overlay.onclick=ev=>{if(points.length>=4)return;const r=overlay.getBoundingClientRect();points.push({x:(ev.clientX-r.left)/r.width,y:(ev.clientY-r.top)/r.height});drawPoints();$("calStatus").textContent=points.length+" of 4 points set";if(points.length===4){overlay.style.pointerEvents="none";overlay.onclick=null;$("calStatus").textContent="Board points saved. Keep the camera fixed.";$("analyze").disabled=!baseline}}};
$("resetCal").onclick=()=>{points=[];drawPoints();$("calStatus").textContent="0 of 4 points set";$("analyze").disabled=true};
function grab(){if(!video.videoWidth)throw Error("Camera is not ready");const c=document.createElement("canvas");c.width=320;c.height=240;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(video,0,0,320,240);return x.getImageData(0,0,320,240)}
$("baseline").onclick=()=>{try{baseline=grab();$("detectStatus").textContent="BASELINE SAVED";$("estimateNote").textContent="Now throw one dart, then tap Find new dart.";$("analyze").disabled=points.length!==4}catch(e){$("estimateNote").textContent=e.message}};
function detect(){
 if(!baseline)throw Error("Capture an empty-board baseline first");
 const now=grab(), a=baseline.data,b=now.data,w=320,h=240,mask=new Uint8Array(w*h);let count=0,sx=0,sy=0;
 // Compare blurred-ish downsampled frame differences. This is a visual-change heuristic, not object recognition.
 for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){let i=(y*w+x)*4;let d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>105){mask[y*w+x]=1;count++;sx+=x;sy+=y}}
 if(count<3)throw Error("No clear new change found. Try better lighting or recapture the baseline.");
 let cx=sx/count,cy=sy/count;
 // Reject broad scene changes; the centroid remains an approximate candidate only.
 let nx=cx/w,ny=cy/h;
 return {x:nx,y:ny,count,raw:now};
}
$("analyze").onclick=()=>{try{estimate=detect();const ring=scoreAt(estimate.x,estimate.y);$("estimate").textContent=ring.label;$("estimateNote").textContent=`Change centre at ${(estimate.x*100).toFixed(0)}%, ${(estimate.y*100).toFixed(0)}% of frame. ${estimate.count} changed samples. Confirm only if this matches the dart.`;$("detectStatus").textContent="CHECK RESULT";$("confirm").disabled=false;$("miss").disabled=false}catch(e){$("estimate").textContent="No confident estimate";$("estimateNote").textContent=e.message;$("detectStatus").textContent="RETRY"}};
function scoreAt(x,y){
 if(points.length!==4)return {label:"Uncalibrated",value:0};
 // Approximate map from the four clicked board boundary points to a circle using the average centre/radius.
 const [top,right,bottom,left]=points, cx=(top.x+right.x+bottom.x+left.x)/4,cy=(top.y+right.y+bottom.y+left.y)/4;
 const rx=(Math.abs(right.x-left.x)+Math.abs(top.x-bottom.x))/4, ry=(Math.abs(right.y-left.y)+Math.abs(top.y-bottom.y))/4;
 const dx=(x-cx)/(rx||1),dy=(y-cy)/(ry||1),r=Math.sqrt(dx*dx+dy*dy);
 if(r>1)return {label:"Outside board / miss",value:0};
 const angle=(Math.atan2(dx,-dy)+2*Math.PI)%(2*Math.PI);
 const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 const sector=Math.floor((angle+Math.PI/20)/(Math.PI/10))%20, n=order[sector];
 let mult=1;if(r<.105)mult=2;else if(r<.18)mult=3;else if(r>.88&&r<.96)mult=2;
 return {label:`${mult===1?"Single":mult===2?"Double":"Triple"} ${n} · ${n*mult}`,value:n*mult};
}
$("confirm").onclick=()=>{if(!estimate)return;const r=scoreAt(estimate.x,estimate.y);applyScore(r.value,r.label);baseline=estimate.raw;estimate=null;$("confirm").disabled=true;$("miss").disabled=true;$("estimate").textContent="Score recorded";$("estimateNote").textContent="Capture the next throw when ready."};
$("miss").onclick=()=>{applyScore(0,"Miss");if(estimate)baseline=estimate.raw;estimate=null;$("confirm").disabled=true;$("miss").disabled=true;$("estimate").textContent="Miss recorded"};
function applyScore(v,label){history.push({score,darts,visit});if($("mode").value==="x01"){if(score-v>=0)score-=v;else label="Bust — score unchanged"}visit+=v;darts--;if(darts===0){darts=3;visit=0}update();$("estimateNote").textContent=label}
function update(){$("score").textContent=score;$("visit").textContent=visit;$("dartsLeft").textContent=darts;$("undo").disabled=!history.length}
$("undo").onclick=()=>{const h=history.pop();if(h){score=h.score;darts=h.darts;visit=h.visit;update()}};
$("starting").onchange=()=>newGame();$("newGame").onclick=newGame;
function newGame(){score=Number($("starting").value);darts=3;visit=0;history=[];baseline=null;update();$("undo").disabled=true;$("estimate").textContent="—";$("estimateNote").textContent="Capture an empty-board baseline before your next throw.";$("baseline").disabled=!stream;$("analyze").disabled=true;$("detectStatus").textContent="WAITING"}
$("challenge").onclick=()=>{$("challengeText").textContent="Challenge started: hit 20, then 19, then 18. Your turn — good luck!";$("challenge").style.display="none";setTimeout(()=>{$("challengeText").textContent="Challenge ready again. Hit 20, 19 and 18 — one dart each.";$("challenge").style.display="inline-block"},20000)};
window.addEventListener("resize",sizeCanvas);
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
update();
