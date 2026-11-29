(function(){
  var COINS=[50,100,200,500,1000];
  var state={coins:{},weeks:[],gastos:[],pig:{meta:0,movs:[]}};
  COINS.forEach(function(c){state.coins[c]=0;});
  var fmt=new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0});
  var $=function(id){return document.getElementById(id)};
  var money=function(n){return fmt.format(n||0)};
  var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var today=new Date().toISOString().slice(0,10);
  $("w-fecha").value=today;$("g-fecha").value=today;$("p-fecha").value=today;

  var LS="mi-alcancia-v1", docRef=null, timer=null;
  function normalize(s){
    if(!s||typeof s!=="object")return;
    COINS.forEach(function(c){var v=s.coins&&Number(s.coins[c]);state.coins[c]=v>0?Math.floor(v):0;});
    state.weeks=Array.isArray(s.weeks)?s.weeks.filter(function(w){return w&&typeof w==="object"}):[];
    state.gastos=Array.isArray(s.gastos)?s.gastos.filter(function(g){return g&&typeof g==="object"}):[];
    var p=s.pig&&typeof s.pig==="object"?s.pig:{};
    state.pig.meta=Number(p.meta)>0?Math.floor(Number(p.meta)):0;
    state.pig.movs=Array.isArray(p.movs)?p.movs.filter(function(m){return m&&typeof m==="object"}):[];
  }
  function save(){
    clearTimeout(timer);
    timer=setTimeout(function(){
      var json=JSON.stringify(state);
      try{localStorage.setItem(LS,json);}catch(e){}
      if(docRef){docRef.set({json:json}).catch(function(){});}
    },400);
  }
  try{var raw=localStorage.getItem(LS);if(raw)normalize(JSON.parse(raw));}catch(e){}

  function sum(arr,k){return arr.reduce(function(a,x){return a+(Number(x[k])||0)},0)}
  function totals(){
    var al=COINS.reduce(function(a,c){return a+c*state.coins[c]},0);
    var ga=sum(state.weeks,"gan"),ex=sum(state.weeks,"exc"),gs=sum(state.gastos,"val");
    $("al-total").textContent=money(al);
    $("s-al").textContent=money(al);$("s-ga").textContent=money(ga);
    $("s-ex").textContent=money(ex);$("s-gs").textContent=gs?"-"+money(gs):money(0);
    var pi=Math.max(0,pigBal());
    $("s-pi").textContent=money(pi);
    $("total").textContent=money(al+ga+ex+pi-gs);
  }
  function renderCoins(){
    var h="";
    COINS.forEach(function(c){
      h+='<div class="coin"><b>'+money(c)+'</b><input type="number" inputmode="numeric" min="0" data-c="'+c+'" value="'+(state.coins[c]||"")+'" placeholder="0" aria-label="Cantidad de monedas de '+c+'"><span class="sub" id="sub'+c+'">'+money(c*state.coins[c])+'</span></div>';
    });
    $("coins").innerHTML=h;
    $("coins").querySelectorAll("input").forEach(function(i){
      i.addEventListener("input",function(){
        var c=i.getAttribute("data-c"),v=Math.floor(Number(i.value));
        state.coins[c]=v>0?v:0;
        $("sub"+c).textContent=money(c*state.coins[c]);
        totals();save();
      });
    });
  }
  function fdate(d){if(!d)return "Sin fecha";var p=String(d).split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:esc(d)}
  function renderWeeks(){
    var h="";
    state.weeks.slice().sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha))});
    state.weeks.forEach(function(w,i){
      h+='<div class="row"><div class="l"><div>Semana del '+fdate(w.fecha)+'</div><div>Ganancia '+money(w.gan)+(w.exc?' · Excedente '+money(w.exc):'')+'</div></div><div class="r pos">+'+money((Number(w.gan)||0)+(Number(w.exc)||0))+'</div><button class="del" data-i="'+i+'" aria-label="Borrar">✕</button></div>';
    });
    $("w-list").innerHTML=h||'<div class="empty">Aún no has agregado semanas.</div>';
    $("w-list").querySelectorAll(".del").forEach(function(b){b.onclick=function(){state.weeks.splice(Number(b.getAttribute("data-i")),1);renderWeeks();totals();save();};});
  }
  function renderGastos(){
    var h="";
    state.gastos.forEach(function(g,i){
      h+='<div class="row"><div class="l"><div>'+esc(g.con||"Gasto")+'</div><div>'+fdate(g.fecha)+'</div></div><div class="r neg">-'+money(g.val)+'</div><button class="del" data-i="'+i+'" aria-label="Borrar">✕</button></div>';
    });
    $("g-list").innerHTML=h||'<div class="empty">Aún no has agregado gastos.</div>';
    $("g-list").querySelectorAll(".del").forEach(function(b){b.onclick=function(){state.gastos.splice(Number(b.getAttribute("data-i")),1);renderGastos();totals();save();};});
  }
  function pigBal(){return state.pig.movs.reduce(function(a,m){return a+(Number(m.val)||0)},0)}
  function pigMsg(t){$("p-msg").textContent=t||""}
  function renderPig(){
    var bal=Math.max(0,pigBal()),meta=state.pig.meta,lvl=0,txt;
    if(meta>0){
      lvl=Math.min(1,bal/meta);
      txt=bal>=meta?"¡Meta cumplida! 🎉":Math.floor(lvl*100)+"% de "+money(meta)+" · faltan "+money(meta-bal);
    }else{lvl=bal>0?0.25:0;txt="Pon una meta para ver cómo se llena";}
    $("p-bal").textContent=money(bal);
    $("p-pct").textContent=txt;
    $("p-fill").style.transform="translateY(-"+(lvl*120)+"px)";
    if(document.activeElement!==$("p-meta"))$("p-meta").value=meta||"";
    var h="";
    state.pig.movs.forEach(function(m,i){
      var v=Number(m.val)||0;
      h+='<div class="row"><div class="l"><div>'+esc(m.con||(v>=0?"Depósito":"Retiro"))+'</div><div>'+fdate(m.fecha)+'</div></div><div class="r '+(v>=0?"pos":"neg")+'">'+(v>=0?"+":"-")+money(Math.abs(v))+'</div><button class="del" data-i="'+i+'" aria-label="Borrar">✕</button></div>';
    });
    $("p-list").innerHTML=h||'<div class="empty">El marranito está vacío.</div>';
    $("p-list").querySelectorAll(".del").forEach(function(b){b.onclick=function(){
      var i=Number(b.getAttribute("data-i")),v=Number(state.pig.movs[i].val)||0;
      if(pigBal()-v<0){pigMsg("No se puede borrar: el marranito quedaría en negativo.");return;}
      state.pig.movs.splice(i,1);pigMsg("");renderPig();totals();save();
    };});
  }
  function animatePig(){
    var pig=$("pig"),coin=$("p-coin");
    pig.classList.remove("wiggle");coin.classList.remove("go");
    void coin.getBoundingClientRect();
    coin.classList.add("go");
    setTimeout(function(){pig.classList.add("wiggle");},650);
    setTimeout(function(){pig.classList.remove("wiggle");coin.classList.remove("go");},1400);
  }
  function pigMove(sign){
    var v=Math.floor(Number($("p-val").value))||0;
    if(v<=0){pigMsg("Escribe un valor mayor a 0.");$("p-val").focus();return;}
    if(sign<0&&v>pigBal()){pigMsg("Solo tienes "+money(pigBal())+" en el marranito.");return;}
    state.pig.movs.unshift({fecha:$("p-fecha").value,val:sign*v,con:$("p-con").value.trim()});
    $("p-val").value="";$("p-con").value="";
    pigMsg(sign>0?"Metiste "+money(v)+" al marranito 🐷":"Sacaste "+money(v)+" del marranito.");
    renderPig();totals();save();
    if(sign>0)animatePig();
  }
  $("p-dep").onclick=function(){pigMove(1)};
  $("p-ret").onclick=function(){pigMove(-1)};
  $("p-meta").addEventListener("input",function(){
    var v=Math.floor(Number($("p-meta").value));
    state.pig.meta=v>0?v:0;
    renderPig();save();
  });
  $("w-add").onclick=function(){
    var g=Number($("w-gan").value)||0,e=Number($("w-exc").value)||0;
    if(g<=0&&e<=0){$("w-gan").focus();return;}
    state.weeks.unshift({fecha:$("w-fecha").value,gan:g,exc:e});
    $("w-gan").value="";$("w-exc").value="";
    renderWeeks();totals();save();
  };
  $("g-add").onclick=function(){
    var v=Number($("g-val").value)||0;
    if(v<=0){$("g-val").focus();return;}
    state.gastos.unshift({fecha:$("g-fecha").value,con:$("g-con").value.trim(),val:v});
    $("g-val").value="";$("g-con").value="";
    renderGastos();totals();save();
  };
  document.querySelectorAll(".tabs button").forEach(function(b){
    b.onclick=function(){
      document.querySelectorAll(".tabs button").forEach(function(x){x.setAttribute("aria-selected",x===b?"true":"false")});
      ["al","se","pi","ga"].forEach(function(id){$(id).hidden=(id!==b.getAttribute("data-t"))});
    };
  });
  function renderAll(){renderCoins();renderWeeks();renderGastos();renderPig();totals();}
  renderAll();

  // Guardado privado en la cuenta (si está disponible); si no, queda en este navegador.
  (function(){
    if(!(window.claude&&claude.use))return;
    Promise.all([claude.use("db"),claude.use("user")]).then(function(r){
      var db=r[0],user=r[1];
      if(!db||!user)return null;
      return user.id().then(function(id){
        if(!id)return null;
        docRef=db.collection("data/users/"+id).doc("alcancia");
        return docRef.get().then(function(snap){
          if(snap.exists){
            var d=snap.data();
            try{normalize(JSON.parse(d.json));renderAll();}catch(e){}
          }else{save();}
          $("foot").textContent="Tus datos se guardan solos en tu cuenta.";
        });
      });
    }).catch(function(){});
  })();
})();