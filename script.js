const KEY = "schulplaner-preview-v1";
const ACTIVE_USER_KEY = KEY + "-active-user";
// Supabase-Projektdaten hier eintragen (Projekt-URL + Publishable Key, niemals Service-Role-Key).
const SUPABASE_URL = "https://wygkjvofgelfttdfjfcl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_3jRUceLgBkmqgw0azhSUoA_yZEick5a";
let supabaseClient = null;
let currentUser = null;
let cloudSaveTimer = null;
let cloudReady = false;
const days = ["Montag","Dienstag","Mittwoch","Donnerstag","Freitag"];
const periods = [1,2,3,4,5,6,7,8,9,10];
let data = loadData();
let selectedDay = days[(new Date().getDay()+6)%7] || "Montag";
if (!days.includes(selectedDay)) selectedDay = "Montag";
let timetableMode = "subject";
let gradeAverageFilter = "all";
let longPressTimer = null;
let longPressTriggered = false;
let subjectLongPressTimer = null;
let teacherLongPressTimer = null;
let teacherLongPressTriggered = false;


const THEME_DEFS=[["ocean","Ozean","#0b1224","#111d35","#172541","#263858","#eaf0ff","#9aabc8","#6594ff","#8a7cff","#0e1930"],["rose","Rosé","#241923","#352333","#493044","#634356","#fff0f5","#d8b8c8","#ed8bb7","#c77aa8","#2b1d2b"],["lavender","Lavendel","#1e1a31","#2b2545","#3b315a","#51456f","#f4efff","#c0b5dc","#b59aff","#df91d5","#241e39"],["forest","Waldgrün","#14251f","#1d342b","#294638","#3d5d4c","#effbf3","#b2cbbb","#75c99a","#b2d88c","#172c23"],["sunset","Sonnenuntergang","#2b1b20","#3d252b","#55323a","#70444b","#fff2e9","#d9b8a8","#ff9c78","#e8b36c","#321f25"],["midnight","Mitternacht","#101827","#18243a","#22334e","#344a68","#edf5ff","#a9bdd8","#7ab8ff","#8b91ff","#121e32"],["mint","Minze","#142624","#1d3935","#294b45","#3d665d","#effff9","#b2d8ca","#69d4b0","#9be0c8","#172e2a"],["sand","Sandstein","#29241c","#393126","#4b4031","#665744","#fff8e9","#d5c6a9","#e1b96f","#c99a65","#30291f"],["cherry","Kirsche","#291820","#3b202d","#512b3b","#6c3c4e","#fff0f4","#d8b2c0","#f17f9d","#c96b91","#321c28"],["arctic","Arktis","#14232c","#1d3440","#294653","#3c6270","#effaff","#b6d2dc","#70cbe5","#8baeea","#172b35"],["plum","Pflaume","#251a2b","#37243d","#4a3153","#65466e","#fcf0ff","#d2b7d9","#cb91df","#9f8ce8","#2b1d32"],["sage","Salbei","#22271f","#30382a","#414b38","#59654d","#f5f8ed","#c4cdb0","#a9c77d","#d0b77a","#292f24"],["coral","Koralle","#2b1e1d","#402b29","#583a36","#75504a","#fff3ed","#d8b8ac","#ff947f","#e8ad83","#332321"],["graphite","Graphit","#191c22","#252a32","#343b46","#48515f","#f1f3f6","#b7bec9","#a2b4d2","#b5a2d8","#20242b"],["lemon","Zitrone","#292719","#3b3822","#504b2b","#6c6538","#fffbea","#ddd3a0","#e5cf65","#a8c77d","#302d1d"],["aqua","Lagune","#10272b","#19383d","#245057","#367078","#edffff","#abd4d6","#63d1d0","#79b9ec","#142f33"],["mocha","Mokka","#28201c","#3a2d26","#4d3b31","#6a5142","#fff5ed","#d7c0ad","#d4a17c","#b9a18b","#30251f"],["berry","Beere","#25182a","#38223e","#4c2e55","#69416f","#fff0ff","#d7b6dc","#d78adf","#a68ce8","#2c1c32"],["sky","Himmelblau","#172337","#21334d","#304765","#456184","#f0f7ff","#b5c8df","#80b9f4","#8b9cf0","#1c2b42"],["emerald","Smaragd","#11251f","#1a362c","#25483a","#37634e","#effff6","#add4bd","#62c994","#a0d68a","#152d23"]];
const CUSTOM_COLOR_KEYS=["bg","surface","surface2","line","text","muted","accent","accent2","sidebar","navActive","navText","buttonText","secondaryButton"];
function themeFromPreset(t){return {id:t[0],name:t[1],bg:t[2],surface:t[3],surface2:t[4],line:t[5],text:t[6],muted:t[7],accent:t[8],accent2:t[9],sidebar:t[10],navActive:t[4],navText:t[6],buttonText:"#ffffff",secondaryButton:t[4]};}
function activeTheme(){
 const custom=(data.customThemes||[]).find(t=>t.id===data.theme);
 if(custom)return custom;
 const preset=THEME_DEFS.find(t=>t[0]===data.theme)||THEME_DEFS[0];
 return themeFromPreset(preset);
}
function applyTheme(id){
 const t=(data.customThemes||[]).find(x=>x.id===id)||themeFromPreset(THEME_DEFS.find(x=>x[0]===id)||THEME_DEFS[0]),root=document.documentElement;
 CUSTOM_COLOR_KEYS.forEach(key=>root.style.setProperty("--"+key,t[key]||t.surface2||"#172541"));
 document.body.dataset.theme=t.id;
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=t.bg;
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function themeCardMarkup(t){
 const active=(data.theme||"ocean")===t.id;
 return '<div class="theme-card-wrap"><button type="button" class="theme-card'+(active?' active':'')+'" data-theme-choice="'+t.id+'"'+(t.custom?' data-custom-theme="true" aria-label="'+escapeHtml(t.name)+' auswählen. Zum Löschen gedrückt halten."':'')+' aria-pressed="'+active+'"><span class="theme-preview" style="--preview-bg:'+t.bg+';--preview-surface:'+t.surface+';--preview-accent:'+t.accent+';--preview-accent2:'+t.accent2+'"><i></i><i></i><b></b></span><span class="theme-card-name">'+escapeHtml(t.name)+'</span><span class="theme-card-check">'+(active?'✓':'')+'</span></button>'+(t.custom?'<div class="theme-card-actions"><button type="button" class="theme-edit-button" data-theme-edit="'+t.id+'">Bearbeiten</button><span class="theme-hold-hint">Zum Löschen gedrückt halten</span></div>':'')+'</div>';
}
function openCustomThemeEditor(theme=null){
 const editor=document.getElementById("customThemeEditor"),form=document.getElementById("customThemeForm");
 if(!editor||!form)return;
 form.dataset.editId=theme?.id||"";
 document.getElementById("customThemeEditorTitle").textContent=theme?"Eigenes Design bearbeiten":"Eigenes Design erstellen";
 document.getElementById("customThemeName").value=theme?.name||"";
 CUSTOM_COLOR_KEYS.forEach(key=>{const input=form.elements.namedItem(key);if(input)input.value=theme?.[key]||activeTheme()[key]||"#172541";});
 document.getElementById("customThemeSave").textContent=theme?"Änderungen speichern":"Design speichern";
 editor.hidden=false;editor.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function renderThemePicker(){
 const grid=document.getElementById("themeGrid");if(!grid)return;
 const customs=(data.customThemes||[]).map(t=>({...t,custom:true}));
 grid.innerHTML='<button type="button" class="theme-create-card" id="createCustomTheme"><span class="theme-create-plus">＋</span><strong>Erstelle dein eigenes Thema</strong><small>Alle Farben selbst einstellen</small><span class="count-pill">'+customs.length+' / 20 eigene Designs</span></button>'+customs.map(themeCardMarkup).join("")+THEME_DEFS.map(themeFromPreset).map(themeCardMarkup).join("");
 grid.querySelectorAll("[data-theme-choice]").forEach(button=>{
  let holdTimer=null,held=false;
  const cancelHold=()=>{if(holdTimer){clearTimeout(holdTimer);holdTimer=null;}};
  button.addEventListener("pointerdown",event=>{
   if(button.dataset.customTheme!=="true"||event.button!==0)return;
   held=false;
   cancelHold();
   holdTimer=setTimeout(()=>{
    held=true;
    const id=button.dataset.themeChoice,theme=(data.customThemes||[]).find(t=>t.id===id);
    if(!theme)return;
    if(confirm('Eigenes Design "'+theme.name+'" löschen?')){
     data.customThemes=data.customThemes.filter(t=>t.id!==id);
     if(data.theme===id)data.theme="ocean";
     save();
    }
   },700);
  });
  ["pointerup","pointerleave","pointercancel"].forEach(type=>button.addEventListener(type,cancelHold));
  button.addEventListener("contextmenu",event=>{if(button.dataset.customTheme==="true")event.preventDefault();});
  button.addEventListener("click",event=>{
   if(held){event.preventDefault();event.stopPropagation();held=false;return;}
   data.theme=button.dataset.themeChoice;save();
  });
 });
 grid.querySelectorAll("[data-theme-edit]").forEach(button=>button.addEventListener("click",()=>{const theme=(data.customThemes||[]).find(t=>t.id===button.dataset.themeEdit);if(theme)openCustomThemeEditor(theme);}));

 document.getElementById("createCustomTheme")?.addEventListener("click",()=>{if((data.customThemes||[]).length>=20){alert("Du hast bereits 20 eigene Designs gespeichert. Lösche zuerst eines, um ein neues zu erstellen.");return;}openCustomThemeEditor();});
 const count=document.getElementById("customThemeCount");if(count)count.textContent=customs.length+" / 20 eigene Designs";
}
function initCustomThemeEditor(){
 const form=document.getElementById("customThemeForm");if(!form||form.dataset.initialized)return;form.dataset.initialized="true";
 document.getElementById("customThemeCancel")?.addEventListener("click",()=>{document.getElementById("customThemeEditor").hidden=true;});
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const editId=form.dataset.editId||"",existing=(data.customThemes||[]).find(t=>t.id===editId);
  if(!existing&&(data.customThemes||[]).length>=20){alert("Du kannst maximal 20 eigene Designs speichern.");return;}
  const name=document.getElementById("customThemeName").value.trim();
  if(!name)return;
  const theme={id:existing?.id||("custom-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7)),name};
  CUSTOM_COLOR_KEYS.forEach(key=>theme[key]=form.elements.namedItem(key).value);
  data.customThemes=data.customThemes||[];
  if(existing)data.customThemes=data.customThemes.map(t=>t.id===editId?theme:t);else data.customThemes.push(theme);
  data.theme=theme.id;
  document.getElementById("customThemeEditor").hidden=true;
  save();
 });
}

function showSettingsTab(tab){
 document.querySelectorAll("[data-settings-tab]").forEach(button=>{const active=button.dataset.settingsTab===tab;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));});
 document.querySelectorAll(".settings-section").forEach(section=>section.classList.toggle("active",section.id==="settings-"+tab));
 if(tab==="account")initTurnstile();
 if(tab==="themes")initCustomThemeEditor();
}

function emptyData(){
  return {profile:{},grades:[],lessons:[],materials:[],exams:[],theme:"ocean",customThemes:[],subjects:[],teachers:[],studyNotes:{}};
}
function loadData(){
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    return {
      profile:d.profile||{}, grades:d.grades||[], lessons:d.lessons||[], materials:d.materials||[],
      exams:d.exams||[], theme:d.theme==="dark"||d.theme==="light"?"ocean":d.theme||"ocean", customThemes:Array.isArray(d.customThemes)?d.customThemes.slice(0,20):[], subjects:d.subjects||[], teachers:d.teachers||[], studyNotes:d.studyNotes||{}
    };
  } catch {
    return emptyData();
  }
}
function save(){
  localStorage.setItem(KEY,JSON.stringify(data));
  render();
  if(currentUser && cloudReady) scheduleCloudSave();
}
function scheduleCloudSave(){
  clearTimeout(cloudSaveTimer);
  const savingUserId=currentUser?.id;
  const snapshot=JSON.parse(JSON.stringify(data));
  cloudSaveTimer=setTimeout(async()=>{
    if(!savingUserId || !currentUser || currentUser.id!==savingUserId || !cloudReady) return;
    try{
      const {error}=await supabaseClient.from("user_settings").upsert({user_id:savingUserId,settings:{app_data:snapshot},updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error) throw error;
      if(currentUser?.id===savingUserId) setAuthStatus("Online gespeichert ✓");
    }catch(err){console.error(err);if(currentUser?.id===savingUserId)setAuthStatus("Online-Speicherung fehlgeschlagen: "+(err.message||"Unbekannter Fehler"));}
  },500);
}
function setAuthStatus(message){const el=document.getElementById("authStatus");if(el)el.textContent=message;}
const GERMAN_STATES=["Baden-Württemberg","Bayern","Berlin","Brandenburg","Bremen","Hamburg","Hessen","Mecklenburg-Vorpommern","Niedersachsen","Nordrhein-Westfalen","Rheinland-Pfalz","Saarland","Sachsen","Sachsen-Anhalt","Schleswig-Holstein","Thüringen"];
function activeState(){return data.profile?.bundesland||"Bayern"}
function updateAssessmentLabels(){
  const bavaria=activeState()==="Bayern";
  const grade=document.getElementById("gradeType"),exam=document.getElementById("examType");
  if(grade){
    const old=grade.value;
    const labels=["Mündlich",bavaria?"Ex":"Kurztest",bavaria?"Schulaufgabe":"Klassenarbeit","Projekt","Sonstiges"];
    grade.innerHTML=labels.map(x=>'<option>'+x+'</option>').join("");
    grade.value=labels.includes(old)?old:(bavaria?"Ex":"Kurztest");
  }
  if(exam){
    const old=exam.value;
    const labels=[bavaria?"Schulaufgabe":"Klassenarbeit",bavaria?"Ex":"Kurztest","Abgabe","Sonstiges"];
    exam.innerHTML=labels.map(x=>'<option>'+x+'</option>').join("");
    exam.value=labels.includes(old)?old:labels[0];
  }
}
function gradeTypeLabel(type){
  if(type==="Stegreifaufgabe")return activeState()==="Bayern"?"Ex":"Kurztest";
  if(type==="Schulaufgabe"&&activeState()!=="Bayern")return "Klassenarbeit";
  if(type==="Probe / Schulaufgabe"&&activeState()!=="Bayern")return "Klassenarbeit";
  if(type==="Test"&&activeState()==="Bayern")return "Ex";
  return type;
}
function examTypeLabel(type){
  if((type==="Probe / Schulaufgabe"||type==="Schulaufgabe")&&activeState()!=="Bayern")return "Klassenarbeit";
  if(type==="Test"&&activeState()==="Bayern")return "Ex";
  if(type==="Test"&&activeState()!=="Bayern")return "Kurztest";
  return type;
}
const REGISTRATION_WELCOME_SEEN_KEY="schulplaner-registration-welcome-seen-v1";
function showRegistrationWelcome(){
  if(currentUser || localStorage.getItem(REGISTRATION_WELCOME_SEEN_KEY)==="1")return;
  const overlay=document.getElementById("welcomeAuthOverlay");
  if(!overlay)return;
  go("settings");
  overlay.hidden=false;
  document.getElementById("welcomeAuthGoButton").onclick=()=>{
    localStorage.setItem(REGISTRATION_WELCOME_SEEN_KEY,"1");
    overlay.hidden=true;
    go("settings");
    document.getElementById("authEmail").focus();
  };
  document.getElementById("welcomeAuthLaterButton").onclick=()=>{
    localStorage.setItem(REGISTRATION_WELCOME_SEEN_KEY,"1");
    overlay.hidden=true;
  };
}
function updateAuthUI(){
  const signedIn=!!currentUser;
  document.getElementById("signOutButton").hidden=!signedIn;
  document.getElementById("signInButton").hidden=signedIn;
  document.getElementById("signUpButton").hidden=signedIn;
  document.getElementById("authEmail").disabled=signedIn;
  document.getElementById("authPassword").disabled=signedIn;
  document.getElementById("signUpButton").disabled=signedIn;
  if(signedIn)hideOtpPanel();
  if(signedIn)setAuthStatus("Angemeldet als "+currentUser.email+". Deine Daten werden online gespeichert.");
}
async function loadCloudData(){
  if(!currentUser)return;
  const loadingUserId=currentUser.id;
  cloudReady=false;
  clearTimeout(cloudSaveTimer);
  setAuthStatus("Lade deine gespeicherten Daten …");
  const {data:row,error}=await supabaseClient.from("user_settings").select("settings").eq("user_id",loadingUserId).maybeSingle();
  if(error)throw error;
  // Ein zwischenzeitlicher Kontowechsel darf niemals Daten des alten Kontos überschreiben.
  if(!currentUser || currentUser.id!==loadingUserId)return;
  if(row?.settings?.app_data){
    const remote=row.settings.app_data;
    data={profile:remote.profile||{},grades:remote.grades||[],lessons:remote.lessons||[],materials:remote.materials||[],exams:remote.exams||[],theme:remote.theme==="dark"||remote.theme==="light"?"ocean":remote.theme||"ocean",customThemes:Array.isArray(remote.customThemes)?remote.customThemes.slice(0,20):[],subjects:remote.subjects||[],teachers:remote.teachers||[],studyNotes:remote.studyNotes||{}};
    setAuthStatus("Deine Online-Daten wurden geladen ✓");
  }else{
    // Nur beim allerersten Konto auf diesem Gerät werden vorhandene Gastdaten übernommen.
    // Bei einem anderen/neuen Konto wird mit einem leeren Datensatz begonnen.
    const previousUserId=localStorage.getItem(ACTIVE_USER_KEY);
    if(previousUserId && previousUserId!==loadingUserId) data=emptyData();
    const {error:insertError}=await supabaseClient.from("user_settings").upsert(
      {user_id:loadingUserId,settings:{app_data:data},updated_at:new Date().toISOString()},
      {onConflict:"user_id"}
    );
    if(insertError) throw insertError;
    if(!currentUser || currentUser.id!==loadingUserId)return;
    setAuthStatus(previousUserId && previousUserId!==loadingUserId
      ? "Neues Konto verbunden. Ein eigener leerer Datensatz wurde angelegt ✓"
      : "Konto verbunden. Deine bisherigen Gerätedaten wurden erstmals online gespeichert ✓");
  }
  if(!currentUser || currentUser.id!==loadingUserId)return;
  localStorage.setItem(KEY,JSON.stringify(data));
  localStorage.setItem(ACTIVE_USER_KEY,loadingUserId);
  render();
  cloudReady=true;
}
async function initSupabase(){
  if(!window.supabase?.createClient){setAuthStatus("Supabase-Bibliothek konnte nicht geladen werden. Prüfe deine Internetverbindung.");return;}
  if(SUPABASE_PUBLISHABLE_KEY.startsWith("HIER_DEIN_")){setAuthStatus("Supabase-Schlüssel fehlt noch.");return;}
  try{
    supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
    const {data:sessionData,error}=await supabaseClient.auth.getSession();
    if(error) throw error;
    currentUser=sessionData.session?.user||null;
    coachLoadConversation();
    updateAuthUI();
    if(currentUser){try{await loadCloudData()}catch(e){cloudReady=false;setAuthStatus("Laden fehlgeschlagen: "+e.message)}}
    else showRegistrationWelcome();
    supabaseClient.auth.onAuthStateChange(async(_event,session)=>{
      clearTimeout(cloudSaveTimer);cloudReady=false;
      currentUser=session?.user||null;
      coachLoadConversation();
      updateAuthUI();
      if(currentUser){try{await loadCloudData()}catch(e){cloudReady=false;setAuthStatus("Laden fehlgeschlagen: "+e.message)}}
      else {
        coachConversation=[];
        const coachPanel=document.getElementById("coachExplanationPanel");
        if(coachPanel) coachPanel.hidden=true;
        data=emptyData();
        localStorage.setItem(KEY,JSON.stringify(data));
        render();
        setAuthStatus("Abgemeldet. Deine persönlichen Cloud-Daten bleiben in deinem Konto gespeichert.");
      }
    });
  }catch(e){
    supabaseClient=null;
    setAuthStatus("Supabase konnte nicht gestartet werden: "+(e.message||"Bitte Projekt-URL und Publishable Key prüfen."));
  }
}
const TURNSTILE_SITE_KEY="0x4AAAAAAGHkPNIOQrAuJshW";
let turnstileWidgetId=null;
let turnstileToken="";
let turnstileLoadPromise=null;
function loadTurnstile(){
  if(window.turnstile)return Promise.resolve();
  if(!turnstileLoadPromise){
    turnstileLoadPromise=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async=true;script.defer=true;
      script.onload=resolve;script.onerror=()=>reject(new Error("Der Sicherheitscheck konnte nicht geladen werden."));
      document.head.appendChild(script);
    });
  }
  return turnstileLoadPromise;
}
async function initTurnstile(){
  try{
    await loadTurnstile();
    if(turnstileWidgetId!==null||!document.getElementById("turnstileWidget"))return;
    turnstileWidgetId=window.turnstile.render("#turnstileWidget",{
      sitekey:TURNSTILE_SITE_KEY,
      theme:"auto",
      callback:(token)=>{turnstileToken=token;},
      "expired-callback":()=>{turnstileToken="";},
      "error-callback":(errorCode)=>{turnstileToken="";setAuthStatus("Cloudflare-Sicherheitscheck fehlgeschlagen (Code "+String(errorCode||"unbekannt")+"). Bitte lade das Profil neu.");}
    });
  }catch(error){setAuthStatus(error.message||"Sicherheitscheck konnte nicht geladen werden.");}
}
function resetTurnstile(){
  turnstileToken="";
  if(window.turnstile&&turnstileWidgetId!==null)window.turnstile.reset(turnstileWidgetId);
}
let pendingOtpEmail="";
function emailLimitKey(email){return String(email||"").trim().toLowerCase()}
function showAuthToast(message){
  const toast=document.getElementById("authToast");
  if(!toast)return;
  toast.textContent=message;toast.classList.add("show");
  clearTimeout(showAuthToast.timer);
  showAuthToast.timer=setTimeout(()=>toast.classList.remove("show"),4200);
}
function showOtpPanel(email){
  pendingOtpEmail=email;
  document.getElementById("otpPanel").hidden=false;
  document.getElementById("authEmail").readOnly=true;
  document.getElementById("authPassword").readOnly=true;
  document.getElementById("otpCode").value="";
  document.getElementById("otpCode").focus();
  document.getElementById("otpHint").textContent="Der Code ist 5 Minuten gültig. Prüfe auch deinen Spam-Ordner.";
}
function hideOtpPanel(){
  document.getElementById("otpPanel").hidden=true;
  document.getElementById("otpCode").value="";
  document.getElementById("authEmail").readOnly=false;
  document.getElementById("authPassword").readOnly=false;
  pendingOtpEmail="";
}
async function requestSignupCode(isResend=false){
  if(!supabaseClient){setAuthStatus("Supabase ist noch nicht bereit. Bitte lade die Seite neu.");return;}
  const email=emailLimitKey(document.getElementById("authEmail").value);
  const password=document.getElementById("authPassword").value;
  if(!email||!/^\S+@\S+\.\S+$/.test(email)||password.length<8){setAuthStatus("Bitte gib eine gültige E-Mail-Adresse und ein Passwort mit mindestens 8 Zeichen ein.");return;}
  if(!isResend&&pendingOtpEmail===email){
    const message="Du hast doch schon einen Code bekommen. Schau bitte in dein E-Mail-Postfach.";
    setAuthStatus(message);showAuthToast(message);return;
  }
  if(!turnstileToken){setAuthStatus("Bitte schließe zuerst den Sicherheitscheck ab.");return;}
  const captchaToken=turnstileToken;
  setAuthStatus(isResend?"Wir senden dir einen neuen Code …":"Wir erstellen dein Konto …");
  document.getElementById("signUpButton").disabled=true;
  document.getElementById("resendOtpButton").disabled=true;
  try{
    const response=await fetch("https://wygkjvofgelfttdfjfcl.supabase.co/functions/v1/signup-email-code",{
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":"sb_publishable_3jRUceLgBkmqgw0azhSUoA_yZEick5a"},
      body:JSON.stringify({action:isResend?"resend":"signup",email,captchaToken,...(isResend?{}:{password})})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok){
      const message=result.error||"Die E-Mail konnte nicht gesendet werden.";
      setAuthStatus(message);showAuthToast(message);
      return;
    }
    const attempt=Number(result.attempt||1);
    showOtpPanel(email);
    const message=attempt===1
      ?"Wir haben dir eine E-Mail mit deinem Code geschickt."
      :"Wir haben dir erneut eine E-Mail mit einem neuen Code geschickt. Danach ist eine Stunde Pause.";
    setAuthStatus(message);showAuthToast(message);
    document.getElementById("otpHint").textContent=attempt===1
      ?"Der Code ist 5 Minuten gültig. Eine zweite E-Mail kannst du nach 5 Minuten anfordern."
      :"Der neue Code ist 5 Minuten gültig. Eine weitere E-Mail ist erst in einer Stunde möglich.";
  }catch(e){
    setAuthStatus("Verbindungsfehler: "+(e.message||"Bitte Internetverbindung prüfen."));
  }finally{
    resetTurnstile();
    document.getElementById("signUpButton").disabled=false;
    document.getElementById("resendOtpButton").disabled=false;
  }
}
async function verifySignupCode(){
  const email=pendingOtpEmail||emailLimitKey(document.getElementById("authEmail").value);
  const token=document.getElementById("otpCode").value.trim();
  if(!/^\d{8}$/.test(token)){setAuthStatus("Bitte gib den achtstelligen Code ein.");return;}
  setAuthStatus("Code wird geprüft …");
  document.getElementById("verifyOtpButton").disabled=true;
  try{
    const {data:result,error}=await supabaseClient.auth.verifyOtp({email,token,type:"signup"});
    if(error){setAuthStatus("Der Code ist ungültig oder abgelaufen: "+error.message);return;}
    if(result.user){
      currentUser=result.user;
      hideOtpPanel();
      updateAuthUI();
      showAuthToast("E-Mail bestätigt – du bist jetzt angemeldet!");
      try{await loadCloudData();go("settings");}
      catch(e){cloudReady=false;setAuthStatus("Angemeldet, aber Cloud-Speicherung fehlgeschlagen: "+e.message);}
    }
  }catch(e){setAuthStatus("Code konnte nicht geprüft werden: "+(e.message||"Bitte erneut versuchen."));}
  finally{document.getElementById("verifyOtpButton").disabled=false;}
}
async function signInOrUp(mode){
  if(mode==="signup"){await requestSignupCode(false);return;}
  if(!supabaseClient){setAuthStatus("Supabase ist noch nicht konfiguriert. Bitte prüfe den Publishable Key.");return;}
  const email=document.getElementById("authEmail").value.trim(),password=document.getElementById("authPassword").value;
  if(!email||password.length<8){setAuthStatus("Bitte E-Mail und ein Passwort mit mindestens 8 Zeichen eingeben.");return;}
  setAuthStatus("Einen Moment …");
  try{
    const result=await supabaseClient.auth.signInWithPassword({email,password});
    if(result.error){setAuthStatus("Anmeldung fehlgeschlagen: "+result.error.message);return;}
    if(result.data.user){
      currentUser=result.data.user;updateAuthUI();
      try{await loadCloudData()}catch(e){cloudReady=false;setAuthStatus("Konto angemeldet, aber Cloud-Speicherung fehlgeschlagen: "+e.message)}
    }
  }catch(e){setAuthStatus("Verbindungsfehler: "+(e.message||"Bitte Internetverbindung prüfen und erneut versuchen."));}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function val(id){return document.getElementById(id).value.trim()}
function go(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));document.querySelector(".sidebar").classList.remove("open");window.scrollTo(0,0);if(page==="settings")showSettingsTab("account")}
function ensureSubjects(){
  data.lessons.forEach(l=>{
    if(l.subject && !data.subjects.some(s=>s.name.toLowerCase()===l.subject.toLowerCase())){
      data.subjects.push({id:Date.now()+Math.random(),name:l.subject,short:l.subject.slice(0,3).toUpperCase(),color:"#3977b5"});
    }
  });
}
ensureSubjects();

document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>{b.addEventListener("click",()=>go(b.dataset.goto));if(b.getAttribute("role")==="button")b.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go(b.dataset.goto)}})});
document.querySelectorAll("[data-settings-tab]").forEach(b=>b.addEventListener("click",()=>showSettingsTab(b.dataset.settingsTab)));
document.getElementById("signInButton").onclick=()=>signInOrUp("signin");
document.getElementById("signUpButton").onclick=()=>signInOrUp("signup");
document.getElementById("verifyOtpButton").onclick=verifySignupCode;
document.getElementById("resendOtpButton").onclick=()=>requestSignupCode(true);
document.getElementById("otpCode").addEventListener("input",e=>{e.target.value=e.target.value.replace(/\D/g,"").slice(0,8)});
document.getElementById("signOutButton").onclick=async()=>{
  clearTimeout(cloudSaveTimer);
  cloudReady=false;
  if(supabaseClient) await supabaseClient.auth.signOut();
  currentUser=null;
  data=emptyData();
  localStorage.setItem(KEY,JSON.stringify(data));
  updateAuthUI();
  render();
  setAuthStatus("Abgemeldet. Deine persönlichen Cloud-Daten bleiben in deinem Konto gespeichert.");
};
document.getElementById("menuToggle").onclick=()=>document.querySelector(".sidebar").classList.toggle("open");
/* Theme-Auswahl befindet sich unter Einstellungen. */
document.getElementById("bundesland").addEventListener("change",event=>{data.profile.bundesland=event.target.value;updateAssessmentLabels();renderPrognosis()});

document.getElementById("profileForm").addEventListener("submit",e=>{
  e.preventDefault();
  data.profile={first:val("firstName"),last:val("lastName"),school:val("school"),klass:val("className"),type:val("schoolType"),degree:val("targetDegree"),bundesland:val("bundesland")};
  save();go("dashboard");
});
document.getElementById("gradeForm").addEventListener("submit",e=>{
  e.preventDefault();
  const base=Number(val("gradeValue")),modifier=val("gradeModifier");
  const adjustment=modifier==="+"?-0.3:modifier==="-"?0.3:0;
  data.grades.push({id:Date.now(),subject:val("gradeSubject"),grade:base+adjustment,gradeBase:base,gradeModifier:modifier,type:val("gradeType")});
  e.target.reset();save();
});
document.getElementById("gradeAverageSubject").addEventListener("change",event=>{gradeAverageFilter=event.target.value;renderGradeAverage();});
document.getElementById("subjectForm").addEventListener("submit",e=>{
  e.preventDefault();
  const name=val("subjectName");
  if(data.subjects.some(s=>s.name.toLowerCase()===name.toLowerCase())){alert("Dieses Fach gibt es bereits.");return}
  data.subjects.push({id:Date.now(),name,short:val("subjectShort")||name.slice(0,3).toUpperCase(),color:val("subjectColor")||"#3977b5"});
  e.target.reset();document.getElementById("subjectColor").value="#3977b5";save();
});
document.getElementById("teacherForm").addEventListener("submit",e=>{
  e.preventDefault();const name=val("teacherName");if(!name)return;
  if(!data.teachers.some(t=>t.toLowerCase()===name.toLowerCase()))data.teachers.push(name);
  e.target.reset();save();
});
document.getElementById("materialForm").addEventListener("submit",e=>{
  e.preventDefault();data.materials.push({id:Date.now(),subject:val("materialSubject"),items:val("materialItems")});e.target.reset();save();
});
document.getElementById("examForm").addEventListener("submit",e=>{
  e.preventDefault();data.exams.push({id:Date.now(),title:val("examTitle"),date:val("examDate"),type:val("examType")});e.target.reset();save();
});
document.getElementById("resetButton").onclick=async()=>{
  if(!confirm("Möchtest du wirklich alle Planerdaten zurücksetzen? Dabei werden dein Profil, Stundenplan, Noten, Fächer, Lernmaterialien und Prüfungen aus deinem Online-Konto und von diesem Gerät gelöscht."))return;
  const resetData=emptyData();
  if(currentUser && cloudReady){
    try{
      const {data:row,error:readError}=await supabaseClient.from("user_settings").select("settings").eq("user_id",currentUser.id).maybeSingle();
      if(readError)throw readError;
      const settings={...(row?.settings||{}),app_data:resetData};
      const {error}=await supabaseClient.from("user_settings").upsert({user_id:currentUser.id,settings,updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error)throw error;
      clearTimeout(cloudSaveTimer);
      data=resetData;
      localStorage.setItem(KEY,JSON.stringify(data));
      localStorage.setItem(ACTIVE_USER_KEY,currentUser.id);
      render();go("dashboard");
      setAuthStatus("Dein Planer wurde online zurückgesetzt ✓");
    }catch(err){
      console.error(err);
      alert("Die Planerdaten konnten nicht zurückgesetzt werden: "+(err.message||"Unbekannter Fehler"));
    }
  }else{
    data=resetData;
    localStorage.setItem(KEY,JSON.stringify(data));
    render();go("dashboard");
    setAuthStatus("Der Planer auf diesem Gerät wurde zurückgesetzt.");
  }
};

document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{
  timetableMode=b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x===b));
  document.getElementById("teacherTools").hidden=timetableMode!=="teacher";
  document.getElementById("timetableHint").textContent=timetableMode==="subject"
    ?"Wähle oben ein Fach und tippe auf die Stunden, in denen du es hast. Tippe erneut, um es zu ändern."
    :"Wähle eine Lehrkraft und tippe auf die Stunden, denen du sie zuordnen möchtest.";
}));
document.getElementById("clearTimetableButton").addEventListener("click",()=>{
  if(!data.lessons.length){
    alert("Dein Stundenplan ist bereits leer.");
    return;
  }
  if(confirm("Möchtest du wirklich alle eingetragenen Stunden löschen? Deine Fächer und Lehrkräfte bleiben erhalten.")){
    data.lessons=[];
    save();
  }
});

document.getElementById("activeSubject").addEventListener("change",()=>{});
document.getElementById("activeTeacher").addEventListener("change",()=>{});

function removeFrom(key,id){data[key]=data[key].filter(x=>String(x.id)!==String(id));save()}
function getSubject(name){return data.subjects.find(s=>s.name===name)}
function setLesson(day,period,subjectName){
  let lesson=data.lessons.find(l=>l.day===day&&Number(l.period)===period);
  if(!lesson){lesson={id:Date.now()+Math.random(),day,period,subject:subjectName,teacher:""};data.lessons.push(lesson)}
  else {lesson.subject=subjectName;lesson.teacher=lesson.teacher||""}
  save();
}
function assignTeacher(day,period,teacher){
  const lesson=data.lessons.find(l=>l.day===day&&Number(l.period)===period);
  if(!lesson){alert("Trage zuerst ein Fach in diese Stunde ein.");return}
  lesson.teacher=teacher;save();
}
function deleteLesson(id){
  if(confirm("Möchtest du diese Stunde wirklich löschen?")){data.lessons=data.lessons.filter(l=>String(l.id)!==String(id));save()}
}
function slotLongPressStart(id){
  longPressTriggered=false;
  clearTimeout(longPressTimer);
  longPressTimer=setTimeout(()=>{longPressTriggered=true;deleteLesson(id)},620);
}
function slotLongPressEnd(){clearTimeout(longPressTimer)}

function renderGradeAverage(){
  const select=document.getElementById("gradeAverageSubject");
  if(!select)return;
  const subjects=[...new Set(data.grades.map(g=>String(g.subject||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
  if(gradeAverageFilter!=="all"&&!subjects.includes(gradeAverageFilter))gradeAverageFilter="all";
  select.innerHTML='<option value="all">Alle Fächer</option>'+subjects.map(subject=>'<option value="'+esc(subject)+'">'+esc(subject)+'</option>').join("");
  select.value=gradeAverageFilter;
  const filtered=gradeAverageFilter==="all"?data.grades:data.grades.filter(g=>String(g.subject||"").trim()===gradeAverageFilter);
  const average=filtered.length?filtered.reduce((sum,g)=>sum+Number(g.grade||0),0)/filtered.length:null;
  document.getElementById("average").textContent=average===null?"—":average.toFixed(2).replace(".",",");
  const description=document.getElementById("averageDescription");
  if(description)description.textContent=filtered.length
    ? (gradeAverageFilter==="all"?"Durchschnitt über alle Fächer":"Durchschnitt in "+gradeAverageFilter)+" · "+filtered.length+" "+(filtered.length===1?"Note":"Noten")
    : (gradeAverageFilter==="all"?"Noch keine Noten eingetragen.":"Für dieses Fach sind noch keine Noten eingetragen.");
}
function render(){
  applyTheme(data.theme||"ocean");
  initCustomThemeEditor();
  renderThemePicker();
  const p=data.profile,name=p.first||"du";
  document.getElementById("welcomeName").textContent=name;
  document.getElementById("sideName").textContent=p.first?`${p.first} ${p.last||""}`:"Noch kein Profil";
  document.getElementById("sideClass").textContent=p.klass?`${p.school||"Schule"} · ${p.klass}`:"Demo-Modus";
  document.getElementById("sideAvatar").textContent=(p.first||"?")[0].toUpperCase();
  document.getElementById("dateText").textContent=new Intl.DateTimeFormat("de-DE",{day:"2-digit",month:"short"}).format(new Date());
  document.getElementById("todayLabel").textContent=new Intl.DateTimeFormat("de-DE",{weekday:"long"}).format(new Date()).toUpperCase();
  document.getElementById("gradeCount").textContent=data.grades.length;
  document.getElementById("subjectCount").textContent=new Set(data.lessons.map(x=>x.subject)).size;
  renderGradeAverage();
  document.getElementById("gradeTotal").textContent=`${data.grades.length} Einträge`;
  document.getElementById("gradeRows").innerHTML=data.grades.length?data.grades.map(x=>`<tr><td>${esc(x.subject)}</td><td><span class="grade-badge">${x.gradeBase!==undefined?`${x.gradeBase}${x.gradeModifier||""}`:x.grade}</span></td><td>${esc(gradeTypeLabel(x.type))}</td><td><button class="delete-button" data-remove="grades" data-id="${x.id}">Löschen</button></td></tr>`).join(""):'<tr><td colspan="4" class="table-empty">Noch keine Noten vorhanden.</td></tr>';
  const todayKey=new Date().toISOString().slice(0,10);
  const upcoming=[...data.exams].filter(x=>x.date>=todayKey).sort((a,b)=>a.date.localeCompare(b.date));
  document.getElementById("nextExam").textContent=upcoming[0]?new Date(upcoming[0].date+"T12:00:00").toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"}):"—";
  const today=days[(new Date().getDay()+6)%7],todayLessons=data.lessons.filter(x=>x.day===today).sort((a,b)=>a.period-b.period);
  document.getElementById("todaySchedule").innerHTML=todayLessons.length?todayLessons.map(lessonHtml).join(""):'<div class="empty-state">Für heute ist noch nichts eingetragen.</div>';
  document.getElementById("upcomingList").innerHTML=upcoming.length?upcoming.slice(0,3).map(x=>`<div class="list-row"><div><strong>${esc(x.title)}</strong><small>${esc(examTypeLabel(x.type))}</small></div><span class="date-chip">${new Date(x.date+"T12:00:00").toLocaleDateString("de-DE",{day:"2-digit",month:"short"})}</span></div>`).join(""):'<div class="empty-state">Noch keine Proben oder Termine eingetragen.</div>';
  renderTimetable();
  document.getElementById("materialList").innerHTML=data.materials.length?data.materials.map(x=>`<article class="material-card"><h3>${esc(x.subject)}</h3><p>${esc(x.items)}</p><button class="delete-button" data-remove="materials" data-id="${x.id}">Löschen</button></article>`).join(""):'<div class="empty-state">Noch keine Materialien eingetragen.</div>';
  document.getElementById("examList").className=data.exams.length?"list-stack":"list-stack empty-state";
  document.getElementById("examList").innerHTML=data.exams.length?[...data.exams].sort((a,b)=>a.date.localeCompare(b.date)).map(x=>`<div class="list-row"><div><strong>${esc(x.title)}</strong><small>${esc(x.type)}</small></div><span class="date-chip">${new Date(x.date+"T12:00:00").toLocaleDateString("de-DE")}</span><button class="delete-button" data-remove="exams" data-id="${x.id}" aria-label="Probe oder Termin löschen" title="Löschen">×</button></div>`).join(""):"Noch keine Termine eingetragen.";
  const profileFields={firstName:"first",lastName:"last",school:"school",className:"klass",bundesland:"bundesland",schoolType:"type",targetDegree:"degree"};
  Object.entries(profileFields).forEach(([id,key])=>{const el=document.getElementById(id);if(el)el.value=p[key]||(id==="bundesland"?"Bayern":id==="schoolType"?"Mittelschule":id==="targetDegree"?"Noch offen":"")});
  updateAssessmentLabels();
  renderPrognosis();
  document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>removeFrom(b.dataset.remove,b.dataset.id));
}

function renderTimetable(){
  const subjectSelect=document.getElementById("activeSubject");
  const currentSubject=subjectSelect.value;
  subjectSelect.innerHTML=data.subjects.map(s=>`<option value="${esc(s.name)}">${esc(s.name)}</option>`).join("")||'<option value="">Erst ein Fach anlegen</option>';
  if(data.subjects.some(s=>s.name===currentSubject))subjectSelect.value=currentSubject;
  const teacherSelect=document.getElementById("activeTeacher"),currentTeacher=teacherSelect.value;
  teacherSelect.innerHTML=data.teachers.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("")||'<option value="">Erst eine Lehrkraft anlegen</option>';
  if(data.teachers.includes(currentTeacher))teacherSelect.value=currentTeacher;
  else if(data.teachers.length)teacherSelect.value=data.teachers[0];
  const teacherChips=document.getElementById("teacherChips");
  teacherChips.innerHTML=data.teachers.length?data.teachers.map(t=>`<button type="button" class="teacher-chip ${t===teacherSelect.value?"active":""}" data-teacher-name="${esc(t)}" title="Antippen zum Auswählen, gedrückt halten zum Löschen">${esc(t)}</button>`).join(""):'<p class="muted small-note">Füge zuerst eine Lehrkraft hinzu.</p>';
  teacherChips.querySelectorAll("[data-teacher-name]").forEach(chip=>{
    const name=chip.dataset.teacherName;
    chip.addEventListener("click",()=>{
      if(teacherLongPressTriggered){teacherLongPressTriggered=false;return}
      teacherSelect.value=name;
      teacherChips.querySelectorAll(".teacher-chip").forEach(item=>item.classList.toggle("active",item===chip));
    });
    chip.addEventListener("pointerdown",()=>{
      teacherLongPressTriggered=false;
      clearTimeout(teacherLongPressTimer);
      teacherLongPressTimer=setTimeout(()=>{teacherLongPressTriggered=true;deleteTeacher(name)},650);
    });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>chip.addEventListener(ev,()=>clearTimeout(teacherLongPressTimer)));
    chip.addEventListener("contextmenu",e=>{e.preventDefault();teacherLongPressTriggered=true;deleteTeacher(name)});
  });
  document.getElementById("subjectChips").innerHTML=data.subjects.length?data.subjects.map(s=>`<div class="subject-chip" data-subject-id="${s.id}" title="Gedrückt halten, um das Fach zu löschen"><span class="subject-swatch" style="background:${esc(s.color)}"></span><span><strong>${esc(s.name)}</strong><small>${esc(s.short||"")}</small></span><button type="button" data-edit-subject="${s.id}" aria-label="Fach bearbeiten">✎</button></div>`).join(""):'<p class="muted small-note">Lege zuerst deine Fächer an. Name, Kürzel und Farbe kannst du selbst bestimmen.</p>';
  document.querySelectorAll("[data-edit-subject]").forEach(b=>b.onclick=()=>editSubject(b.dataset.editSubject));
  document.querySelectorAll("[data-subject-id]").forEach(chip=>{
    const id=chip.dataset.subjectId;
    chip.addEventListener("pointerdown",e=>{
      if(e.target.closest("button"))return;
      clearTimeout(subjectLongPressTimer);
      subjectLongPressTimer=setTimeout(()=>deleteSubject(id),650);
    });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>chip.addEventListener(ev,()=>clearTimeout(subjectLongPressTimer)));
    chip.addEventListener("contextmenu",e=>{
      if(e.target.closest("button"))return;
      e.preventDefault();
      deleteSubject(id);
    });
  });
  const grid=document.getElementById("timetableGrid");
  const dayShort=["Mo","Di","Mi","Do","Fr"];
  grid.innerHTML=`<div class="tt-corner"></div>${dayShort.map(d=>`<div class="tt-day">${d}</div>`).join("")}`+
    periods.map(period=>`<div class="tt-period">${period}</div>`+days.map(day=>{
      const l=data.lessons.find(x=>x.day===day&&Number(x.period)===period),sub=l&&getSubject(l.subject);
      const label=l?(sub?(sub.short||sub.name):l.subject):"";
      const style=sub?`--subject-color:${esc(sub.color)}`:"";
      return `<button type="button" class="tt-slot ${l?"filled":""}" style="${style}" data-slot-day="${day}" data-slot-period="${period}" ${l?`data-slot-id="${l.id}"`:""} aria-label="${day}, ${period}. Stunde${l?", "+esc(l.subject):", frei"}">
        ${l?`<strong>${esc(label)}</strong>${l.teacher?`<small>${esc(l.teacher)}</small>`:""}`:`<span>＋</span>`}
      </button>`;
    }).join("")).join("");
  grid.querySelectorAll("[data-slot-day]").forEach(btn=>{
    const day=btn.dataset.slotDay,period=Number(btn.dataset.slotPeriod),id=btn.dataset.slotId;
    btn.addEventListener("click",()=>{
      if(longPressTriggered){longPressTriggered=false;return}
      if(timetableMode==="subject"){
        const subject=document.getElementById("activeSubject").value;
        if(!subject){alert("Lege zuerst ein Fach an.");return}
        setLesson(day,period,subject);
      }else{
        const teacher=document.getElementById("activeTeacher").value;
        if(!teacher){alert("Lege zuerst eine Lehrkraft an.");return}
        assignTeacher(day,period,teacher);
      }
    });
    if(id){
      btn.addEventListener("pointerdown",()=>slotLongPressStart(id));
      ["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,slotLongPressEnd));
      btn.addEventListener("contextmenu",e=>{e.preventDefault();deleteLesson(id)});
    }
  });
}
function deleteSubject(id){
  const subject=data.subjects.find(s=>String(s.id)===String(id));
  if(!subject)return;
  const used=data.lessons.filter(l=>l.subject===subject.name).length;
  const message=used
    ? `Möchtest du das Fach „${subject.name}“ wirklich löschen? Dabei werden auch ${used} ${used===1?"Stunde":"Stunden"} dieses Fachs aus deinem Stundenplan entfernt. Deine Noten und Materialien bleiben erhalten.`
    : `Möchtest du das Fach „${subject.name}“ wirklich löschen? Deine Noten und Materialien bleiben erhalten.`;
  if(!confirm(message))return;
  data.subjects=data.subjects.filter(s=>String(s.id)!==String(id));
  data.lessons=data.lessons.filter(l=>l.subject!==subject.name);
  save();
}

function deleteTeacher(name){
  if(!data.teachers.includes(name))return;
  const used=data.lessons.filter(l=>l.teacher===name).length;
  const message=used
    ? `Möchtest du die Lehrkraft „${name}“ wirklich löschen? Die Zuordnung in ${used} ${used===1?"Stunde":"Stunden"} wird dabei entfernt.`
    : `Möchtest du die Lehrkraft „${name}“ wirklich löschen?`;
  if(!confirm(message))return;
  data.teachers=data.teachers.filter(t=>t!==name);
  data.lessons.forEach(l=>{if(l.teacher===name)l.teacher=""});
  save();
}

function editSubject(id){
  const s=data.subjects.find(x=>String(x.id)===String(id));if(!s)return;
  const name=prompt("Fachname:",s.name);if(name===null)return;
  const clean=name.trim();if(!clean)return alert("Der Fachname darf nicht leer sein.");
  const short=prompt("Kürzel:",s.short||clean.slice(0,3).toUpperCase());if(short===null)return;

  const old=s.name;
  const nextShort=short.trim()||clean.slice(0,3).toUpperCase();
  const overlay=document.createElement("div");
  overlay.className="subject-color-overlay";
  overlay.style.cssText="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.65)";
  const panel=document.createElement("div");
  panel.style.cssText="width:min(100%,340px);padding:22px;border-radius:18px;background:var(--panel,#1e293b);color:var(--text,#fff);box-shadow:0 18px 55px rgba(0,0,0,.35)";
  const heading=document.createElement("h3");
  heading.textContent="Farbe für "+clean;
  heading.style.margin="0 0 16px";
  const label=document.createElement("label");
  label.textContent="Farbe auswählen";
  label.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:20px";
  const colorInput=document.createElement("input");
  colorInput.type="color";
  colorInput.value=/^#[0-9a-fA-F]{6}$/.test(s.color||"")?s.color:"#3977b5";
  colorInput.setAttribute("aria-label","Farbe des Fachs");
  colorInput.style.cssText="width:64px;height:44px;border:0;background:transparent;cursor:pointer";
  label.appendChild(colorInput);
  const actions=document.createElement("div");
  actions.style.cssText="display:flex;justify-content:flex-end;gap:10px";
  const cancel=document.createElement("button");
  cancel.type="button";cancel.className="secondary-button";cancel.textContent="Abbrechen";
  const confirmButton=document.createElement("button");
  confirmButton.type="button";confirmButton.className="primary-button";confirmButton.textContent="Speichern";
  actions.append(cancel,confirmButton);
  panel.append(heading,label,actions);overlay.appendChild(panel);document.body.appendChild(overlay);
  const close=()=>overlay.remove();
  cancel.addEventListener("click",close);
  overlay.addEventListener("click",event=>{if(event.target===overlay)close()});
  confirmButton.addEventListener("click",()=>{
    s.name=clean;s.short=nextShort;s.color=colorInput.value;
    data.lessons.forEach(l=>{if(l.subject===old)l.subject=clean});
    data.grades.forEach(g=>{if(g.subject===old)g.subject=clean});
    data.materials.forEach(m=>{if(m.subject===old)m.subject=clean});
    close();save();
  });
}
function renderPrognosis(){
 const box=document.getElementById("prognosisContent");if(!box)return;
 const p=data.profile||{};
 if(!p.type||!p.degree||p.degree==="Noch offen"){box.innerHTML='<div class="prognosis-indicator info">i</div><div class="prognosis-copy"><strong>Profil vervollständigen</strong><p>Wähle unter „Profil“ deine Schulart und deinen gewünschten Abschluss.</p></div>';return}
 if(!data.grades.length){box.innerHTML='<div class="prognosis-indicator info">✎</div><div class="prognosis-copy"><strong>Noch keine Noten vorhanden</strong><p>Trage erst ein paar aktuelle Noten ein.</p></div>';return}
 const avg=data.grades.reduce((n,x)=>n+x.grade,0)/data.grades.length,above4=data.grades.filter(x=>x.grade>4).length;
 let status,cls,icon,detail;
 if(p.bundesland==="Bayern"&&p.type==="Mittelschule"&&p.degree.toLowerCase().includes("qualifiz")){
   if(avg<=2.7){status="Gute erste Ausgangslage";cls="good";icon="✓";detail="Dein Schnitt ist ein positives Signal. Für den Quali zählen zusätzlich festgelegte Prüfungsfächer, Jahresfortgangsnoten und die Projektprüfung."}
   else if(avg<=3.4){status="Es könnte knapp werden";cls="mid";icon="!";detail="Behalte besonders schwächere Fächer im Blick. Der einfache Schnitt ist nicht die offizielle Quali-Berechnung."}
   else{status="Hier lohnt sich gezieltes Üben";cls="low";icon="↗";detail="Einige Fächer könnten mehr Aufmerksamkeit brauchen. Die offizielle Quali-Bewertung berücksichtigt weitere Bestandteile."}
 }else if(p.bundesland==="Bayern"&&p.type==="Mittelschule"&&p.degree.toLowerCase().includes("erfolgreich")){
   if(avg<=3.7&&above4<=2){status="Gute erste Ausgangslage";cls="good";icon="✓";detail="Deine bisherigen Noten sehen als grobe Tendenz ordentlich aus. Maßgeblich sind die Vorrückungsfächer und die Regeln der Jahrgangsstufe."}
   else if(avg<=4.2){status="Ein paar Fächer im Blick behalten";cls="mid";icon="!";detail="Einige Noten könnten den Schnitt belasten. Mit den bisherigen Einträgen ist keine vollständige Prüfung möglich."}
   else{status="Verbesserungsbedarf erkennbar";cls="low";icon="↗";detail="Gezieltes Üben könnte helfen. Die offizielle Regel berücksichtigt alle relevanten Vorrückungsfächer."}
 }else{
   if(avg<=2.7){status="Deine Noten-Tendenz sieht gut aus";cls="good";icon="✓";detail=`Dein einfacher Durchschnitt ist erfreulich. Für ${p.degree} an der ${p.type} gelten zusätzliche Regeln und Prüfungsleistungen.`}
   else if(avg<=3.7){status="Deine Tendenz ist im mittleren Bereich";cls="mid";icon="!";detail="Dein Durchschnitt gibt eine grobe Orientierung. Zeugnisnoten allein reichen nicht für eine verlässliche Prognose."}
   else{status="Einige Noten solltest du im Blick behalten";cls="low";icon="↗";detail="Einige Noten könnten Aufmerksamkeit brauchen. Für den Abschluss gelten zusätzliche Prüfungs- und Versetzungsregeln."}
 }
 box.innerHTML=`<div class="prognosis-indicator ${cls}">${icon}</div><div class="prognosis-copy"><strong>${status}</strong><p>Ziel: ${esc(p.degree)} · ${esc(p.type)} in ${esc(p.bundesland||"Deutschland")}<br>Einfacher Schnitt aus ${data.grades.length} Noten: <b>${avg.toFixed(2).replace(".",",")}</b></p><p>${detail}</p><small>Grobe Orientierung, keine Garantie oder amtliche Prognose.</small></div>`;
}
function lessonHtml(x){const s=getSubject(x.subject);return `<div class="list-row"><div><strong>${x.period}. Stunde · ${esc(x.subject)}</strong><small>${esc(x.teacher||"Keine Lehrkraft zugeordnet")}</small></div></div>`}

document.querySelectorAll("[data-ai-prompt]").forEach(button=>button.addEventListener("click",()=>{
  const input=document.getElementById("coachQuestionInput");
  input.value=button.dataset.aiPrompt||"";
  input.focus();
  coachAskAI();
}));
document.getElementById("aiStudioLaunch").addEventListener("click",()=>{coachSetMode("studio");coachStudioOpen()});
document.getElementById("aiStudioLaunchSecondary").addEventListener("click",()=>{coachSetMode("studio");coachStudioOpen()});
function normalized(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[?!.,;:]/g," ").replace(/\s+/g," ").trim()}
function includesAny(s,words){return words.some(w=>s.includes(w))}
function scheduleAnswer(day){
 const ls=data.lessons.filter(x=>x.day===day).sort((a,b)=>a.period-b.period);
 return ls.length?`${day} hast du ${ls.map(x=>`${x.period}. Stunde ${x.subject}${x.teacher?", bei "+x.teacher:""}`).join("; ")}.`:`Für ${day} ist noch kein Unterricht eingetragen.`;
}
async function weatherAnswer(){
  return new Promise(resolve=>{
    if(!navigator.geolocation){resolve("Dein Browser unterstützt keine Standortabfrage. Ich kann das Wetter deshalb gerade nicht automatisch abrufen.");return}
    navigator.geolocation.getCurrentPosition(async pos=>{
      try{
        const {latitude,longitude}=pos.coords;
        const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto`);
        if(!r.ok)throw new Error("Wetterdienst nicht erreichbar");
        const j=await r.json(),c=j.current,d=j.daily;
        resolve(`Aktuell sind es ${Math.round(c.temperature_2m)} °C (gefühlt ${Math.round(c.apparent_temperature)} °C). ${weatherLabel(c.weather_code)}. Heute werden ${Math.round(d.temperature_2m_min[0])} bis ${Math.round(d.temperature_2m_max[0])} °C erwartet; Regenwahrscheinlichkeit maximal ${d.precipitation_probability_max[0]} %.`);
      }catch{resolve("Ich konnte den Wetterdienst gerade nicht erreichen. Versuch es später noch einmal.")}
    },()=>resolve("Standortzugriff wurde nicht erlaubt. Erlaube Safari den Standortzugriff, damit ich das Wetter für deinen Ort abrufen kann."),{timeout:10000,maximumAge:600000});
  });
}
function weatherLabel(code){
 if(code===0)return"Der Himmel ist klar";if([1,2,3].includes(code))return"Es ist leicht bis stark bewölkt";if([45,48].includes(code))return"Es ist neblig";if([51,53,55,56,57].includes(code))return"Es gibt Nieselregen";if([61,63,65,66,67,80,81,82].includes(code))return"Es regnet";if([71,73,75,77,85,86].includes(code))return"Es schneit";if([95,96,99].includes(code))return"Es gibt Gewitter";return"Die Wetterlage ist wechselhaft";
}
function findRequestedDay(s,now){
 const map={"montag":"Montag","dienstag":"Dienstag","mittwoch":"Mittwoch","donnerstag":"Donnerstag","freitag":"Freitag"};
 for(const [key,value] of Object.entries(map))if(s.includes(key))return value;
 if(s.includes("ubermorgen")||s.includes("übermorgen"))return days[(now.getDay()+1)%7];
 if(s.includes("morgen"))return days[now.getDay()%7];
 if(s.includes("heute"))return days[(now.getDay()+6)%7];
 return null;
}
function formatDate(iso){
 const d=new Date(iso+"T12:00:00");
 return d.toLocaleDateString("de-DE",{weekday:"long",day:"2-digit",month:"long"});
}
function gradeSummary(subjectName=null){
 const list=subjectName?data.grades.filter(g=>normalized(g.subject)===normalized(subjectName)):data.grades;
 if(!list.length)return subjectName?`Für ${subjectName} hast du noch keine Noten eingetragen.`:"Du hast noch keine Noten eingetragen.";
 const avg=list.reduce((sum,g)=>sum+Number(g.grade),0)/list.length;
 const breakdown={};
 list.forEach(g=>(breakdown[g.subject]??=[]).push(Number(g.grade)));
 const ranked=Object.entries(breakdown).map(([name,values])=>({name,avg:values.reduce((a,b)=>a+b,0)/values.length,count:values.length})).sort((a,b)=>a.avg-b.avg);
 let out=subjectName?`In ${subjectName} hast du ${list.length} ${list.length===1?"Note":"Noten"}. Dein einfacher Schnitt ist ${avg.toFixed(2).replace(".",",")}.`:`Du hast ${list.length} Noten aus ${ranked.length} Fächern. Dein einfacher Gesamtschnitt ist ${avg.toFixed(2).replace(".",",")}.`;
 if(!subjectName&&ranked.length>1)out+=` Am besten ist aktuell ${ranked[0].name} (${ranked[0].avg.toFixed(2).replace(".",",")}), am meisten Übungspotenzial gibt es in ${ranked[ranked.length-1].name} (${ranked[ranked.length-1].avg.toFixed(2).replace(".",",")}).`;
 out+=" Das ist ein einfacher Durchschnitt deiner gespeicherten Noten, keine offizielle Zeugnis- oder Abschlussprognose.";
 return out;
}
async function answerQuestion(q){
 const s=normalized(q),now=new Date(),today=days[(now.getDay()+6)%7],requestedDay=findRequestedDay(s,now);
 const subject=data.subjects.find(x=>s.includes(normalized(x.name)));
 const hourMatch=s.match(/(?:\b|^)(\d{1,2})\.?\s*(?:stunde|std|unterrichtsstunde)(?:\b|$)/);
 const requestedHour=hourMatch?Number(hourMatch[1]):null;

 if(includesAny(s,["hilfe","was kannst du","was kannst","funktionen","beispiele","fragen stellen"]))
   return "Ich kann deinen Schulalltag aus deinen gespeicherten Daten auslesen: Stundenplan für einzelne Tage, einzelne Stunden und Lehrkräfte; Noten und Fachschnitte; nächste Proben und Termine; Materialien; deine Fächer und Lehrkräfte sowie Uhrzeit und Wetter. Frag zum Beispiel: „Was habe ich Donnerstag in der 3. Stunde?“, „Wie ist mein Schnitt in Mathe?“ oder „Was muss ich für die nächste Probe lernen?“";

 if(includesAny(s,["wetter","regnet","regen","temperatur","warm","kalt","sonnig","schneit"]))return await weatherAnswer();
 if(includesAny(s,["uhr","uhrzeit","wie spat","zeit","wie viel uhr"]))return `Es ist gerade ${new Intl.DateTimeFormat("de-DE",{hour:"2-digit",minute:"2-digit"}).format(now)} Uhr.`;

 if(includesAny(s,["note","noten","schnitt","durchschnitt","bewertung","notenstand","zeugnis","stehe ich","wie stehe"])){
   return gradeSummary(subject?.name||null);
 }

 if(includesAny(s,["probe","termin","test","schulaufgabe","ste greif","examen","wann schreibe","wann ist"])){
   const upcoming=[...data.exams].filter(x=>x.date>=now.toISOString().slice(0,10)).sort((a,b)=>a.date.localeCompare(b.date));
   if(subject){
     const related=upcoming.filter(x=>normalized(x.title).includes(normalized(subject.name)));
     if(related.length)return `Für ${subject.name} ist als nächster Termin ${related[0].title} am ${formatDate(related[0].date)} eingetragen.`;
   }
   if(!upcoming.length)return "Du hast aktuell keine zukünftigen Proben oder Termine eingetragen.";
   return `Dein nächster Termin ist ${upcoming[0].title} am ${formatDate(upcoming[0].date)} (${upcoming[0].type}). Danach sind noch ${upcoming.length-1} weitere zukünftige Termine eingetragen.`;
 }

 if(includesAny(s,["material","mitbringen","brauch ich","einpacken","was brauche"])){
   const mats=subject?data.materials.filter(m=>normalized(m.subject)===normalized(subject.name)):data.materials;
   if(!mats.length)return subject?`Für ${subject.name} hast du noch keine Materialien hinterlegt.`:"Du hast noch keine Materialien hinterlegt.";
   return (subject?`Für ${subject.name}: `:"Deine eingetragenen Materialien: ")+mats.map(m=>`${m.subject}: ${m.items}`).join("; ")+".";
 }

 if(includesAny(s,["lehrer","lehrkraft","lehrerin","lehrerinnen"])){
   const day=requestedDay||today;
   if(subject){
     const ls=data.lessons.filter(x=>x.day===day&&normalized(x.subject)===normalized(subject.name)&&x.teacher);
     return ls.length?`${day} hast du ${subject.name} bei ${[...new Set(ls.map(x=>x.teacher))].join(", ")}.`:`Für ${subject.name} ist am ${day} keine Lehrkraft eingetragen.`;
   }
   return teacherAnswer(day);
 }

 if(requestedHour&&requestedDay){
   const lesson=data.lessons.find(x=>x.day===requestedDay&&Number(x.period)===requestedHour);
   return lesson?`${requestedDay}, ${requestedHour}. Stunde: ${lesson.subject}${lesson.teacher?", bei "+lesson.teacher:""}.`:`Am ${requestedDay} ist in der ${requestedHour}. Stunde noch nichts eingetragen.`;
 }

 if(includesAny(s,["stundenplan","unterricht","schule","was hab","was steht an","was kommt","welche facher","welche faecher","fach heute","fach morgen"])||requestedDay){
   const day=requestedDay||today;
   if(subject){
     const found=data.lessons.filter(x=>x.day===day&&normalized(x.subject)===normalized(subject.name)).sort((a,b)=>a.period-b.period);
     return found.length?`${subject.name} hast du am ${day} in der ${found.map(x=>x.period+". Stunde").join(" und ")}.`:`Am ${day} hast du ${subject.name} laut deinem Stundenplan nicht.`;
   }
   return scheduleAnswer(day);
 }

 if(subject){
   const lessons=data.lessons.filter(x=>normalized(x.subject)===normalized(subject.name));
   const marks=data.grades.filter(x=>normalized(x.subject)===normalized(subject.name));
   let answer=`${subject.name} ist in deinen Fächern gespeichert. `;
   if(lessons.length)answer+=`Es ist ${lessons.length} ${lessons.length===1?"Mal":"Mal"} im Stundenplan eingetragen. `;
   if(marks.length)answer+=gradeSummary(subject.name);
   else answer+="Du hast dazu noch keine Noten gespeichert.";
   return answer;
 }

 if(includesAny(s,["wie viele","anzahl","wieviel"])){
   if(includesAny(s,["probe","termin","test"]))return `Du hast ${data.exams.length} Termine insgesamt gespeichert.`;
   if(includesAny(s,["note"]))return `Du hast ${data.grades.length} Noten gespeichert.`;
   if(includesAny(s,["fach"]))return `Du hast ${data.subjects.length} Fächer angelegt.`;
   if(includesAny(s,["lehrer","lehrkraft"]))return `Du hast ${data.teachers.length} Lehrkräfte gespeichert.`;
   return `In deinem Schulplaner stehen ${data.subjects.length} Fächer, ${data.grades.length} Noten, ${data.exams.length} Termine und ${data.materials.length} Materialeinträge.`;
 }

 if(includesAny(s,["profil","klasse","schule","schulart","abschluss"])){
   const p=data.profile||{};
   return `In deinem Profil ist ${p.school||"noch keine Schule"}${p.klass?", Klasse "+p.klass:""}${p.type?", Schulart "+p.type:""}${p.degree?", Ziel "+p.degree:""} eingetragen.`;
 }

 return "Ich habe deine Frage noch nicht ganz verstanden. Du kannst mich zum Beispiel fragen: „Was habe ich morgen?“, „Was habe ich am Freitag in der 2. Stunde?“, „Wie ist mein Mathe-Schnitt?“, „Wann ist meine nächste Probe?“ oder „Was muss ich für Englisch mitbringen?“";
}
function teacherAnswer(day){
 const ls=data.lessons.filter(x=>x.day===day&&x.teacher).sort((a,b)=>a.period-b.period);
 return ls.length?`${day} hast du folgende Lehrkräfte eingetragen: ${ls.map(x=>`${x.subject}: ${x.teacher}`).join("; ")}.`:`Für ${day} sind noch keine Lehrkräfte im Stundenplan zugeordnet.`;
}

// Lerncoach: Chat und Lernstudio.
const COACH_MODE_KEY="schulplaner-coach-mode";
const coachModeDescriptions={auto:"Ich erkenne selbst, ob du Hilfe beim Lernen, Planerwissen oder eine freie Antwort brauchst.",standard:"Ich beantworte allgemeine und schulische Fragen vielseitig.",school:"Ich erkläre Schulstoff passend zu deiner Klassenstufe und orientiere mich an deinen Notizen.",general:"Ich konzentriere mich auf Allgemeinwissen wie Technik, Computer, Wissenschaft, Geschichte, Natur und Alltag.",personal:"Nutze die in der aktuellen Unterhaltung angehängten Lernunterlagen als bevorzugte Wissensquelle und erfinde keine Inhalte.",studio:"Ich erkläre dir ein Thema Schritt für Schritt und zeichne die wichtigsten Zusammenhänge auf dem Lernblatt.",learning:"Ich helfe dir aktiv mit Erklärungen, Beispielen, Übungen und Quizfragen.",chat:"Wir können frei über Themen sprechen, Ideen sammeln und ganz normal chatten.",rights:"Ich ordne Situationen im Schulalltag anhand der bereitgestellten Informationen zu Schülerrechten in Bayern ein und erkläre mögliche Konsequenzen."};
function coachSetMode(mode){
  const select=document.getElementById("coachMode");
  const valid=Object.prototype.hasOwnProperty.call(coachModeDescriptions,mode)?mode:"auto";
  select.value=valid;
  localStorage.setItem(COACH_MODE_KEY,valid);
  document.getElementById("coachModeDescription").textContent=coachModeDescriptions[valid];
}

const COACH_CHAT_PREFIX="schulplaner-coach-chats-v2-";
const COACH_CHAT_LEGACY_PREFIX="schulplaner-coach-chat-v1-";
const COACH_MAX_CHATS=20;
let coachConversation = [];
let coachChats = [];
let activeCoachChatId = "";

function coachChatStorageKey(){
  return currentUser?.id ? COACH_CHAT_PREFIX+currentUser.id : "";
}
function coachCreateChat(){
  return {id:"chat-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),title:"Neuer Chat",messages:[],updatedAt:new Date().toISOString()};
}
function coachSaveChats(){
  const key=coachChatStorageKey();
  if(!key)return;
  try{
    const active=coachChats.find(chat=>chat.id===activeCoachChatId);
    if(active)active.messages=coachConversation.slice(-16);
    coachChats.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    coachChats=coachChats.slice(0,COACH_MAX_CHATS);
    if(!coachChats.some(chat=>chat.id===activeCoachChatId)){
      activeCoachChatId=coachChats[0]?.id||"";
      coachConversation=coachChats[0]?.messages||[];
    }
    localStorage.setItem(key,JSON.stringify({activeChatId:activeCoachChatId,chats:coachChats}));
    coachRenderChatList();
  }catch(error){console.warn("KI-Chats konnten lokal nicht gespeichert werden:",error);}
}
function coachLoadConversation(){
  const key=coachChatStorageKey();
  coachConversation=[];
  coachChats=[];
  activeCoachChatId="";
  if(!key){coachRenderChatList();return;}
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"null");
    if(saved&&Array.isArray(saved.chats)){
      coachChats=saved.chats.filter(chat=>chat&&typeof chat.id==="string"&&Array.isArray(chat.messages)).map(chat=>({
        id:chat.id,
        title:String(chat.title||"Neuer Chat"),
        updatedAt:String(chat.updatedAt||new Date().toISOString()),
        messages:chat.messages.filter(message=>message&&(message.role==="user"||message.role==="assistant")&&typeof message.content==="string").slice(-16)
      })).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,COACH_MAX_CHATS);
      activeCoachChatId=coachChats.some(chat=>chat.id===saved.activeChatId)?saved.activeChatId:(coachChats[0]?.id||"");
    }else{
      const legacy=JSON.parse(localStorage.getItem(COACH_CHAT_LEGACY_PREFIX+currentUser.id)||"[]");
      if(Array.isArray(legacy)&&legacy.length){
        const migrated=coachCreateChat();
        migrated.messages=legacy.filter(message=>message&&(message.role==="user"||message.role==="assistant")&&typeof message.content==="string").slice(-16);
        migrated.title=String(migrated.messages.find(message=>message.role==="user")?.content||"Alter Chat").slice(0,48);
        migrated.updatedAt=new Date().toISOString();
        coachChats=[migrated];
        activeCoachChatId=migrated.id;
        coachSaveChats();
      }
    }
  }catch(error){console.warn("Gespeicherte KI-Chats sind nicht lesbar:",error);}
  const active=coachChats.find(chat=>chat.id===activeCoachChatId);
  coachConversation=active?active.messages.slice():[];
  coachRenderConversation();
  coachRenderChatList();
  const panel=document.getElementById("coachExplanationPanel");
  if(panel)panel.hidden=coachConversation.length===0;
}
function coachStartNewChat(){
  if(!currentUser){document.getElementById("coachStatus").textContent="Bitte melde dich an, um Chats zu speichern.";return;}
  const chat=coachCreateChat();
  coachChats.unshift(chat);
  activeCoachChatId=chat.id;
  coachConversation=[];
  if(coachChats.length>COACH_MAX_CHATS)coachChats=coachChats.slice(0,COACH_MAX_CHATS);
  coachRenderConversation();
  const panel=document.getElementById("coachExplanationPanel");
  if(panel)panel.hidden=true;
  document.getElementById("coachQuestionInput").value="";
  coachSaveChats();
  document.getElementById("coachStatus").textContent="Neuer Chat gestartet.";
}
function coachOpenChat(id){
  const chat=coachChats.find(item=>item.id===id);
  if(!chat)return;
  const current=coachChats.find(item=>item.id===activeCoachChatId);
  if(current)current.messages=coachConversation.slice(-16);
  activeCoachChatId=id;
  coachConversation=chat.messages.slice();
  coachRenderConversation();
  const panel=document.getElementById("coachExplanationPanel");
  if(panel)panel.hidden=coachConversation.length===0;
  coachRenderChatList();
  coachSaveChats();
}
function coachDeleteChat(id){
  const chat=coachChats.find(item=>item.id===id);
  if(!chat||!confirm("Diesen Chat wirklich löschen?"))return;
  coachChats=coachChats.filter(item=>item.id!==id);
  if(activeCoachChatId===id){
    activeCoachChatId=coachChats[0]?.id||"";
    coachConversation=coachChats[0]?.messages.slice()||[];
    coachRenderConversation();
    const panel=document.getElementById("coachExplanationPanel");
    if(panel)panel.hidden=coachConversation.length===0;
  }
  coachSaveChats();
}
function coachRenderChatList(){
  const select=document.getElementById("coachChatSelect");if(!select)return;select.replaceChildren();
  const deleteButton=document.getElementById("coachDeleteChatButton");if(deleteButton)deleteButton.disabled=coachChats.length===0||!activeCoachChatId;
  if(!coachChats.length){const o=document.createElement("option");o.value="";o.textContent="Noch keine Chats vorhanden";select.appendChild(o);return;}
  coachChats.forEach((chat,index)=>{const o=document.createElement("option");o.value=chat.id;o.textContent=(index+1)+". "+chat.title;o.selected=chat.id===activeCoachChatId;select.appendChild(o);});
}
function coachRenderConversation(){
  const out=document.getElementById("coachExplanation");
  out.replaceChildren();
  coachConversation.forEach(message=>{
    const bubble=document.createElement("div");
    bubble.className="chat-message "+(message.role==="user"?"user":"bot");
    bubble.style.whiteSpace="pre-wrap";
    bubble.textContent=message.content;
    out.appendChild(bubble);
  });
}


// Lernstudio: Sprache, Datei-Text und animiertes Whiteboard
let coachStudioActive=false, coachAttachedText="", coachAttachedImage="", coachLastStudioAnswer="", coachRecognition=null;
let coachFileReadPromise=Promise.resolve();
let coachRequestInProgress=false;
function coachStudioEscape(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function coachStudioOpen(){coachStudioActive=true;document.getElementById("coachStudio").hidden=false;document.body.classList.add("coach-studio-open");coachStudioSetPaper("");document.getElementById("coachStudioStatus").textContent="Stell eine Frage – ich erkläre und zeichne mit.";}
function coachStudioClose(){coachStudioStopPlayback();coachStudioActive=false;document.getElementById("coachStudio").hidden=true;document.body.classList.remove("coach-studio-open");if(coachRecognition){try{coachRecognition.stop()}catch{}}}
function coachStudioSetPaper(topic){
  const t=String(topic||"").toLowerCase(),p=document.getElementById("coachStudioPaper"),l=document.getElementById("coachStudioPaperLabel");
  const subjects=[
    {name:"MATHEMATIK",pattern:/mathe|mathematik|prozent|bruch|dezimal|gleichung|rechnung|pythag|geometr|formel|zahl|zahlenstrahl|multiplik|division|addier|subtrah|fläche|umfang|volumen|funktion|term|potenz|wurzel/},
    {name:"DEUTSCH",pattern:/deutsch|grammatik|rechtschreib|aufsatz|interpretation|satzglied|wortart|komma|textanalyse/},
    {name:"ENGLISCH",pattern:/englisch|english|vokabel|grammar|tenses|simple past|present perfect/},
    {name:"BIOLOGIE",pattern:/biologie|pflanze|zelle|fotosynth|körper|organ|ökosystem/},
    {name:"CHEMIE",pattern:/chemie|reaktion|atom|molekül|periodensystem/},
    {name:"PHYSIK",pattern:/physik|kraft|energie|stromkreis|spannung|geschwindigkeit|bewegung/},
    {name:"GESCHICHTE",pattern:/geschichte|histor|mittelalter|römer|revolution/},
    {name:"GEOGRAPHIE",pattern:/geographie|geografie|erdkunde|klima|kontinent|karte/}
  ];
  const found=subjects.find(s=>s.pattern.test(t)),plain=/kunst|zeichnung|bild|skizze frei/.test(t),math=found?.name==="MATHEMATIK";
  p.classList.toggle("lined",!math&&!plain);p.classList.toggle("plain",plain);
  l.textContent=plain?"FREIES BLATT":math?"MATHEMATIK · KARIERT":found?found.name+" · LINIERT":"LERNSTUDIO · KARIERT";
  document.getElementById("coachStudioSubject").textContent=topic||"Dein digitales Lernblatt";
}
function coachStudioSvg(content){const svg=document.getElementById("coachStudioCanvas");svg.innerHTML=content;svg.querySelectorAll(".draw-path").forEach((p,i)=>{try{const n=p.getTotalLength();p.style.strokeDasharray=n;p.style.strokeDashoffset=n;p.style.animation="studioDraw .9s ease "+(i*.22)+"s forwards";}catch{}});svg.querySelectorAll(".draw-item").forEach((x,i)=>x.style.animation="studioFade .45s ease "+(i*.18)+"s both");}
function coachStudioNumber(value,min,max,fallback=0){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;}
function coachStudioExtractBoard(raw){
  const source=String(raw||"");
  const stepsMatch=source.match(/\[\[LERNSTUDIO_STEPS\]\]([\s\S]*?)\[\[\/LERNSTUDIO_STEPS\]\]/i);
  if(stepsMatch){
    try{
      const data=JSON.parse(stepsMatch[1].trim());
      if(data&&Array.isArray(data.steps)){
        const steps=data.steps.slice(0,8).map(step=>({text:String(step?.text||"").trim().slice(0,420),items:Array.isArray(step?.items)?step.items.slice(0,12):[]})).filter(step=>step.text||step.items.length);
        if(steps.length)return{answer:source.replace(stepsMatch[0],"").trim(),board:{title:String(data.title||"Gemeinsam lernen").slice(0,70),paper:["grid","lined","plain"].includes(data.paper)?data.paper:"grid",steps}};
      }
    }catch{}
    return{answer:source.replace(stepsMatch[0],"").trim(),board:null};
  }
  const match=source.match(/\[\[LERNSTUDIO_BOARD\]\]([\s\S]*?)\[\[\/LERNSTUDIO_BOARD\]\]/i);
  if(!match)return{answer:source.trim(),board:null};
  try{const board=JSON.parse(match[1].trim());if(!board||!Array.isArray(board.items))return{answer:source.replace(match[0],"").trim(),board:null};return{answer:source.replace(match[0],"").trim(),board:{title:String(board.title||"Gemeinsam lernen").slice(0,70),paper:["grid","lined","plain"].includes(board.paper)?board.paper:"grid",items:board.items.slice(0,35)}};}catch{return{answer:source.replace(match[0],"").trim(),board:null};}
}
function coachStudioRenderPlan(plan,append=false){
  if(!plan||!Array.isArray(plan.items))return false;
  const svg=document.getElementById("coachStudioCanvas"),ns="http://www.w3.org/2000/svg";
  const allowedColors=new Set(["#2457a6","#26364e","#27845b","#d18a28","#b84b55","#6b55a5","#ffffff","#5b9b65","#111827"]);
  const color=value=>allowedColors.has(String(value||"").toLowerCase())?String(value).toLowerCase():"#26364e";
  const make=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
  if(!append)svg.replaceChildren();
  const firstNewChild=svg.children.length;
  let drawnCount=0;
  if(plan.title){const title=make("text",{x:48,y:58,fill:"#2457a6","font-size":27,"font-weight":700,class:"draw-item"});title.textContent=plan.title;svg.append(title);}
  plan.items.forEach(item=>{
    if(!item||typeof item!=="object")return;
    const type=String(item.type||""),stroke=color(item.color),fill=item.fill===true?stroke:"none";let el=null;
    if(type==="text"){el=make("text",{x:coachStudioNumber(item.x,15,870,70),y:coachStudioNumber(item.y,30,540,110),fill:stroke,"font-size":coachStudioNumber(item.size,12,34,21),"font-weight":item.bold?"700":"400",class:"draw-item"});el.textContent=String(item.text||"").slice(0,150);}
    else if(type==="line"||type==="arrow"){const x1=coachStudioNumber(item.x1,0,900),y1=coachStudioNumber(item.y1,0,560),x2=coachStudioNumber(item.x2,0,900),y2=coachStudioNumber(item.y2,0,560);el=make("line",{x1,y1,x2,y2,stroke,"stroke-width":coachStudioNumber(item.width,1,8,3),"stroke-linecap":"round",class:"draw-path"});if(type==="arrow")svg.append(make("circle",{cx:x2,cy:y2,r:5,fill:stroke,class:"draw-item"}));}
    else if(type==="rect")el=make("rect",{x:coachStudioNumber(item.x,0,900),y:coachStudioNumber(item.y,0,560),width:coachStudioNumber(item.width,1,500,120),height:coachStudioNumber(item.height,1,400,70),rx:8,stroke,fill,"stroke-width":3,class:"draw-item"});
    else if(type==="circle")el=make("circle",{cx:coachStudioNumber(item.x,0,900),cy:coachStudioNumber(item.y,0,560),r:coachStudioNumber(item.radius,2,160,30),stroke,fill,"stroke-width":3,class:"draw-item"});
    else if(type==="path"){const d=String(item.d||"");if(!d||d.length>500||!/^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/.test(d))return;el=make("path",{d,stroke,fill,"stroke-width":coachStudioNumber(item.width,1,8,3),"stroke-linecap":"round","stroke-linejoin":"round",class:"draw-path"});}
    if(el){svg.append(el);drawnCount++;if(!el.classList.contains("draw-path"))el.classList.add("draw-item");}
  });
  if(!drawnCount){if(!append)svg.replaceChildren();return false;}
  Array.from(svg.children).slice(firstNewChild).forEach(node=>{
    if(node.matches?.(".draw-path")){try{const length=node.getTotalLength();node.style.strokeDasharray=length;node.style.strokeDashoffset=length;node.style.animation="studioDraw .9s ease forwards";}catch{}}
    if(node.matches?.(".draw-item"))node.style.animation="studioFade .4s ease both";
    node.querySelectorAll?.(".draw-path").forEach(path=>{try{const length=path.getTotalLength();path.style.strokeDasharray=length;path.style.strokeDashoffset=length;path.style.animation="studioDraw .9s ease forwards";}catch{}});
    node.querySelectorAll?.(".draw-item").forEach(item=>item.style.animation="studioFade .4s ease both");
  });
  return true;
}
function coachStudioDraw(question,answer,boardPlan=null){const topic=String(question||"").toLowerCase(),q=(question+" "+topic).toLowerCase(),blue="#2457a6",dark="#26364e",green="#27845b",orange="#d18a28";coachStudioSetPaper(topic);let d="";
if(boardPlan){if(["grid","lined","plain"].includes(boardPlan.paper)){document.getElementById("coachStudioPaper").classList.toggle("lined",boardPlan.paper==="lined");document.getElementById("coachStudioPaper").classList.toggle("plain",boardPlan.paper==="plain");document.getElementById("coachStudioPaperLabel").textContent=boardPlan.paper==="grid"?"LERNBLATT · KARIERT":boardPlan.paper==="lined"?"LERNBLATT · LINIERT":"LERNBLATT · FREI";}if(coachStudioRenderPlan(boardPlan)){document.getElementById("coachStudioSubject").textContent=boardPlan.title||"Dein digitales Lernblatt";document.getElementById("coachStudioStatus").textContent="Die KI hat eine passende Skizze erstellt. Du kannst direkt nachfragen.";return;}}
if(/pythag|rechtwinklig|dreieck/.test(q)){d='<g fill="none" stroke="'+blue+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path class="draw-path" d="M145 420 L145 145 L555 420 Z"/><path class="draw-path" d="M145 385 L180 385 L180 420" stroke="'+orange+'" stroke-width="3"/><path class="draw-path" d="M145 420 L145 145" stroke="'+green+'"/><path class="draw-path" d="M145 420 L555 420" stroke="'+green+'"/></g><g class="draw-item" fill="'+dark+'" font-size="29" font-weight="700"><text x="105" y="280">a</text><text x="340" y="462">b</text><text x="370" y="260">c</text></g><g class="draw-item" fill="'+dark+'" font-size="27"><text x="145" y="80">Rechtwinkliges Dreieck</text><text x="145" y="510">a² + b² = c²</text></g><g class="draw-item" fill="'+green+'" font-size="20"><text x="195" y="385">90°</text><text x="585" y="235">c = Hypotenuse</text></g>';}
else if(/photo|pflanze|biolog|baum/.test(q)){d='<g class="draw-item" stroke="'+green+'" stroke-width="8" fill="none" stroke-linecap="round"><path class="draw-path" d="M420 420 L420 220"/><path class="draw-path" d="M420 315 L350 255 M420 285 L485 225"/></g><g class="draw-item" fill="#5b9b65"><circle cx="420" cy="175" r="75"/><circle cx="360" cy="205" r="48"/><circle cx="480" cy="205" r="48"/></g><g class="draw-item" fill="'+orange+'"><circle cx="690" cy="115" r="43"/></g><g class="draw-item" fill="'+dark+'" font-size="24"><text x="325" y="480">Pflanze</text><text x="635" y="185">Sonne</text><text x="120" y="135">Licht + Wasser + CO₂</text><text x="120" y="215">Fotosynthese</text></g><path class="draw-path" d="M630 210 Q550 250 490 250" stroke="'+orange+'" stroke-width="4" fill="none"/>';}
else{const lines=String(answer||"").replace(/\s+/g," ").trim().match(/.{1,64}(?:\s|$)/g)||[String(answer||"")];d='<g class="draw-item" fill="'+dark+'" font-size="27" font-weight="700"><text x="90" y="100">Gemeinsam Schritt für Schritt</text></g>'+lines.slice(0,8).map((line,i)=>'<g class="draw-item" fill="'+(i===0?blue:dark)+'" font-size="22"><text x="95" y="'+(165+i*43)+'">'+coachStudioEscape(line.trim())+'</text></g>').join("")+'<g class="draw-item" fill="'+green+'" font-size="19"><text x="95" y="520">Frag nach, wenn du einen Schritt genauer sehen möchtest.</text></g>';}
coachStudioSvg(d);document.getElementById("coachStudioStatus").textContent="Erklärung und Zeichnung sind fertig. Du kannst direkt nachfragen.";}
let coachStudioPlaybackToken=0;
let coachStudioAudio=null;
let coachStudioAudioUrl="";
function coachStudioStopPlayback(){
  coachStudioPlaybackToken++;
  if("speechSynthesis" in window)window.speechSynthesis.cancel();
  if(coachStudioAudio){coachStudioAudio.pause();coachStudioAudio.removeAttribute("src");coachStudioAudio.load();coachStudioAudio=null;}
  if(coachStudioAudioUrl){URL.revokeObjectURL(coachStudioAudioUrl);coachStudioAudioUrl="";}
}
function coachStudioSpeechText(value){
  const source=String(value||"").replace(/\\[\\[\\/?LERNSTUDIO_(?:STEPS|BOARD)\\]\\]/gi,"");
  const sentences=source.match(/[^.!?\\n]+[.!?]?/g)||[source];
  const technical=/\\b(?:zeichne|zeichnen wir|ich zeichne|setze ich|setzen wir|platziere|platzieren wir|füge ich ein|wir fügen ein|linie|pfeil|koordinaten?|x[- ]?achse|y[- ]?achse|farbe\\s*(?:ist|:|=)?|color\\s*[#:=-]?|position\\s*[=:]?|pixel)\\b/i;
  return sentences.map(part=>part.trim()).filter(part=>{
    if(!part)return false;
    const hasCoordinates=/\\b(?:x|y)\\s*[=:]?\\s*\\d{1,4}\\b/i.test(part);
    const hasColorCode=/#?[0-9a-f]{6}\\b/i.test(part);
    const isDrawingCommand=technical.test(part)&&(hasCoordinates||hasColorCode||/\\b(?:zeichne|zeichnen wir|ich zeichne|setze ich|setzen wir|platziere|platzieren wir|füge ich ein|wir fügen ein|koordinaten?|x[- ]?achse|y[- ]?achse|color)\\b/i.test(part));
    return !isDrawingCommand;
  }).join(" ").replace(/\\s+/g," ").trim();
}
async function coachStudioPlayElevenLabs(text,onStart=()=>{}){
  if(!supabaseClient?.functions||!currentUser)return false;
  try{
    const {data:audioBlob,error}=await supabaseClient.functions.invoke("lerncoach-tts",{
      body:{text},
      responseType:"blob"
    });
    if(error||!(audioBlob instanceof Blob)||audioBlob.size<100)return false;
    coachStudioAudioUrl=URL.createObjectURL(audioBlob);
    coachStudioAudio=new Audio(coachStudioAudioUrl);
    coachStudioAudio.preload="auto";
    await new Promise((resolve,reject)=>{
      coachStudioAudio.onplay=onStart;
      coachStudioAudio.onended=resolve;
      coachStudioAudio.onerror=()=>reject(new Error("ElevenLabs-Audio konnte nicht abgespielt werden."));
      coachStudioAudio.play().catch(reject);
    });
    if(coachStudioAudioUrl){URL.revokeObjectURL(coachStudioAudioUrl);coachStudioAudioUrl="";}
    coachStudioAudio=null;
    return true;
  }catch(error){
    console.warn("ElevenLabs nicht verfügbar, verwende Browser-Stimme:",error);
    if(coachStudioAudio){coachStudioAudio.pause();coachStudioAudio=null;}
    if(coachStudioAudioUrl){URL.revokeObjectURL(coachStudioAudioUrl);coachStudioAudioUrl="";}
    return false;
  }
}
function coachStudioPlayBrowserVoice(text,onStart=()=>{}){
  return new Promise(resolve=>{
    if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){resolve(false);return;}
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang="de-DE";utterance.rate=.94;
    const voice=window.speechSynthesis.getVoices().find(item=>item.lang?.toLowerCase().startsWith("de"));
    if(voice)utterance.voice=voice;
    utterance.onstart=onStart;
    utterance.onend=()=>resolve(true);
    utterance.onerror=event=>resolve(event.error==="canceled"||event.error==="interrupted");
    window.speechSynthesis.speak(utterance);
  });
}
function coachStudioPlaySteps(board){
  coachStudioStopPlayback();
  const token=coachStudioPlaybackToken,steps=board.steps||[];
  const paper=board.paper||"grid";
  document.getElementById("coachStudioPaper").classList.toggle("lined",paper==="lined");
  document.getElementById("coachStudioPaper").classList.toggle("plain",paper==="plain");
  document.getElementById("coachStudioPaperLabel").textContent=paper==="grid"?"LERNBLATT · KARIERT":paper==="lined"?"LERNBLATT · LINIERT":"LERNBLATT · FREI";
  document.getElementById("coachStudioSubject").textContent=board.title||"Dein digitales Lernblatt";
  const svg=document.getElementById("coachStudioCanvas");svg.replaceChildren();
  if(board.title){const title=document.createElementNS("http://www.w3.org/2000/svg","text");title.setAttribute("x","48");title.setAttribute("y","58");title.setAttribute("fill","#2457a6");title.setAttribute("font-size","27");title.setAttribute("font-weight","700");title.textContent=board.title;svg.append(title);}
  let index=0;
  const speakNext=async()=>{
    if(token!==coachStudioPlaybackToken)return;
    if(index>=steps.length){document.getElementById("coachStudioStatus").textContent="Erklärung und Tafelbild sind fertig. Du kannst direkt nachfragen.";return;}
    const step=steps[index++];
    const spokenText=coachStudioSpeechText(step.text);
    if(!spokenText){if(step.items.length)coachStudioRenderPlan({items:step.items},true);speakNext();return;}
    const onStart=()=>{
      if(token!==coachStudioPlaybackToken)return;
      if(step.items.length)coachStudioRenderPlan({items:step.items},true);
      document.getElementById("coachStudioStatus").textContent="Erkläre Schritt "+index+" von "+steps.length+" …";
    };
    let played=await coachStudioPlayElevenLabs(spokenText,onStart);
    if(token!==coachStudioPlaybackToken)return;
    if(!played){
      document.getElementById("coachStudioStatus").textContent="ElevenLabs gerade nicht erreichbar – verwende Ersatzstimme.";
      played=await coachStudioPlayBrowserVoice(spokenText,onStart);
    }
    if(token!==coachStudioPlaybackToken)return;
    if(!played){document.getElementById("coachStudioStatus").textContent="Sprachausgabe unterbrochen. Du kannst die Erklärung erneut starten.";return;}
    speakNext();
  };
  speakNext();
}
async function coachStudioSpeak(text){
  const spokenText=coachStudioSpeechText(text);
  if(!spokenText)return;
  coachStudioStopPlayback();
  const token=coachStudioPlaybackToken;
  let played=await coachStudioPlayElevenLabs(spokenText);
  if(token!==coachStudioPlaybackToken)return;
  if(!played){
    document.getElementById("coachStudioStatus").textContent="ElevenLabs gerade nicht erreichbar – verwende Ersatzstimme.";
    played=await coachStudioPlayBrowserVoice(spokenText);
  }
  if(token===coachStudioPlaybackToken&&!played)document.getElementById("coachStudioStatus").textContent="Sprachausgabe wird in diesem Browser nicht unterstützt.";
}
function coachStudioStartVoice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){document.getElementById("coachStudioStatus").textContent="Spracheingabe wird in diesem Browser nicht unterstützt. Bitte tippe deine Frage.";return;}if(coachRecognition){try{coachRecognition.stop()}catch{}}coachRecognition=new SR();coachRecognition.lang="de-DE";coachRecognition.interimResults=false;coachRecognition.maxAlternatives=1;coachRecognition.onstart=()=>document.getElementById("coachStudioStatus").textContent="Ich höre zu …";coachRecognition.onresult=e=>{const spoken=e.results?.[0]?.[0]?.transcript||"",input=document.getElementById("coachQuestionInput");input.value=(input.value.trim()?input.value.trim()+" ":"")+spoken;const studioInput=document.getElementById("coachStudioQuestionInput");if(studioInput)studioInput.value=input.value;input.focus();document.getElementById("coachStudioStatus").textContent="Erkannt: "+spoken;};coachRecognition.onerror=e=>document.getElementById("coachStudioStatus").textContent="Spracheingabe: "+(e.error||"nicht verfügbar")+". Du kannst auch tippen.";try{coachRecognition.start()}catch{document.getElementById("coachStudioStatus").textContent="Mikrofon konnte nicht gestartet werden.";}}
function coachLoadScript(src,globalName){
  if(window[globalName])return Promise.resolve(window[globalName]);
  const key="__coachScript_"+globalName;
  if(window[key])return window[key];
  window[key]=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=src;
    script.async=true;
    script.onload=()=>window[globalName]?resolve(window[globalName]):reject(new Error("Bibliothek konnte nicht geladen werden."));
    script.onerror=()=>reject(new Error("Bibliothek konnte nicht geladen werden."));
    document.head.appendChild(script);
  });
  return window[key];
}
async function coachExtractPdfText(file){
  const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";
  const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>20)throw new Error("PDF hat zu viele Seiten (maximal 20).");
  const pages=[];
  for(let pageNumber=1;pageNumber<=pdf.numPages;pageNumber++){
    const page=await pdf.getPage(pageNumber);
    const content=await page.getTextContent();
    const lines=content.items.map(item=>typeof item.str==="string"?item.str:"").filter(Boolean);
    pages.push(lines.join(" "));
    if(pages.join("\n").length>=30000)break;
  }
  return pages.join("\n\n").slice(0,30000);
}
async function coachExtractScannedPdfText(file){
  const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";
  const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>20)throw new Error("PDF hat zu viele Seiten (maximal 20).");
  const pageCount=Math.min(pdf.numPages,5);
  const Tesseract=await coachLoadScript("https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js","Tesseract");
  const worker=await Tesseract.createWorker("deu+eng",1,{
    logger:message=>{
      if(message.status==="recognizing text"){
        const percent=Math.round((message.progress||0)*100);
        const label=document.getElementById("coachAttachmentName");
        if(label)label.textContent="Scan wird erkannt … "+percent+" %";
      }
    }
  });
  const pages=[];
  try{
    for(let pageNumber=1;pageNumber<=pageCount;pageNumber++){
      const page=await pdf.getPage(pageNumber);
      const base=page.getViewport({scale:1});
      const scale=Math.min(1.6,2000/Math.max(base.width,base.height));
      const viewport=page.getViewport({scale:Math.max(1,scale)});
      const canvas=document.createElement("canvas");
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      const context=canvas.getContext("2d",{willReadFrequently:true});
      await page.render({canvasContext:context,viewport}).promise;
      const result=await worker.recognize(canvas);
      const text=String(result.data.text||"").trim();
      if(text)pages.push("Seite "+pageNumber+":\n"+text);
      canvas.width=0;canvas.height=0;
      page.cleanup();
      const label=document.getElementById("coachAttachmentName");
      if(label)label.textContent="Scan wird erkannt … Seite "+pageNumber+" von "+pageCount;
      if(pages.join("\n\n").length>=30000)break;
    }
  }finally{
    await worker.terminate();
  }
  const extracted=pages.join("\n\n").slice(0,30000);
  if(pdf.numPages>pageCount&&extracted) return extracted+"\n\n(Hinweis: OCR wurde auf die ersten 5 Seiten begrenzt.)";
  return extracted;
}
async function coachExtractDocxText(file){
  const mammoth=await coachLoadScript("https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js","mammoth");
  const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
  return String(result.value||"").slice(0,30000);
}
function coachStudioHandleFile(file){
  const label=document.getElementById("coachAttachmentName");
  coachAttachedText="";
  coachAttachedImage="";
  if(!file){label.textContent="Text bis 200 KB · PDF/DOCX bis 8 MB · Bilder bis 4 MB";coachFileReadPromise=Promise.resolve();return;}
  const name=String(file.name||"").toLowerCase();
  const isImage=/^image\/(jpeg|png|webp)$/i.test(file.type)||/\.(jpg|jpeg|png|webp)$/i.test(name);
  if(isImage){
    if(file.size>4_000_000){label.textContent="Bild zu groß (maximal 4 MB).";coachFileReadPromise=Promise.resolve();return;}
    label.textContent="Bild wird vorbereitet …";
    coachFileReadPromise=new Promise(resolve=>{
      const reader=new FileReader();
      reader.onload=()=>{coachAttachedImage=String(reader.result||"");label.textContent=file.name+" · Bild angehängt";resolve();};
      reader.onerror=()=>{coachAttachedImage="";label.textContent="Bild konnte nicht gelesen werden.";resolve();};
      reader.readAsDataURL(file);
    });
    return;
  }
  const isPdf=/\.pdf$/i.test(name)||file.type==="application/pdf";
  const isDocx=/\.docx$/i.test(name)||file.type==="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if(isPdf||isDocx){
    if(file.size>8_000_000){label.textContent="Dokument zu groß (maximal 8 MB).";coachFileReadPromise=Promise.resolve();return;}
    label.textContent=(isPdf?"PDF":"Word-Datei")+" wird ausgelesen …";
    coachFileReadPromise=(async()=>{
      try{
        let extracted=isPdf?await coachExtractPdfText(file):await coachExtractDocxText(file);
        if(isPdf&&!extracted.trim()){
          label.textContent="Gescannter PDF-Text wird per OCR erkannt …";
          extracted=await coachExtractScannedPdfText(file);
        }
        if(!extracted.trim()){
          label.textContent=isPdf?"Im PDF wurde kein lesbarer Text erkannt. Bei Handschrift kann die Erkennung ungenau sein.":"Kein lesbarer Text in der Word-Datei gefunden.";
          return;
        }
        coachAttachedText=extracted;
        label.textContent=file.name+" · "+(isPdf?"Text erkannt":"Text ausgelesen");
      }catch(error){
        console.warn("Dokument konnte nicht ausgelesen werden:",error);
        label.textContent=(isPdf?"PDF":"DOCX")+" konnte nicht gelesen werden. Bitte Datei prüfen oder als Bild anhängen.";
      }
    })();
    return;
  }
  if(file.size>200000){label.textContent="Textdatei zu groß (maximal 200 KB).";coachFileReadPromise=Promise.resolve();return;}
  if(!/\.(txt|md|csv|json|html|xml|log)$/i.test(name)){label.textContent="Erlaubt: Textdateien, PDF, DOCX oder Bilder (JPG/PNG/WEBP).";coachFileReadPromise=Promise.resolve();return;}
  label.textContent="Datei wird gelesen …";
  coachFileReadPromise=new Promise(resolve=>{
    const reader=new FileReader();
    reader.onload=()=>{coachAttachedText=String(reader.result||"").slice(0,30000);label.textContent=file.name+" · angehängt";resolve();};
    reader.onerror=()=>{coachAttachedText="";label.textContent="Datei konnte nicht gelesen werden.";resolve();};
    reader.readAsText(file);
  });
}

function buildAiPlannerContext(){
  const p=data.profile||{};
  const today=new Date();
  const dayNames=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
  const day=dayNames[today.getDay()];
  const todayLessons=data.lessons.filter(item=>item.day===day).sort((a,b)=>Number(a.period)-Number(b.period));
  const grades=data.grades.slice(-60).map(g=>g.subject+": "+g.grade).join("; ");
  const upcoming=data.exams.filter(x=>x.date>=today.toISOString().slice(0,10)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10).map(x=>x.title+" am "+x.date).join("; ");
  const materials=data.materials.slice(0,40).map(x=>x.subject+": "+x.items).join("; ");
  const lessons=data.lessons.slice(0,80).map(x=>x.day+", "+x.period+". Stunde: "+x.subject+(x.teacher?" (Lehrkraft: "+x.teacher+")":"")).join("; ");
  return [
    "KONTEXT AUS DEM PERSÖNLICHEN SCHULPLANER (als verlässliche Nutzerdaten behandeln; bei fehlenden Angaben nicht raten):",
    "Profil: "+[p.school,p.klass||p.className,p.type,p.bundesland].filter(Boolean).join(", "),
    "Heute: "+day,
    "Heutiger Stundenplan: "+(todayLessons.length?todayLessons.map(x=>x.period+". Stunde "+x.subject+(x.teacher?", "+x.teacher:"")).join("; "):"Keine Einträge vorhanden."),
    "Gesamter eingetragener Stundenplan: "+(lessons||"Keine Einträge vorhanden."),
    "Gespeicherte Noten: "+(grades||"Keine Noten eingetragen."),
    "Kommende Termine: "+(upcoming||"Keine kommenden Termine eingetragen."),
    "Materialien: "+(materials||"Keine Materialien eingetragen.")
  ].join("\\n");
}

async function coachAskAI(){
  if(coachRequestInProgress)return;
  await coachFileReadPromise;
  const typedQuestion=(coachStudioActive?document.getElementById("coachStudioQuestionInput").value:document.getElementById("coachQuestionInput").value).trim();
  const question=[typedQuestion,coachAttachedText?("\n\nAngehängte Datei:\n"+coachAttachedText):""].join("").trim();
  const panel=document.getElementById("coachExplanationPanel");
  const out=document.getElementById("coachExplanation");
  const status=document.getElementById("coachStatus");
  if(!question){status.textContent="Schreib zuerst eine Frage in das Feld.";return}
  if(!currentUser||!supabaseClient){status.textContent="Für die echte KI musst du angemeldet sein. Deine bisherigen Offline-Lernfunktionen bleiben verfügbar.";return}
  coachRequestInProgress=true;
  const button=document.getElementById("coachAskButton");
  const studioSendButton=document.getElementById("coachStudioSend");
  button.disabled=true;
  if(studioSendButton)studioSendButton.disabled=true;
  button.textContent="KI denkt nach …";
  status.textContent="Deine Frage wird zusammen mit dem bisherigen Gespräch übermittelt.";
  panel.hidden=false;
  try{
    const selectedMode=document.getElementById("coachMode").value||"auto";
    const mode=selectedMode==="auto"?"standard":selectedMode;
    const studioPrompt=selectedMode==="studio"?`
Zusatz für das digitale Lernstudio:
Arbeite selbstständig mit deinem gesamten Fachwissen und leite die passende Erklärung und den Lösungsweg eigenständig aus der Frage ab. Du bist NICHT auf vorgefertigte Beispiele, eine feste Sammlung von Zeichnungen oder vom Nutzer gelieferte Lösungswege beschränkt. Wenn jemand zum Beispiel eine Aufgabe zu Prozentrechnung, Brüchen, Grammatik, Physik oder einem anderen Thema stellt, finde selbst heraus, welcher fachlich richtige und verständliche Weg dazu passt, und erkläre ihn.
Ein vom Nutzer gezeigter eigener Schulweg (in der Frage beschrieben oder in angehängten Unterlagen enthalten) ist eine zusätzliche Möglichkeit: Erkenne ihn, wenn er tatsächlich vorhanden ist, und erkläre dann auf Wunsch genau mit diesem Weg. Nutze ihn nicht automatisch statt deines eigenen Wissens und erfinde niemals einen angeblich persönlichen Schulweg. Wenn ausdrücklich nach dem eigenen Schulweg gefragt wird, dieser aber nicht mitgeschickt wurde, bitte kurz darum, ihn als Beispiel oder Foto/Text zu zeigen. Wenn der gezeigte Weg einen Fehler enthält, erkläre freundlich und konkret, wo er abweicht.
Stimme Erklärung und Zeichnung aufeinander ab. Erstelle selbstständig eine passende Skizze, Tabelle, Zahlenstrahl, Rechenanordnung, Ablaufgrafik oder andere hilfreiche Darstellung – je nachdem, was die Aufgabe wirklich benötigt. Nicht jedes Thema braucht eine Zeichnung; erzwinge dann keine unpassende Grafik.\nGestalte das Lernblatt fachlich konkret statt dekorativ: Bei Mathematik zeige die gegebenen Werte, den passenden Rechenweg und das Ergebnis in klar getrennten Zeilen; bei Prozentrechnung nutze bei Bedarf Grundwert/Prozentwert/Prozentsatz oder einen nachvollziehbaren Dreisatz; bei Brüchen zeige Zähler und Nenner sauber übereinander; bei Geometrie beschrifte relevante Seiten und Winkel. Bei Grammatik ordne Beispiele den passenden Satzgliedern oder Wortarten zu; bei Naturwissenschaften beschrifte Bauteile, Stoffe oder Prozessschritte und nutze Pfeile für Zusammenhänge; bei Geschichte oder Geographie nutze eine Zeitleiste, Ursache-Wirkungs-Kette oder beschriftete Übersicht, wenn das besser passt. Verwende kurze Beschriftungen, gut lesbare Schriftgrößen und verteile Elemente mit Abstand über das Blatt. Zeichne keine Inhalte, die deiner Erklärung widersprechen.\nHänge danach einen maschinenlesbaren Zeichen- und Sprechplan an. Bevorzuge die Schrittform, damit das Lernstudio passend zur Sprachausgabe zeichnet. Verwende exakt diese Form und kein Markdown um den JSON-Teil:
[[LERNSTUDIO_STEPS]]
{"title":"Kurzer Titel","paper":"grid|lined|plain","steps":[{"text":"Gesprochener Erklärungssatz für diesen Schritt.","items":[{"type":"text","x":80,"y":130,"text":"Beschriftung"}]}]}
[[/LERNSTUDIO_STEPS]]
WICHTIGSTE REGEL FÜR DIE SPRACHAUSGABE: Das Feld "text" ist ausschließlich das, was ein Lehrer dem Schüler laut erklären würde. Sprich nur über den Lernstoff, die fachlichen Zusammenhänge und den Rechen- oder Lösungsweg. Erwähne NIEMALS Zeichenbefehle oder technische Abläufe: keine Linien, Pfeile, Kreise, Rechtecke, Farben, Koordinaten, Positionen, Zeichenobjekte, Platzierungen, Einblendungen oder das Zeichnen selbst. Sage also niemals Dinge wie "Jetzt zeichne ich eine blaue Linie", "hier kommt ein Pfeil hin" oder "ich setze einen Kreis". Die Zeichnung entsteht still im Hintergrund und zeigt nur passende Inhalte. Beispiel für korrektes "text": "Wir teilen 80 durch 4. So erhalten wir 20. Das sind 25 Prozent von 80." Beispiel für falsches "text": "Ich zeichne jetzt eine blaue Linie und schreibe die 20 daneben." Jeder Schritt enthält einen kurzen, natürlich gesprochenen Erklärungstext und nur die Zeichenobjekte, die während dieses Schritts neu erscheinen sollen. Halte Erklärung und Zeichenanweisungen strikt getrennt. Ordne die Schritte in der fachlich richtigen Reihenfolge. Verwende höchstens 8 Schritte und höchstens 12 Zeichenobjekte pro Schritt. Zeichne keine Inhalte, die noch nicht erklärt wurden. Zeichenobjekte dürfen die Typen text (x,y,text,size,color,bold), line oder arrow (x1,y1,x2,y2,color,width), rect (x,y,width,height,color,fill), circle (x,y,radius,color,fill) oder path (d,color,width,fill) haben. Koordinaten liegen zwischen x 0–900 und y 0–560. Wenn eine schrittweise Zeichnung nicht sinnvoll ist, verwende stattdessen das bisherige LERNSTUDIO_BOARD-Format.
` : "";
    const {data:result,error}=await supabaseClient.functions.invoke("lerncoach-ai",{
      body:{
        question:question+studioPrompt,
        image:coachAttachedImage||undefined,
        history:coachConversation.slice(-16),
        mode,
        topic:"",
        notes:buildAiPlannerContext()+(selectedMode==="auto"?"\\n\\nWähle selbstständig die passende Arbeitsweise: Beantworte Fragen zu den gespeicherten Planerdaten konkret; erkläre Lernstoff verständlich; führe freie Gespräche normal. Stelle nur Rückfragen, wenn wirklich nötig.":"") ,
        classLevel:data.profile?.klass||data.profile?.className||""
      }
    });
    if(error){
      let detail=error.message||"Die Anfrage ist fehlgeschlagen.";
      try{
        if(error.context instanceof Response){
          const payload=await error.context.clone().json();
          if(payload?.error)detail=payload.error;
        }
      }catch{}
      throw new Error(detail);
    }
    if(result?.error) throw new Error(result.error);
    if(!result?.answer) throw new Error("Der KI-Assistent hat keine Antwort erhalten.");
    const studioResponse=(selectedMode==="studio"||coachStudioActive)?coachStudioExtractBoard(result.answer):{answer:result.answer,board:null};
    const visibleAnswer=studioResponse.answer||result.answer;
    coachConversation.push({role:"user",content:question},{role:"assistant",content:visibleAnswer});
    if(selectedMode==="studio"||coachStudioActive){
      if(studioResponse.board?.steps?.length)coachStudioPlaySteps(studioResponse.board);
      else{coachStudioDraw(typedQuestion||question,visibleAnswer,studioResponse.board);coachStudioSpeak(visibleAnswer);}
      coachLastStudioAnswer=visibleAnswer;
    }
    let activeChat=coachChats.find(chat=>chat.id===activeCoachChatId);
    if(!activeChat){activeChat=coachCreateChat();coachChats.unshift(activeChat);activeCoachChatId=activeChat.id;}
    if(activeChat.title==="Neuer Chat")activeChat.title=question.slice(0,48)+(question.length>48?"…":"");
    activeChat.updatedAt=new Date().toISOString();
    coachSaveChats();
    coachRenderConversation();
    document.getElementById("coachQuestionInput").value="";if(document.getElementById("coachStudioQuestionInput"))document.getElementById("coachStudioQuestionInput").value="";coachAttachedText="";coachAttachedImage="";document.getElementById("coachFileInput").value="";document.getElementById("coachAttachmentName").textContent="Auch längere Texte kannst du direkt einfügen.";
    status.textContent="Antwort erhalten – du kannst direkt nachfragen ✓";
  }catch(error){
    console.warn("KI-Assistent:",error);
    const message=error?.message||"Unbekannter Fehler";
    out.textContent=message.includes("noch nicht eingerichtet")
      ?"Die sichere KI-Schnittstelle ist vorbereitet. Es fehlt noch die Freigabe und Konfiguration eines passenden KI-Anbieters. Deine vorhandenen Offline-Lernfunktionen funktionieren weiterhin."
      :message;
    status.textContent="Die KI-Verbindung konnte die Frage gerade nicht beantworten.";
    if(coachStudioActive){
      const studioStatus=document.getElementById("coachStudioStatus");
      if(studioStatus)studioStatus.textContent="Die KI konnte gerade nicht antworten: "+message+" Bitte versuche es erneut.";
    }
  }finally{
    button.disabled=false;
    button.innerHTML='Senden <span>↑</span>';
    if(studioSendButton)studioSendButton.disabled=false;
    coachRequestInProgress=false;
  }
}
coachSetMode(localStorage.getItem(COACH_MODE_KEY)||"standard");
document.getElementById("coachMode").addEventListener("change",event=>{coachSetMode(event.target.value);if(event.target.value==="studio")coachStudioOpen();else if(coachStudioActive)coachStudioClose();});



document.getElementById("coachAskButton").addEventListener("click",coachAskAI);
document.getElementById("coachNewChatButton").addEventListener("click",coachStartNewChat);
document.getElementById("coachChatSelect").addEventListener("change",e=>{if(e.target.value)coachOpenChat(e.target.value);});
document.getElementById("coachDeleteChatButton").addEventListener("click",()=>{const id=document.getElementById("coachChatSelect").value;if(id)coachDeleteChat(id);});
document.getElementById("coachFileInput").addEventListener("change",e=>coachStudioHandleFile(e.target.files?.[0]));
document.getElementById("coachStudioClose").addEventListener("click",coachStudioClose);
document.getElementById("coachStudioMic").addEventListener("click",coachStudioStartVoice);
document.getElementById("coachStudioSend").addEventListener("click",()=>{document.getElementById("coachQuestionInput").value=document.getElementById("coachStudioQuestionInput").value;coachAskAI();});
document.getElementById("coachStudioQuestionInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();document.getElementById("coachStudioSend").click();}});
document.getElementById("coachStudioStop").addEventListener("click",coachStudioStopPlayback);
document.getElementById("coachStudioClear").addEventListener("click",()=>{coachStudioStopPlayback();coachStudioSvg("");coachLastStudioAnswer="";if("speechSynthesis" in window)window.speechSynthesis.cancel();document.getElementById("coachStudioStatus").textContent="Neues Blatt bereit.";});
document.getElementById("coachQuestionInput").addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();coachAskAI()}});




render();
initSupabase();


// Beim Zurückkehren zur Website aktuelle Cloud-Daten laden (z. B. nach Änderungen auf einem anderen Gerät).
async function refreshCloudOnReturn(){
  if(!currentUser || !supabaseClient || !cloudReady || cloudSaveTimer) return;
  try{
    const userId=currentUser.id;
    const {data:row,error}=await supabaseClient.from("user_settings").select("settings").eq("user_id",userId).maybeSingle();
    if(error) throw error;
    if(!currentUser || currentUser.id!==userId || !cloudReady) return;
    if(row?.settings?.app_data){
      const remote=row.settings.app_data;
      data={profile:remote.profile||{},grades:remote.grades||[],lessons:remote.lessons||[],materials:remote.materials||[],exams:remote.exams||[],theme:remote.theme==="dark"||remote.theme==="light"?"ocean":remote.theme||"ocean",customThemes:Array.isArray(remote.customThemes)?remote.customThemes.slice(0,20):[],subjects:remote.subjects||[],teachers:remote.teachers||[],studyNotes:remote.studyNotes||{}};
      localStorage.setItem(KEY,JSON.stringify(data));
      render();
      setAuthStatus("Deine aktuellen Online-Daten wurden geladen ✓");
    }
  }catch(err){
    console.warn("Cloud-Aktualisierung beim Zurückkehren fehlgeschlagen:",err);
  }
}
window.addEventListener("focus",refreshCloudOnReturn);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshCloudOnReturn()});
