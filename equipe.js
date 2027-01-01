/* ESPOIR Finance - ÉQUIPE Phase 1
   Plusieurs téléphones, 1 activité, 1 caisse.
   Ne touche ni à espoir_v03, ni à IndexedDB, ni à Standard/Pro. */
var EQ=null;
try{EQ=JSON.parse(localStorage.getItem('espoir_equipe'))}catch(e){}
function saveEQ(){try{localStorage.setItem('espoir_equipe',JSON.stringify(EQ))}catch(e){}}
function equipeCard(){
  if(!ok('biz')&&(!EQ||!EQ.token))return'<div class="card"><h2>ÉQUIPE : plusieurs téléphones</h2><p class="mut">Si le propriétaire vous a invité, rejoignez son activité avec le Code Activité et le code d\u2019invitation.</p><button class="b" onclick="equipeJoin()">Rejoindre une activité ÉQUIPE</button></div>';
  if(!EQ||!EQ.token){
    return'<div class="card"><h2>ÉQUIPE : plusieurs téléphones</h2><p class="mut">1 activité, 1 caisse, plusieurs téléphones. Le propriétaire crée l\u2019activité ÉQUIPE, puis invite le gérant, le caissier et les vendeurs.</p><button class="b" onclick="equipeCreate()">Créer mon activité ÉQUIPE</button><button class="b" onclick="equipeJoin()">Rejoindre une activité ÉQUIPE</button></div>';
  }
  return'<div class="card"><h2>ÉQUIPE active</h2><div class="mut">Activité : <b>'+esc(EQ.nom||'')+'</b><br>Code Activité : <b style="font-family:monospace">'+esc(EQ.code_activite||'')+'</b><br>Connecté : '+esc(EQ.membre||'')+' ('+(RL[EQ.role]||EQ.role)+')<br>Dernière synchronisation : '+(EQ.lastSync?new Date(EQ.lastSync).toLocaleString('fr-FR'):'jamais')+'</div>'+(EQ.role==='prop'?'<button class="b" onclick="equipeInvite()">Inviter un membre</button>':'')+'<button class="b" onclick="equipePush()">Envoyer mes données à l\u2019équipe</button><button class="b" onclick="equipePull()">Recevoir les données de l\u2019équipe</button><button class="b" style="background:var(--red);color:#fff" onclick="equipeQuit()">Quitter ÉQUIPE sur ce téléphone</button></div>';
}
function equipeCreate(){
  ask('Créer ÉQUIPE',[{l:'Votre PIN de propriétaire ÉQUIPE (4 à 6 chiffres)',t:'password'}],function(v){
    if(!/^\d{4,6}$/.test(v[0]))return toast('PIN : 4 à 6 chiffres');
    toast('Création en cours…');
    sb('equipe_create',{p_nom:S.biz.nom,p_type:S.biz.type,p_proprietaire:S.biz.resp||CU.nom,p_telephone:S.biz.tel||'',p_pin:v[0]}).then(function(r){
      EQ=r;EQ.lastSync=0;saveEQ();
      aud('ÉQUIPE créée',EQ.code_activite);save();R();
      yes('ÉQUIPE créée','Votre Code Activité est : '+EQ.code_activite+'. Notez-le. Il servira aux autres téléphones pour rejoindre votre activité.',function(){},'Compris');
    }).catch(function(e){toast('Échec : '+((e&&e.message)?e.message:e))});
  },'Utilisez le même nom d\u2019activité que dans l\u2019application.','Créer');
}
function equipeJoin(){
  ask('Rejoindre ÉQUIPE',[{l:'Code Activité (EF-…)'},{l:'Code d\u2019invitation (INV-…)'},{l:'Votre PIN personnel (4 à 6 chiffres)',t:'password'}],function(v){
    if(!/^\d{4,6}$/.test(v[2]))return toast('PIN : 4 à 6 chiffres');
    toast('Connexion en cours…');
    sb('equipe_join',{p_code_activite:v[0],p_code_invitation:v[1],p_pin:v[2]}).then(function(r){
      EQ=r;EQ.lastSync=0;saveEQ();
      aud('ÉQUIPE rejointe',EQ.code_activite+' • '+EQ.membre);save();R();
      yes('Bienvenue dans l\u2019équipe','Vous êtes connecté à '+EQ.nom+' comme '+(RL[EQ.role]||EQ.role)+'. Appuyez maintenant sur « Recevoir les données de l\u2019équipe ».',function(){},'Compris');
    },function(){toast('Code Activité ou invitation invalide')});
  },'Le propriétaire doit d\u2019abord vous créer une invitation.','Rejoindre');
}
function equipeInvite(){
  ask('Inviter un membre',[{l:'Nom du membre'},{l:'Rôle',o:['Gérant','Caissier','Vendeur']}],function(v){
    var n=v[0].trim();if(!n)return toast('Entrez le nom du membre');
    sb('equipe_invite',{p_token:EQ.token,p_nom:n,p_role:LR[v[1]]}).then(function(r){
      aud('Invitation ÉQUIPE',n+' ('+v[1]+')');save();
      var txt='Bonjour '+n+', vous êtes invité dans ESPOIR Finance ÉQUIPE.\nActivité : '+EQ.nom+'\nCode Activité : '+EQ.code_activite+'\nCode d\u2019invitation : '+r.code_invitation+'\nRôle : '+v[1]+'\nOuvrez ESPOIR Finance, allez dans Plus, puis « Rejoindre une activité ÉQUIPE ».';
      yes('Invitation créée','Code d\u2019invitation : '+r.code_invitation+'. Envoyez-le au membre par WhatsApp. Il est valable 7 jours et utilisable une seule fois.',function(){shareT(txt)},'Envoyer par WhatsApp');
    },function(){toast('Échec : vérifiez la connexion Internet')});
  },'Chaque membre aura son propre PIN.','Créer l\u2019invitation');
}
function equipePush(){
  if(!EQ||!EQ.token)return toast('ÉQUIPE non activée');
  toast('Envoi en cours…');
  var ev='snap-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
  sb('equipe_push',{p_token:EQ.token,p_event_id:ev,p_type:'snapshot',p_payload:{t:Date.now(),membre:EQ.membre,data:S}}).then(function(){
    EQ.lastSync=Date.now();saveEQ();aud('ÉQUIPE : données envoyées','');save();toast('Données envoyées à l\u2019équipe');R();
  },function(){toast('Échec : vérifiez la connexion Internet')});
}
function equipePull(){
  if(!EQ||!EQ.token)return toast('ÉQUIPE non activée');
  toast('Réception en cours…');
  sb('equipe_pull',{p_token:EQ.token,p_after:0}).then(function(rows){
    var snaps=(rows||[]).filter(function(x){return x.type==='snapshot'&&x.payload&&x.payload.data});
    if(!snaps.length)return toast('Aucune donnée envoyée par l\u2019équipe pour le moment');
    var last=snaps[snaps.length-1],o=last.payload.data;
    if(!o.p||!o.v||!o.mv||!o.acc)return toast('Données reçues invalides');
    yes('Recevoir les données ÉQUIPE','Données envoyées par '+(last.payload.membre||'un membre')+' le '+new Date(last.payload.t||last.created_at).toLocaleString('fr-FR')+'. Elles remplaceront les données de ce téléphone. Continuer ?',function(){
      S=o;norm();CU=null;LOADED=true;EQ.lastSync=Date.now();saveEQ();save();
      toast('Données ÉQUIPE reçues : connectez-vous avec votre PIN');R();
    },'Recevoir');
  },function(){toast('Échec : vérifiez la connexion Internet')});
}
function equipeQuit(){
  yes('Quitter ÉQUIPE','Ce téléphone ne sera plus relié à l\u2019activité ÉQUIPE. Les données déjà présentes sur ce téléphone restent.',function(){
    EQ=null;try{localStorage.removeItem('espoir_equipe')}catch(e){}
    aud('ÉQUIPE quittée','');save();toast('ÉQUIPE désactivée sur ce téléphone');R();
  },'Quitter');
}
/* Afficher la carte ÉQUIPE en haut de l'écran Plus, sans modifier vPlus */
var _vPlusOrig=vPlus;
vPlus=function(){return equipeCard()+_vPlusOrig()};
/* Adapter le filtre des rôles : la carte ÉQUIPE est maintenant la première */
var _roleFilterOrig=roleFilter;
roleFilter=function(){
  var A=$('app'),a=A.children,i;
  if(!ok('adm')){
    [].forEach.call(A.querySelectorAll('button[onclick^="annule"]'),function(x){x.style.display='none'});
    if(tab==='more')for(i=0;i<a.length;i++)if(i===1||i>3)a[i].style.display='none';
  }
  if(!ok('biz'))[].forEach.call(A.querySelectorAll('button[onclick*="biz"]'),function(x){x.style.display='none'});
  if(DEMO&&tab==='more')for(i=6;i<a.length;i++)a[i].style.display='none';
  if(!ok('stk')&&tab==='stock'){a[0].style.display='none';a[1].style.display='none';[].forEach.call(A.querySelectorAll('button'),function(x){x.style.display='none'})}
};
