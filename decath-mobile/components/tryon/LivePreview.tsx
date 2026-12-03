"use client";
/* eslint-disable @next/next/no-img-element -- catalogue and in-memory transparent layer are canvas inputs */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar } from "@/components/ui";
import { products, getProduct, img,  inr } from "@/lib/products";
import { DEFAULT_FITTING_PRODUCT, FITTING_ASSETS, supportsFitting } from "@/lib/tryon/assets";
import { FittingRenderer, type GarmentLayer } from "@/lib/tryon/renderer";
import type { Point } from "@/lib/tryon/geometry";
import type { Rig } from "@/lib/tryon/mesh";
import FittingBuy from "@/components/tryon/FittingBuy";
import AiLive from "@/components/tryon/AiLive";
import AiPhoto from "@/components/tryon/AiPhoto";
import FitRecall from "@/components/experiences/FitRecall";
/** One fixed, reviewed ease for every top; shoppers do not tune it. */
const FIT={scale:1.08,offset:0};
const eligible=products.filter(p=>supportsFitting(p.id));
type Frame = {points:Point[];occlusion:{data:ArrayBuffer;width:number;height:number}|null;received:number;timestamp:number;inferenceMs:number};
type Reply = {type:string;timestamp?:number;id?:number;phase?:string;message?:string;image?:ImageBitmap;rig?:Rig;width?:number;height?:number;points?:Point[];occlusion?:ArrayBuffer;maskWidth?:number;maskHeight?:number;inferenceMs?:number};
export default function LivePreview(){
  const params=useSearchParams();
  const [productId,setProductId]=useState(DEFAULT_FITTING_PRODUCT);
  const p=getProduct(productId)!;
  const requested=params.get("product");
  const unsupported=!!requested && !!getProduct(requested) && !supportsFitting(requested);
  const [live,setLive]=useState(false),[starting,setStarting]=useState(false),[error,setError]=useState("");
  const [assetReady,setAssetReady]=useState(false),[retry,setRetry]=useState(0);
  const [status,setStatus]=useState("Camera off"),[mirror,setMirror]=useState(true),[compare,setCompare]=useState(false);
  const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null),stream=useRef<MediaStream|null>(null),worker=useRef<Worker|null>(null);
  const maskWorker=useRef<Worker|null>(null),maskReady=useRef(false),maskBusy=useRef(false);
  const foreground=useRef<{data:ArrayBuffer;width:number;height:number;points:Point[];received:number}|null>(null);
  const maskPoints=useRef<Point[]>([]);
  const startup=useRef<Promise<Worker>|null>(null),workerReady=useRef(false),generation=useRef(0),assetGeneration=useRef(0),active=useRef(false),animation=useRef(0),inflight=useRef(false);
  const layer=useRef<GarmentLayer|null>(null),result=useRef<Frame|null>(null),renderer=useRef<FittingRenderer|null>(null);
  const pending=useRef(new Map<number,{resolve:(layer:GarmentLayer)=>void;reject:(error:Error)=>void}>());
  const settings=useRef({mirror,compare,productId});settings.current={mirror,compare,productId};
  const mounted=useRef(true);
  const cache=useRef(new Map<string,GarmentLayer>());
  const photo=useRef<HTMLImageElement|null>(null);
  const [photoOn,setPhotoOn]=useState(false),[photoResult,setPhotoResult]=useState<{frame:Frame}|null>(null);
  const photoWait=useRef<((frame:Frame)=>void)|null>(null);
  const [filter,setFilter]=useState<"all"|"tee"|"tank">("all");
  const [shot,setShot]=useState<string|null>(null);
  const [aiAvailable,setAiAvailable]=useState(false),[aiOpen,setAiOpen]=useState(false);
  useEffect(()=>{fetch("/api/try-on/token").then(r=>r.json()).then(d=>setAiAvailable(!!d.available)).catch(()=>{});},[]);
  const shown=eligible.filter(item=>filter==="all"||(filter==="tank")===/tank/i.test(item.shortName));
  useEffect(()=>{if(requested && supportsFitting(requested))setProductId(requested);},[requested]);
  function getEngine():Promise<Worker>{
    if(startup.current)return startup.current;
    startup.current=new Promise((resolve,reject)=>{
      if(typeof Worker==="undefined" || typeof OffscreenCanvas==="undefined"){reject(new Error("Camera preview is not supported in this browser. Try a recent Chrome, Edge or Safari."));return;}
      const w=new Worker(new URL("../../lib/tryon/vision.worker.ts",import.meta.url));worker.current=w;
      let settled=false;
      const timeout=setTimeout(()=>fail("The preview took too long to get ready. Check your connection and retry."),90000);
      function fail(message:string){
        if(worker.current!==w)return;
        clearTimeout(timeout);workerReady.current=false;
        if(!settled){settled=true;reject(new Error(message));}
        for(const task of pending.current.values())task.reject(new Error(message));pending.current.clear();
        w.terminate();if(worker.current===w){worker.current=null;startup.current=null;}
        if(mounted.current){setError(message);}
      }
      w.onerror=()=>fail("The preview could not start. Please retry.");
      w.onmessage=(event:MessageEvent<Reply>)=>{
        const m=event.data;
        if(m.type==="ready"){
          clearTimeout(timeout);settled=true;workerReady.current=true;
          resolve(w);
        }else if(m.type==="asset"){
          const task=pending.current.get(m.id!);pending.current.delete(m.id!);
          if(task && m.image && m.rig)task.resolve({image:m.image,rig:m.rig,width:m.width!,height:m.height!});else m.image?.close();
        }else if(m.type==="frame"){
          if(m.id!==generation.current)return;
          if(photoWait.current){const done=photoWait.current;photoWait.current=null;done({points:m.points??[],occlusion:m.occlusion?{data:m.occlusion,width:m.maskWidth!,height:m.maskHeight!}:null,received:performance.now(),timestamp:m.timestamp??performance.now(),inferenceMs:m.inferenceMs??0});return;}
          inflight.current=false;result.current={points:m.points??[],occlusion:m.occlusion?{data:m.occlusion,width:m.maskWidth!,height:m.maskHeight!}:null,received:performance.now(),timestamp:m.timestamp??performance.now(),inferenceMs:m.inferenceMs??0};
        }else if(m.type==="error"){
          if(m.phase==="init"){fail(m.message??"Could not load the models.");return;}
          if(m.phase==="asset"){const task=pending.current.get(m.id!);pending.current.delete(m.id!);task?.reject(new Error(m.message));}
          if(m.phase==="frame" && m.id===generation.current){inflight.current=false;result.current=null;if(mounted.current)setError("Body tracking was interrupted. Stop and restart the camera.");}
        }
      };
      w.postMessage({type:"init"});
    });
    return startup.current;
  }
  function startMaskEngine(){
    if(maskWorker.current)return;
    const w=new Worker(new URL("../../lib/tryon/vision.worker.ts",import.meta.url));maskWorker.current=w;
    const fail=()=>{maskReady.current=false;maskBusy.current=false;foreground.current=null;w.terminate();if(maskWorker.current===w)maskWorker.current=null;if(mounted.current)setError("The preview was interrupted. Stop and restart the camera.");};
    w.onerror=fail;
    w.onmessage=(event:MessageEvent<Reply>)=>{const m=event.data;
      if(m.type==="ready")maskReady.current=true;
      if(m.type==="error")fail();
      if(m.type==="mask"&&m.id===generation.current){maskBusy.current=false;if(m.occlusion)foreground.current={data:m.occlusion,width:m.maskWidth!,height:m.maskHeight!,points:maskPoints.current,received:performance.now()};}
    };
    w.postMessage({type:"init",role:"mask"});
  }
  useEffect(()=>{
    const request=++assetGeneration.current;const abort=new AbortController();
    layer.current=cache.current.get(productId)??null;setAssetReady(!!layer.current);setError("");
    renderer.current?.reset();
    if(layer.current)return;
    (async()=>{
      try{
        const w=await getEngine();
        if(abort.signal.aborted)return;
        const response=await fetch(`/api/try-on/asset?product=${productId}`,{signal:abort.signal});
        if(!response.ok)throw new Error("The garment photograph could not load. Please retry.");
        const bitmap=await createImageBitmap(await response.blob(),{resizeWidth:640});
        if(abort.signal.aborted){bitmap.close();return;}
        const prepared=await new Promise<GarmentLayer>((resolve,reject)=>{pending.current.set(request,{resolve,reject});w.postMessage({type:"asset",id:request,image:bitmap,flat:!!FITTING_ASSETS[productId].flat},[bitmap]);});
        if(abort.signal.aborted||request!==assetGeneration.current){prepared.image.close();return;}
        cache.current.set(productId,prepared);layer.current=prepared;renderer.current?.reset();
        setAssetReady(true);
      }catch{if(!abort.signal.aborted){setError("We couldn’t prepare this top. Please choose another or retry.");}}
    })();
    return()=>abort.abort();
  },[productId,retry]);
  function stopCamera(){
    generation.current++;active.current=false;cancelAnimationFrame(animation.current);inflight.current=false;maskBusy.current=false;result.current=null;foreground.current=null;renderer.current?.reset();
    stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;
    setLive(false);setStarting(false);
    // hiding the page stops the camera, but must not wipe a photo the shopper is looking at
    if(photo.current)return;
    if(canvas.current)canvas.current.getContext("2d")?.clearRect(0,0,canvas.current.width,canvas.current.height);
    setCompare(false);setStatus("Camera off");
  }
  function clearPhoto(){generation.current++;photoWait.current=null;photo.current=null;setPhotoOn(false);setPhotoResult(null);setCompare(false);setStatus("Camera off");canvas.current?.getContext("2d")?.clearRect(0,0,canvas.current.width,canvas.current.height);}
  /** A still photo goes through the same on-device models as a camera frame. */
  async function tryPhoto(file:File){
    stopCamera();clearPhoto();setError("");
    const run=generation.current;
    try{
      const source=await createImageBitmap(file);
      const ratio=Math.min(1,1280/Math.max(source.width,source.height));
      const scaled=document.createElement("canvas");scaled.width=Math.round(source.width*ratio);scaled.height=Math.round(source.height*ratio);
      scaled.getContext("2d")!.drawImage(source,0,0,scaled.width,scaled.height);source.close();
      const image=new Image();image.src=scaled.toDataURL("image/jpeg",.92);await image.decode();
      if(run!==generation.current)return;
      photo.current=image;setPhotoOn(true);setStatus("Finding your shoulders…");
      renderer.current=new FittingRenderer();
      canvas.current!.width=image.naturalWidth;canvas.current!.height=image.naturalHeight;canvas.current!.getContext("2d")!.drawImage(image,0,0);
      const engine=await getEngine();
      const bitmap=await createImageBitmap(scaled,{resizeWidth:384,resizeHeight:Math.round(384*scaled.height/scaled.width)});
      if(run!==generation.current){bitmap.close();return;}
      photoWait.current=frame=>{if(run===generation.current)setPhotoResult({frame});};
      engine.postMessage({type:"frame",id:run,image:bitmap,timestamp:performance.now()},[bitmap]);
    }catch{if(run===generation.current){clearPhoto();setError("That photo could not be opened. Try a clear JPG or PNG, facing the camera.");}}
  }
  useEffect(()=>{
    const image=photo.current,c=canvas.current;
    if(!photoOn||!photoResult||!image||!c)return;
    const {frame}=photoResult;renderer.current!.reset();
    const rig=renderer.current!.draw(c,image,assetReady?layer.current:null,frame.points,frame.occlusion,{...FIT,compare,fresh:true});
    setStatus(!rig?"Shoulders not found. Try another photo":!assetReady?"Preparing your top…":compare?"Original photo":"Tap another top to compare");
  },[photoOn,photoResult,assetReady,productId,compare]);
  function capture(){
    const c=canvas.current;if(!c||!c.width)return;
    const out=document.createElement("canvas");out.width=c.width;out.height=c.height;
    const g=out.getContext("2d")!;
    if(live&&mirror){g.translate(c.width,0);g.scale(-1,1);}
    g.drawImage(c,0,0);setShot(out.toDataURL("image/jpeg",.92));
  }
  const [photoAi,setPhotoAi]=useState(false),[aiInput,setAiInput]=useState<string|null>(null);
  useEffect(()=>{fetch("/api/try-on/photo").then(r=>r.json()).then(d=>setPhotoAi(!!d.available)).catch(()=>{});},[]);
  /** The AI gets the shopper's own picture, never the one with our overlay on it. */
  function openAiPhoto(){
    const source=photoOn?photo.current:video.current;if(!source)return;
    const w=source instanceof HTMLVideoElement?source.videoWidth:source.naturalWidth,h=source instanceof HTMLVideoElement?source.videoHeight:source.naturalHeight;
    if(!w||!h)return;
    const ratio=Math.min(1,1280/Math.max(w,h));
    const out=document.createElement("canvas");out.width=Math.round(w*ratio);out.height=Math.round(h*ratio);
    out.getContext("2d")!.drawImage(source,0,0,out.width,out.height);
    setAiInput(out.toDataURL("image/jpeg",.9));
  }
  function choose(id:string){setProductId(id);setCompare(false);if(!photoOn)result.current=null;}
  useEffect(()=>{
    mounted.current=true;const hide=()=>{if(document.hidden)stopCamera();};document.addEventListener("visibilitychange",hide);
    // These refs own camera/worker resources rather than rendered DOM nodes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return()=>{mounted.current=false;generation.current++;active.current=false;cancelAnimationFrame(animation.current);stream.current?.getTracks().forEach(t=>t.stop());worker.current?.terminate();maskWorker.current?.terminate();maskWorker.current=null;maskReady.current=false;startup.current=null;worker.current=null;workerReady.current=false;for(const task of pending.current.values())task.reject(new Error("Preview closed"));pending.current.clear();for(const item of cache.current.values())item.image.close();cache.current.clear();layer.current=null;document.removeEventListener("visibilitychange",hide);};
  },[]);
  async function startCamera(){
    if(live||starting)return;
    clearPhoto();
    const run=++generation.current;setStarting(true);setError("");setStatus("Opening your camera…");
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error("Camera access needs HTTPS or localhost and a supported browser.");
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:960}},audio:false});
      if(run!==generation.current){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;const v=video.current;if(!v)throw new Error("The camera view is unavailable.");v.srcObject=media;await v.play();
      if(run!==generation.current)return;
      active.current=true;startMaskEngine();setLive(true);setStarting(false);renderer.current=new FittingRenderer();
      let lastFrameTime=-1,lastInference=0,lastMask=0,lastStatus=0,creating=false,creatingMask=false;
      const tick=()=>{
        if(!active.current||generation.current!==run)return;
        const v=video.current,c=canvas.current,now=performance.now();
        if(v&&c&&v.readyState>=2){
          const packet=result.current,d=settings.current;
          const fresh=!!packet&&now-packet.timestamp<450;
          const mask=foreground.current;const usableMask=mask&&now-mask.received<500?mask:null;
          const rig=renderer.current!.draw(c,v,layer.current,packet?.points??[],fresh?usableMask:null,{scale:FIT.scale,offset:FIT.offset,compare:d.compare,fresh,timestamp:packet?.timestamp});
          if(now-lastStatus>400){
            setStatus(!workerReady.current?"Loading the fitting engine…":!layer.current?"Preparing your selected garment…":!fresh?"Finding your shoulders…":!rig?"Face forward, shoulders and waist in view":d.compare?"Original camera · garment hidden":rig.estimated?"Step back so your waist shows":"Following your body");
            lastStatus=now;
          }
          if(workerReady.current&&worker.current&&layer.current&&!inflight.current&&!creating&&now-lastInference>25&&v.currentTime!==lastFrameTime){
            creating=true;lastInference=now;lastFrameTime=v.currentTime;
            createImageBitmap(v,{resizeWidth:384,resizeHeight:Math.round(384*v.videoHeight/v.videoWidth)}).then(bitmap=>{
              creating=false;
              if(!active.current||generation.current!==run||!worker.current){bitmap.close();return;}
              inflight.current=true;worker.current.postMessage({type:"frame",mode:"pose",id:run,image:bitmap,timestamp:now},[bitmap]);
            }).catch(()=>{creating=false;if(mounted.current)setError("This browser could not process camera frames. Try a recent Chrome or Edge.");});
          }
          if(maskReady.current&&maskWorker.current&&fresh&&!maskBusy.current&&!creatingMask&&now-lastMask>180){
            creatingMask=true;lastMask=now;const capturedPoints=packet!.points;
            createImageBitmap(v,{resizeWidth:256,resizeHeight:Math.round(256*v.videoHeight/v.videoWidth)}).then(bitmap=>{
              creatingMask=false;if(!active.current||generation.current!==run||!maskWorker.current){bitmap.close();return;}
              maskBusy.current=true;maskPoints.current=capturedPoints;maskWorker.current.postMessage({type:"frame",mode:"mask",id:run,image:bitmap,timestamp:now},[bitmap]);
            }).catch(()=>{creatingMask=false;});
          }
        }
        animation.current=requestAnimationFrame(tick);
      };tick();
    }catch(e){if(generation.current!==run)return;stopCamera();setError(e instanceof DOMException&&e.name==="NotAllowedError"?"Camera access was denied. Allow camera access in your browser and try again.":e instanceof Error?e.message:"The camera could not open.");}
  }
  const showing=live||photoOn;
  return <main className="fitting-page"><TopBar title="Live fitting room"/>
    {unsupported&&<p className="lab-notice mx-4 mt-4">Try-on is not available for {getProduct(requested!)?.shortName}. Choose a top below.</p>}
    {error&&<div role="alert" className="lab-notice mx-4 mt-4"><p>{error}</p>{!assetReady&&<button className="lab-button mt-3" onClick={()=>{if(!workerReady.current)startup.current=null;setRetry(n=>n+1);}}>Retry preparation</button>}</div>}
    <div className="fit-room">
      <section className="fit-room-mirror" aria-label="Fitting mirror">
        <div className="fit-room-stage">
          {aiOpen&&<AiLive product={p} onClose={()=>setAiOpen(false)}/>}
          <video ref={video} muted playsInline aria-hidden className="absolute h-px w-px opacity-0 pointer-events-none"/>
          <canvas ref={canvas} className={`fit-room-canvas ${!showing?"invisible":""}`} style={{transform:live&&mirror?"scaleX(-1)":undefined}} aria-label="Your picture wearing the selected top"/>
          {!showing&&<div className="fit-room-welcome">
            <img src={img(p.images[FITTING_ASSETS[p.id].image],320)} alt=""/>
            <h2>See it on you</h2><p>Face the camera in a fitted top, shoulders in view.</p>
            <button className="fit-room-primary" onClick={startCamera} disabled={starting||!assetReady}>{starting?"Opening camera…":assetReady?"Open live camera":error?"Preparation needed":"Preparing your top…"}</button>
            <label className="fit-room-secondary">Use a photo instead<input type="file" accept="image/*" className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)tryPhoto(file);}}/></label>
            {aiAvailable&&<button className="fit-room-secondary" onClick={()=>{stopCamera();setAiOpen(true);}}>✨ Try AI live (more realistic)</button>}
            <span>Camera and photo modes stay on your device.</span>
          </div>}
          {showing&&<>
            <button className="fit-room-chip fit-room-close" onClick={()=>{if(live)stopCamera();else clearPhoto();}} aria-label={live?"Stop camera":"Remove photo"}>✕</button>
            {live&&<button className="fit-room-chip fit-room-mirror-toggle" aria-pressed={mirror} onClick={()=>setMirror(!mirror)}>Mirror</button>}
            {!assetReady&&<div className="fit-room-loading" role="status">Preparing your top…</div>}
            <p className="fit-room-status" role="status">{assetReady?status:""}</p>
            <div className="fit-room-actions">
              <button className="fit-room-chip" aria-pressed={compare} onClick={()=>setCompare(!compare)}>{compare?"Try-on":"Original"}</button>
              <button className="fit-room-shutter" onClick={capture} aria-label="Take a snapshot"><span/></button>
              {photoAi?<button className="fit-room-chip" onClick={openAiPhoto}>✨ AI photo</button>:<span aria-hidden />}
            </div>
          </>}
        </div>
      </section>
      <div className="fit-room-side">
        <section className="fit-room-card" aria-label="Choose a top">
          <div className="fit-room-filters" role="group" aria-label="Type of top">{([["all","All"],["tee","T-shirts"],["tank","Tank tops"]] as const).map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
          <div className="fit-room-rail">{shown.map(item=><button key={item.id} aria-pressed={item.id===p.id} aria-label={`Try ${item.shortName}`} onClick={()=>choose(item.id)}>
            <img src={img(item.images[FITTING_ASSETS[item.id].image],160)} alt=""/><span>{inr(item.price)}</span></button>)}</div>
        </section>
        <FittingBuy key={p.id} product={p}/>
        <section className="fit-room-card"><FitRecall productId={p.id}/><Link className="fit-room-link" href="/fit">My fit memories →</Link></section>
        <p className="fit-room-note">A visual preview, not a size check. See the size guide before buying.</p>
      </div>
    </div>
    {aiInput&&<AiPhoto photo={aiInput} product={p} onClose={()=>setAiInput(null)}/>}
    {shot&&<div className="fit-room-shot" role="dialog" aria-modal="true" aria-label="Your snapshot"><div>
      <img src={shot} alt="Snapshot of your try-on"/>
      <a className="fit-room-primary" href={shot} download={`try-on-${p.id}.jpg`}>Save to device</a>
      <button className="fit-room-secondary" onClick={()=>setShot(null)}>Done</button>
    </div></div>}
  </main>;
}
