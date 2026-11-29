const api = window.WILX3D;
if (!api) throw new Error("Fleet integration not ready");
const en = api.language === "en";
const t = (es, eng) => en ? eng : es;
const styles = document.createElement("style");
styles.textContent =
".inspector-overlay{position:fixed;inset:0;z-index:2000;background:#071429dd;display:flex;align-items:center;justify-content:center;padding:15px;overscroll-behavior:contain}"+
".inspector-overlay[hidden]{display:none!important}.inspector-dialog{width:min(960px,100%);max-height:96dvh;overflow-y:auto;border-radius:16px;background:#f8fbff;border:1px solid #90b6dc;box-shadow:0 25px 75px #0009}"+
".inspector-head{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:17px 19px;background:linear-gradient(120deg,#112944,#245e93);color:white}.inspector-head h2{color:white;margin:0 0 4px;font-size:20px}.inspector-head p{margin:0;color:#c9e3fa;font-size:12px}"+
".inspector-close{border:1px solid #a3c9ec99;border-radius:9px;min-width:42px;min-height:42px;background:#ffffff1b;color:white;font-size:20px}"+
".inspector-canvas{width:100%;height:clamp(330px,51vh,530px);background:#eaf3fd;overflow:hidden;touch-action:none}.inspector-canvas canvas{display:block;touch-action:none}"+
".inspector-actions{display:flex;gap:8px;flex-wrap:wrap;padding:13px 18px 5px}.inspector-actions .btn{flex:1 1 145px}"+
".inspector-status{color:#315578;font-size:13px;line-height:1.5;margin:8px 18px 12px}.inspector-detail{margin:9px 18px;padding:12px;background:#eaf5ff;border:1px solid #c2ddf5;border-radius:10px;line-height:1.5;font-size:13px;overflow-wrap:anywhere}"+
".inspector-help{color:#506d8d;font-size:12px;line-height:1.5;margin:10px 18px 10px}"+
".inspector-credit{color:#5b748c;font-size:11px;margin:0 18px 17px;line-height:1.45}.inspector-credit a{color:#1b589e;text-decoration:underline}"+
".inspector-head-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.inspector-model-label{display:flex;flex-direction:column;gap:3px;color:#d6ecff;font-size:11px;font-weight:700}.inspector-model-label select{min-height:35px;max-width:190px;border:1px solid #9bb9d7;border-radius:8px;padding:6px 9px;background:#f1f8ff;color:#142e4d;font-size:13px;font-weight:700}.inspector-canvas iframe{display:block;width:100%;height:100%;border:0}.inspector-render-target{width:100%;height:100%}.inspector-actions[hidden]{display:none!important}"+
"@media(max-width:600px){.inspector-overlay{padding:0;align-items:stretch}.inspector-dialog{width:100%;max-height:100dvh;height:100dvh;border-radius:0;display:flex;flex-direction:column}.inspector-head{padding:11px 14px;gap:8px;flex-wrap:wrap}.inspector-head h2{font-size:17px}.inspector-head-controls{width:100%;justify-content:space-between}.inspector-model-label{flex:1}.inspector-model-label select{max-width:none;width:100%}.inspector-canvas{height:auto;min-height:260px;flex:1 1 47dvh}.inspector-actions{padding:10px 12px 3px}.inspector-detail{margin:8px 12px}.inspector-status,.inspector-help{margin:8px 12px}}";
document.head.append(styles);

const overlay = document.createElement("div");
overlay.className = "inspector-overlay";
overlay.hidden = true;
overlay.setAttribute("role", "dialog");
overlay.setAttribute("aria-modal", "true");
overlay.setAttribute("aria-labelledby", "inspectorTitle");
overlay.innerHTML =
'<div class="inspector-dialog"><div class="inspector-head"><div><h2 id="inspectorTitle"></h2><p id="inspectorSubtitle"></p></div>'+
'<div class="inspector-head-controls"><label class="inspector-model-label" for="inspectorModel">'+t("Modelo 3D","3D model")+'<select id="inspectorModel"><option value="ford">Ford Transit 2020</option><option value="rivian">Rivian EDV (Amazon)</option><option value="custom">'+t("Modelo propio (.GLB)","Custom model (.GLB)")+'</option></select></label>'+
'<button type="button" id="inspectorClose" class="inspector-close" aria-label="'+t("Cerrar","Close")+'">✕</button></div></div>'+
'<div id="inspectorStage" class="inspector-canvas"></div>'+
'<div class="inspector-actions" id="inspectorActions"><button type="button" class="btn" id="inspectorMark" disabled>'+t("Marcar daño","Mark damage")+'</button>'+
'<button type="button" class="btn secondary" id="inspectorView" disabled>'+t("Restablecer vista","Reset view")+'</button>'+
'<button type="button" class="btn secondary" id="inspectorReport" disabled>'+t("Registrar avería aquí","Report damage here")+'</button></div>'+
'<p id="inspectorStatus" class="inspector-status" role="status"></p>'+
'<div id="inspectorDetail" class="inspector-detail" hidden></div>'+
'<div id="inspectorSelection" class="inspector-detail" hidden></div>'+
'<p id="inspectorHelp" class="inspector-help">'+t("Desliza un dedo para girar, pellizca para acercar y toca Marcar daño para colocar un punto sobre la guagua.","Drag to rotate, pinch to zoom, and select Mark damage to place a point on the van.")+'</p>'+
'<p id="inspectorCredit" class="inspector-credit">Ford Transit 2020 · 3D: <a href="https://sketchfab.com/3d-models/2020-ford-transit-9801fbf49bfc456497495e45efa6df0c" target="_blank" rel="noopener noreferrer">tonielpro520 (Sketchfab)</a> · CC BY · '+t("Color y gráficos modificados para la demostración.","Paint and graphics modified for this demo.")+'</p></div>';
document.body.append(overlay);

const $ = id => document.getElementById(id);
let viewer=null, current=null, loadToken=0, oldScroll=null, modelObjectUrl=null;
const media=document.createElement("section");
media.style.cssText="margin:10px 18px;padding:12px;border:1px solid #b8d8f3;border-radius:10px;display:grid;gap:8px";
media.id="vehicleMedia";
media.innerHTML='<strong>'+t("Archivos del vehículo","Vehicle files")+'</strong><label>'+t("Cargar modelo 3D propio (.GLB)","Upload your own 3D model (.GLB)")+'<input id="customGlb" type="file" accept=".glb,model/gltf-binary" style="display:block;max-width:100%"></label><label>'+t("Guardar fotos del vehículo (hasta 8)","Save vehicle photos (up to 8)")+'<input id="vehiclePhotos" type="file" accept="image/*" multiple style="display:block;max-width:100%"></label><small id="vehicleMediaStatus" role="status"></small><div id="vehiclePhotoPreview" style="display:flex;gap:8px;flex-wrap:wrap"></div><small>'+t("Prueba local: los archivos se guardan solo en este navegador. La generación automática desde fotos aún no está disponible.","Local prototype: files are saved only in this browser. Automatic 3D generation from photos is not yet available.")+'</small>';
$("inspectorStage").after(media);
const capturePanel=document.createElement("section");
capturePanel.id="vehicleCapture";
capturePanel.style.cssText="margin:10px 18px;padding:14px;border:1px solid #90b6dc;border-radius:12px;background:white;display:grid;gap:10px;flex-shrink:0";
capturePanel.innerHTML='<h3 style="margin:0">'+t("Crear vehículo en 3D — captura de fotos","Create vehicle in 3D — photo capture")+'</h3><p style="margin:0">'+t("Estaciona el vehículo con autorización, en un lugar seguro, con luz uniforme. Mantén el vehículo completo en cada foto, camina alrededor y no cambies su posición. Evita personas, documentos y matrículas ajenas.","Park the authorized vehicle safely in even light. Keep the entire vehicle in each photo, walk around it and do not move it. Avoid people, documents and unrelated license plates.")+'</p><label for="captureAngle">'+t("Ángulo de la fotografía","Photo angle")+'</label><select id="captureAngle" style="width:100%;min-height:42px"></select><progress id="captureProgress" max="36" value="0" style="width:100%"></progress><p id="captureCount" role="status" style="margin:0"></p><div id="capturePreview"></div><button id="takeVehiclePhoto" class="btn" type="button">'+t("Tomar foto","Take photo")+'</button><input id="captureCamera" type="file" accept="image/*" capture="environment" hidden><button id="chooseVehiclePhoto" class="btn secondary" type="button">'+t("Elegir foto de la galería","Choose photo from library")+'</button><input id="captureGallery" type="file" accept="image/*" hidden><button id="removeCapturePhoto" class="btn secondary" type="button">'+t("Eliminar foto de este ángulo","Remove photo for this angle")+'</button><button id="finishCapture" class="btn secondary" type="button">'+t("Guardar captura y volver al modelo","Save capture and return to model")+'</button><p id="captureMessage" role="status" style="margin:0"></p><small>'+t("Prototipo local. Las fotos se guardan en este navegador; 36 tomas son una guía inicial, no garantizan una reconstrucción. El motor de generación automática aún no está conectado. Puedes cargar un GLB creado externamente.","Local prototype. Photos stay in this browser; 36 views are an initial guide, not a reconstruction guarantee. Automatic generation is not connected yet. You can upload an externally generated GLB.")+'</small>';
media.before(capturePanel);
const angles=Array.from({length:36},(_,i)=>({key:"view-"+i,label:(i<24?t("Altura media","Mid height"):t("Altura elevada segura","Safe elevated height"))+" · "+(i<24?i*15:(i-24)*30)+"° "+t("desde el frente","from the front")}));
angles.forEach((a,i)=>{const o=document.createElement("option");o.value=a.key;o.textContent=(i+1)+". "+a.label;$("captureAngle").append(o);});
let captureBusy=false,captureUrl=null,captureRequest=0,capturePicker=null;
function clearCapturePreview(){if(captureUrl)URL.revokeObjectURL(captureUrl);captureUrl=null;$("capturePreview").replaceChildren();}
async function refreshCapture(id,advance=false){
 const request=++captureRequest, data=await getMedia(id);
 if(current!==id||overlay.hidden||request!==captureRequest)return;
 const photos=data?.capturePhotos||{};
 if(advance){const next=angles.find(a=>!photos[a.key]);if(next)$("captureAngle").value=next.key;}
 const count=angles.filter(a=>photos[a.key]).length;
 $("captureProgress").value=count;$("captureCount").textContent=count+" / 36 "+t("fotos guardadas","photos saved");
 for(const o of $("captureAngle").options){const a=angles.find(x=>x.key===o.value);o.textContent=(photos[o.value]?"✓ ":"")+(angles.indexOf(a)+1)+". "+a.label;}
 clearCapturePreview();
 const f=photos[$("captureAngle").value];$("removeCapturePhoto").disabled=!f||captureBusy;
 if(f){captureUrl=URL.createObjectURL(f);const img=document.createElement("img");img.src=captureUrl;img.alt=t("Foto guardada para este ángulo","Saved photo for this angle");img.style.cssText="display:block;max-width:100%;max-height:190px;object-fit:contain;border-radius:8px";$("capturePreview").append(img);}
}
function captureError(error){console.error(error);$("captureMessage").textContent=t("No se pudo guardar o leer la foto. Comprueba el formato y espacio disponible.","Could not save or read the photo. Check format and available storage.");}
function captureControls(busy){captureBusy=busy;for(const id of ["takeVehiclePhoto","chooseVehiclePhoto","captureAngle","removeCapturePhoto"])$(id).disabled=busy;}
function pickCapture(input){if(!current||captureBusy)return;capturePicker={id:current,key:$("captureAngle").value};$(input).value="";$(input).click();}
$("takeVehiclePhoto").addEventListener("click",()=>pickCapture("captureCamera"));
$("chooseVehiclePhoto").addEventListener("click",()=>pickCapture("captureGallery"));
$("captureAngle").addEventListener("change",()=>{if(current)void refreshCapture(current).catch(captureError);});
async function saveCapture(e){
 const target=capturePicker,file=e.target.files?.[0];capturePicker=null;e.target.value="";
 if(!target||!file||target.id!==current||captureBusy)return;
 const {id,key}=target;
 if(!(file.type.startsWith("image/")||/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name))||file.size>20*1024*1024||!file.size){$("captureMessage").textContent=t("Selecciona una imagen de hasta 20 MB.","Choose an image up to 20 MB.");return;}
 captureControls(true);
 try{
  await patchMedia(id,old=>({...old,capturePhotos:{...old.capturePhotos,[key]:file}}));
  if(current===id){$("captureMessage").textContent=t("Foto guardada en este vehículo.","Photo saved to this vehicle.");await refreshCapture(id,true);}
 }catch(error){if(current===id)captureError(error);}finally{captureControls(false);if(current)void refreshCapture(current).catch(captureError);}
}
$("captureCamera").addEventListener("change",saveCapture);
$("captureGallery").addEventListener("change",saveCapture);
$("removeCapturePhoto").addEventListener("click",async()=>{
 const id=current,key=$("captureAngle").value;if(!id||captureBusy)return;
 captureControls(true);
 try{await patchMedia(id,old=>{const photos={...old.capturePhotos};delete photos[key];return {...old,capturePhotos:photos};});if(current===id)$("captureMessage").textContent=t("Foto eliminada.","Photo removed.");}
 catch(error){if(current===id)captureError(error);}finally{captureControls(false);if(current)void refreshCapture(current).catch(captureError);}
});
$("finishCapture").addEventListener("click",()=>media.scrollIntoView({block:"start",behavior:"smooth"}));
let dbPromise;
function mediaDB(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open("huxcasti-vehicle-media",1);req.onupgradeneeded=()=>req.result.createObjectStore("vehicles");req.onsuccess=()=>resolve(req.result);req.onerror=()=>{dbPromise=null;reject(req.error)};});
 return dbPromise;
}
async function mediaOp(mode,action){const db=await mediaDB();return new Promise((resolve,reject)=>{const tx=db.transaction("vehicles",mode);const req=action(tx.objectStore("vehicles"));tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error);});}
const getMedia=id=>mediaOp("readonly",store=>store.get(id));
async function patchMedia(id,change){
 const db=await mediaDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("vehicles","readwrite"), store=tx.objectStore("vehicles"), read=store.get(id);
  read.onsuccess=()=>{try{store.put(change(read.result||{}),id);}catch(error){tx.abort();reject(error);}};
  tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error||read.error);
 });
}
let photoUrls=[];
function clearPhotos(){photoUrls.forEach(url=>URL.revokeObjectURL(url));photoUrls=[];$("vehiclePhotoPreview").replaceChildren();}
async function showMedia(id){const data=await getMedia(id);if(current!==id||overlay.hidden)return;clearPhotos();$("vehicleMediaStatus").textContent=(data?.model?.name||t("Sin modelo propio","No custom model"))+" · "+(data?.photos?.length||0)+" "+t("fotos","photos");for(const file of data?.photos||[]){const url=URL.createObjectURL(file);photoUrls.push(url);const img=document.createElement("img");img.src=url;img.alt=file.name||t("Foto del vehículo","Vehicle photo");img.style.cssText="width:82px;height:62px;object-fit:cover;border-radius:6px";$("vehiclePhotoPreview").append(img);}return data;}
function mediaError(error){console.error(error);$("vehicleMediaStatus").textContent=t("No se pudieron guardar o abrir los archivos.","Could not save or open files.");}
$("customGlb").addEventListener("change",async e=>{const id=current,file=e.target.files[0];e.target.value="";if(!id||!file)return;try{if(!/\.glb$/i.test(file.name)||file.size>50*1024*1024||file.size<12)throw Error("Invalid GLB or size");const head=new DataView(await file.slice(0,12).arrayBuffer());if(head.getUint32(0,true)!==0x46546c67||head.getUint32(4,true)!==2||head.getUint32(8,true)!==file.size)throw Error("Invalid GLB header");await patchMedia(id,old=>({...old,model:file,modelKey:crypto.randomUUID()}));if(current!==id)return;await showMedia(id);clearPin();$("inspectorModel").value="custom";void loadSelectedModel(id);}catch(error){mediaError(error);}});
$("vehiclePhotos").addEventListener("change",async e=>{const id=current,files=[...e.target.files];e.target.value="";if(!id||!files.length)return;try{if(files.length>8||files.some(f=>!f.type.startsWith("image/")||f.size>15*1024*1024))throw Error("Select up to eight images, 15 MB each");await patchMedia(id,old=>({...old,photos:files}));if(current===id)await showMedia(id);}catch(error){mediaError(error);}});
function releaseModel(){if(modelObjectUrl){URL.revokeObjectURL(modelObjectUrl);modelObjectUrl=null;}}
function clearPin(){
 api.pendingPin=null;
 const note=$("damagePinNotice");
 if(note){note.hidden=true;note.textContent="";}
}
function close(retainPin=false){
 loadToken++;
 if(viewer){viewer.destroy();viewer=null;}
 releaseModel();clearPhotos();clearCapturePreview();capturePicker=null;captureRequest++;
 overlay.hidden=true;
 current=null;
 $("inspectorStage").replaceChildren();
 $("inspectorSelection").hidden=true;
 $("inspectorDetail").hidden=true;
 document.body.style.overflow=oldScroll??"";
 oldScroll=null;
 if(!retainPin)clearPin();
}
async function loadSelectedModel(id){
  const vehicle=api.getData().vehicles.find(v=>v.id===id);
  if(!vehicle || overlay.hidden || current!==id)return;
  const token=++loadToken;
  if(viewer){viewer.destroy();viewer=null;}
  releaseModel();
  const stage=$("inspectorStage");
  stage.replaceChildren();
  $("inspectorDetail").hidden=true;
  $("inspectorSelection").hidden=true;
  $("inspectorMark").disabled=true;
  $("inspectorView").disabled=true;
  $("inspectorReport").disabled=true;
  const custom=$("inspectorModel").value==="custom";
  const rivian=$("inspectorModel").value==="rivian";
  $("inspectorActions").hidden=rivian;
  $("inspectorSubtitle").textContent=vehicle.name+" · "+vehicle.year+" — "+
    (rivian ? t("Rivian EDV de referencia","Reference Rivian EDV") :
      t("Modelo Ford Transit 2020 de referencia; puede diferir de esta unidad",
        "Reference 2020 Ford Transit model; may differ from this unit"));
  if(custom){$("inspectorSubtitle").textContent=vehicle.name+" · "+t("Modelo propio","Custom model");}
  if(rivian){
    $("inspectorHelp").textContent=t(
      "Gira el modelo con un dedo y utiliza dos dedos para acercar. Este visor externo permite explorar la Rivian, pero no marcar daños directamente.",
      "Drag to rotate and pinch to zoom. This external viewer lets you explore the Rivian but cannot place damage markers directly.");
    $("inspectorCredit").innerHTML=
      'Rivian Amazon Electric Delivery Van · 3D: <a href="https://sketchfab.com/3d-models/low-poly-car-rivians-amazon-electric-van-597d70bfcf7c43bba31ffffc51290624" target="_blank" rel="noopener noreferrer">ROH3D (Sketchfab)</a> · '+
      t("El color y las texturas del modelo son los originales del autor.",
        "Model colors and textures are the artist’s originals.");
    $("inspectorStatus").textContent=t(
      "Rivian 3D lista para explorar. Para marcar daños y ponerle logos Prime sobre la carrocería se necesita el archivo 3D editable.",
      "Rivian 3D ready to explore. An editable 3D file is needed for damage markers and Prime branding on the body.");
    const iframe=document.createElement("iframe");
    iframe.title="Rivian Amazon Electric Delivery Van · 3D · ROH3D";
    iframe.src="https://sketchfab.com/models/597d70bfcf7c43bba31ffffc51290624/embed?autostart=0&ui_theme=dark";
    iframe.setAttribute("allow","autoplay; fullscreen; xr-spatial-tracking");
    iframe.setAttribute("allowfullscreen","");
    iframe.referrerPolicy="strict-origin-when-cross-origin";
    stage.appendChild(iframe);
    return;
  }
  $("inspectorHelp").textContent=t(
    "Desliza un dedo para girar, pellizca para acercar y toca Marcar daño para colocar un punto sobre la guagua.",
    "Drag to rotate, pinch to zoom, and select Mark damage to place a point on the van.");
  $("inspectorCredit").innerHTML=
    'Ford Transit 2020 · 3D: <a href="https://sketchfab.com/3d-models/2020-ford-transit-9801fbf49bfc456497495e45efa6df0c" target="_blank" rel="noopener noreferrer">tonielpro520 (Sketchfab)</a> · CC BY · '+
    t("Color y gráficos modificados para la demostración.","Paint and graphics modified for this demo.");
  $("inspectorStatus").textContent=t("Cargando Ford Transit 3D…","Loading Ford Transit 3D…");
  try{
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const {mountVan3D}=await import("./realvan.js?v=custom-model-v1");
    const saved=custom?await getMedia(id):null;
    if(token!==loadToken)return;
    if(custom&&!saved?.model){$("inspectorStatus").textContent=t("Carga un archivo GLB para comenzar.","Upload a GLB to begin.");$("inspectorCredit").textContent="";return;}
    if(custom){modelObjectUrl=URL.createObjectURL(saved.model);$("inspectorCredit").textContent=t("Modelo suministrado por el cliente.","Customer-supplied model");}
    if(token!==loadToken)return;
    const renderTarget=document.createElement("div");
    renderTarget.className="inspector-render-target";
    if(token!==loadToken)return;
    stage.replaceChildren(renderTarget);
    const loadedViewer=await mountVan3D(renderTarget,{
      language:api.language,
      modelUrl:custom?modelObjectUrl:undefined,
      damages:api.getData().damages.filter(d=>d.vehicle===id&&(custom?d.pin?.modelKey===saved.modelKey:!d.pin?.modelKey)),
      onMarker(damage){
        if(token!==loadToken)return;
        $("inspectorDetail").hidden=false;
        $("inspectorDetail").textContent=t("Avería: ","Damage: ")+damage.part+" · "+
          (damage.repaired?t("Arreglado","Fixed"):t("Pendiente","Pending"))+
          (damage.details?" · "+damage.details:"");
      },
      onPick(pin){
        if(token!==loadToken)return;
        api.pendingPin={vehicleId:id,pin:custom?{...pin,modelKey:saved.modelKey}:pin};
        $("inspectorSelection").textContent=t(
          "Ubicación seleccionada. Presiona Registrar avería aquí para continuar.",
          "Location selected. Select Report damage here to continue.");
        $("inspectorSelection").hidden=false;
        $("inspectorStatus").textContent=t("Punto seleccionado","Point selected");
        $("inspectorReport").disabled=false;
      }
    });
    if(token!==loadToken){loadedViewer.destroy();return;}
    viewer=loadedViewer;
    $("inspectorMark").disabled=false;
    $("inspectorView").disabled=false;
    if(custom){$("inspectorStatus").textContent=t("Modelo propio listo. Toca Marcar daño para inspeccionar.","Custom model ready. Select Mark damage to inspect.");return;}
    const lightStatus=viewer.originalFrontLamps===6 && viewer.originalRearLamps===9
      ? t(" · Palabra Prime separada de la flecha · v9"," · Prime text clear of arrow · v9")
      : t(" · Versión anterior: recarga la página."," · Older version: reload the page.");
    $("inspectorStatus").textContent=viewer.quality==="basic"
      ? t("No se pudo cargar la Ford Transit; se muestra la versión de respaldo.","Ford Transit could not load; showing backup van.")
      : t("Ford Transit 2020 lista. Rojo: daño pendiente; verde: reparado.","2020 Ford Transit ready. Red: pending damage; green: repaired.")+lightStatus;
  }catch(error){
    if(token!==loadToken)return;
    console.error("3D inspection failed",error);
    $("inspectorStatus").textContent=t("No se pudo cargar el modelo. Comprueba tu conexión o el navegador.","Could not load the model. Check your connection or browser.");
  }
}
function open(id,withCapture=false){
  const vehicle=api.getData().vehicles.find(v=>v.id===id);
  if(!vehicle)return;
  if(!overlay.hidden)close();
  current=id;
  oldScroll=document.body.style.overflow;
  document.body.style.overflow="hidden";
  overlay.hidden=false;
  $("inspectorTitle").textContent=t("Inspección 3D","3D inspection")+" · "+id;
  $("inspectorModel").value=/rivian|amazon electric|\bedv\b/i.test(vehicle.name)?"rivian":"ford";
  $("inspectorClose").focus();
  $("vehicleMediaStatus").textContent="";
  $("captureMessage").textContent="";$("captureAngle").value=angles[0].key;
  void refreshCapture(id,true).catch(captureError);
  if(withCapture)requestAnimationFrame(()=>{if(current===id&&!overlay.hidden){capturePanel.scrollIntoView({block:"start"});$("takeVehiclePhoto").focus({preventScroll:true});}});
  const initialToken=loadToken;
  void showMedia(id).then(saved=>{if(current!==id||overlay.hidden||loadToken!==initialToken)return;if(saved?.model)$("inspectorModel").value="custom";void loadSelectedModel(id);}).catch(error=>{mediaError(error);if(current===id&&loadToken===initialToken)void loadSelectedModel(id);});
}
$("inspectorModel").addEventListener("change",()=>{
  if(!current)return;
  clearPin();
  void loadSelectedModel(current);
});
$("inspectorClose").addEventListener("click",()=>close());
overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!overlay.hidden)close();});
$("inspectorMark").addEventListener("click",()=>{
 if(!viewer)return;
 clearPin();
 $("inspectorSelection").hidden=true;
 $("inspectorDetail").hidden=true;
 $("inspectorReport").disabled=true;
 viewer.setMarkMode(true);
 $("inspectorStatus").textContent=t("Toca sobre la guagua para marcar el daño.","Tap the van to mark the damage.");
});
$("inspectorView").addEventListener("click",()=>viewer?.resetView());
$("inspectorReport").addEventListener("click",()=>{
 const pending=api.pendingPin;
 if(!pending||pending.vehicleId!==current)return;
 const id=current;
 close(true);
 api.openPage("averias");
 $("damageVehicle").value=id;
 $("damagePinNotice").hidden=false;
 $("damagePinNotice").textContent=t("Ubicación 3D seleccionada para "+id+". Describe la avería y guarda el reporte.","3D location selected for "+id+". Describe the damage and save the report.");
 $("damagePart").focus();
 $("damageForm").scrollIntoView({behavior:"smooth",block:"nearest"});
});
$("damageVehicle").addEventListener("change",()=>{
 if(api.pendingPin&&api.pendingPin.vehicleId!==$("damageVehicle").value)clearPin();
});
document.addEventListener("click",event=>{
 const btn=event.target.closest("[data-3d-open]");
 if(btn)open(btn.getAttribute("data-3d-open"),btn.hasAttribute("data-3d-capture"));
});
api.openCapture=id=>open(id,true);
api.onDamageSaved=damage=>{if(api.pendingPin?.vehicleId===damage.vehicle)clearPin();};
api.onVehicleDeleted=id=>{if(id===current)close();if(api.pendingPin?.vehicleId===id)clearPin();void mediaOp("readwrite",store=>store.delete(id)).catch(console.error);};
api.onReset=()=>{close();void mediaOp("readwrite",store=>store.clear()).catch(console.error);};
