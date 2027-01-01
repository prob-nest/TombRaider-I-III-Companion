'use strict';
/* Localized text only; automatic WebView locale, with a persistent override. */
(function(root){
 const en={
  'Capitolo attivo':'Active chapter','Attesa partita':'Waiting for gameplay','Pannello':'Panel','Stato di Lara':'Lara’s status',
  'Stato':'Status','Statistiche':'Statistics','Salute':'Health','Ossigeno':'Oxygen','Inventario':'Inventory','Statistiche livello':'Level statistics',
  'Piccolo':'Small','Grande':'Large','Munizioni':'Ammo','Oggetti raccolti':'Items collected','Segreti scoperti':'Secrets found','Nemici eliminati':'Kills','Tempo di gioco':'Play time',
  'Diagnostica':'Diagnostics','Verifica di nuovo i file':'Verify files again','Lingua':'Language',
  'Modalità menu/partita: rilevamento sperimentale; i valori vengono nascosti in caso di incertezza.':'Menu/gameplay detection is experimental; values are hidden when uncertain.',
  'Medikit TR I–III e razzi TR II/III: lettura dinamica dell’inventario. — indica una lettura non valida.':'TR I–III medipacks and TR II/III flares: live inventory readout. — means unavailable.',
  '1.0.0 · Sola lettura · Prob Nest':'1.0.0 · Read-only · Prob Nest',
  'Attendo il gioco…':'Waiting for the game…','Attendo il capitolo attivo…':'Waiting for the active chapter…',
  'Verifica versione in corso…':'Checking game version…','In attesa di dati.':'Waiting for data.',
  'Sfondo: in attesa del capitolo.':'Background: waiting for chapter.','Modelli: in attesa del capitolo.':'Models: waiting for chapter.',
  'Pistole':'Pistols','Magnum':'Magnums','Uzi':'Uzis','Fucile a pompa':'Shotgun','Pistole automatiche':'Automatic Pistols',
  'Lanciagranate':'Grenade Launcher','Fucile subacqueo':'Harpoon Gun','Razzo segnalatore':'Flare','Lanciarazzi':'Rocket Launcher',
  'Riposta':'Holstered','Estrazione':'Drawing','Riponendo':'Holstering','Estratta':'Drawn','In uso':'In use','Accensione':'Lighting',
  'Non identificata':'Unknown','Stato non identificato':'Unknown state','Disponibili':'Available','Munizioni di riserva':'Reserve ammo','Munizioni totali':'Total ammo',
  'AUTOMATICO':'AUTOMATIC','Controllo dei file di gioco…':'Checking game files…','Versione non verificata: apri Diagnostica.':'Game version not verified: open Diagnostics.',
  'Entra in gioco per visualizzare il companion':'Start playing to view the companion','Rilevamento della partita in corso…':'Detecting gameplay…',
  'Alcuni valori non sono disponibili.':'Some values are unavailable.','Porta occupata':'Port in use','Collegato · attendo dati':'Connected · waiting for data',
  'PID {0} · pacchetto {1} · ID {2} · puntatori {3} · scena {4} / flag {5} / modo {6} / livello {7} · salute {8} · ossigeno {9} · inventario {10} · statistiche {11}':'PID {0} · packet {1} · ID {2} · pointers {3} · scene {4} / flag {5} / mode {6} / level {7} · health {8} · air {9} · inventory {10} · statistics {11}',
  'Verifica SHA-256: {0}':'SHA-256 check: {0}','Build diversa: {0}':'Different build: {0}','Build Steam verificata (4/4 file).':'Steam build verified (4/4 files).',
  'Verifica fallita: {0}':'Verification failed: {0}','Bridge DroidDeck non disponibile.':'DroidDeck bridge unavailable.',
  'Caricamento sfondo originale…':'Loading original background…','Sfondo locale: {0}':'Local background: {0}','Sfondo non disponibile: {0}':'Background unavailable: {0}',
  'Modelli locali: {0}':'Local models: {0}','weapon':'weapon','small':'small','large':'large','non disponibile ({0})':'unavailable ({0})',
  'DDS non valido':'Invalid DDS','Header DDS non supportato':'Unsupported DDS header','Formato DDS non BC7':'DDS format is not BC7','Dimensione DDS non supportata':'Unsupported DDS size',
  'Decoder non trovato':'Decoder not found','Decodifica DDS fallita':'DDS decoding failed','Sfondo non trovato':'Background not found','Canvas non disponibile':'Canvas unavailable',
  'File non disponibile':'File unavailable','Modello non disponibile':'Model unavailable','Orientamento non valido':'Invalid orientation','Texture non valida':'Invalid texture','Modello inventario troppo grande':'Inventory model too large','Modello non visibile':'Model not visible',
  'Dimensione TRM non valida':'Invalid TRM size','Formato TRM non supportato':'Unsupported TRM format','TRM troncato':'Truncated TRM','Shader TRM non supportati':'Unsupported TRM shaders',
  'Per ora supportato un solo materiale':'Only one material is currently supported','Animazioni TRM non supportate':'Unsupported TRM animations','Mesh TRM non valida':'Invalid TRM mesh',
  'Indice mesh fuori intervallo':'Mesh index out of range','Formato mesh TRM non riconosciuto':'Unrecognized TRM mesh format','Coordinata mesh non valida':'Invalid mesh coordinate','Materiale mesh non supportato':'Unsupported mesh material','Mesh degenere':'Degenerate mesh',
  'Lingua: automatica ({0}). Tocca per scegliere.':'Language: automatic ({0}). Tap to select.',
  'Lingua: {0}. Tocca per cambiare.':'Language: {0}. Tap to change.',
  'Italiano':'Italian','Inglese':'English'
 };
 const it={weapon:'arma',small:'piccolo',large:'grande'};
 const key='prob-nest-tr-hud-language';
 const listeners=new Set();
 const accepted=['auto','it','en'];
 let mode='auto';
 try{const saved=root.localStorage.getItem(key);if(accepted.includes(saved))mode=saved;}catch(e){}
 function detected(){const nav=root.navigator||{};return /^it(?:[-_]|$)/i.test(nav.language||((nav.languages||[])[0])||'')?'it':'en';}
 function lang(){return mode==='auto'?detected():mode;}
 function t(text,...args){
  const dict=lang()==='it'?it:en;
  const out=Object.prototype.hasOwnProperty.call(dict,text)?dict[text]:text;
  return String(out).replace(/\{(\d+)\}/g,(_,i)=>String(args[Number(i)]??''));
 }
 function apply(){
  if(!root.document&&!globalThis.document)return;
  const doc=root.document||globalThis.document;
  if(doc.documentElement)doc.documentElement.lang=lang();
  if(doc.querySelectorAll)for(const attr of ['data-i18n','data-i18n-aria']){
   for(const node of doc.querySelectorAll('['+attr+']')){
    const value=t(node.getAttribute(attr));
    if(attr==='data-i18n')node.textContent=value;else node.setAttribute('aria-label',value);
   }
  }
  const btn=doc.getElementById('language');
  if(btn){
   btn.textContent=mode==='auto'?'AUTO · '+lang().toUpperCase():mode.toUpperCase();
   const label=t(mode==='auto'?'Lingua: automatica ({0}). Tocca per scegliere.':'Lingua: {0}. Tocca per cambiare.',t(lang()==='it'?'Italiano':'Inglese'));
   btn.setAttribute('aria-label',label);btn.setAttribute('title',label);
  }
 }
 function setMode(next){
  if(!accepted.includes(next)||next===mode)return;
  mode=next;
  try{if(mode==='auto')root.localStorage.removeItem(key);else root.localStorage.setItem(key,mode);}catch(e){}
  apply();for(const fn of listeners)fn();
 }
 root.probNestI18n={t,apply,setMode,get mode(){return mode;},get locale(){return lang()==='it'?'it-IT':'en-US';},onChange(fn){listeners.add(fn);},cycle(){const auto=detected(),order=['auto',auto==='it'?'en':'it',auto];setMode(order[(order.indexOf(mode)+1)%order.length]);}};
})(window);
