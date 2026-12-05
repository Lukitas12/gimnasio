/* ---------- app "Gimnasio" sin señal: le manda la rutina y trae lo que se anotó allá (planilla Reloj Lukitas) ---------- */
let offBusy=false;
async function syncOffline(){if(offBusy||!db||!mcp||!G.sesOk||!G.diaOk)return;offBusy=true;
 try{const mes=HOY.slice(0,7);const mk=G.rutinas[mes]?mes:gMeses().filter(m=>m<=mes).pop();const r=mk&&G.rutinas[mk];
  if(r){const ult={};const ord=gSesOrd();
   r.sesiones.forEach(s=>s.ejercicios.forEach(x=>{const k=gkey(x);if(ult[k]!==undefined)return;ult[k]=null;
    for(let i=ord.length-1;i>=0;i--){const b=Object.values(ord[i].series||{}).find(z=>z.key===k);if(!b)continue;
     const es=(b.entries||[]).filter(e=>gnum(e.kg)!=null&&gnum(e.reps)>0);if(es.length){const top=es.reduce((a,e)=>gnum(e.kg)>gnum(a.kg)?e:a,es[0]);ult[k]={kg:gnum(top.kg),reps:gnum(top.reps),fecha:ord[i].fecha};break}
     const rs=(b.entries||[]).filter(e=>gnum(e.reps)>0);if(rs.length){ult[k]={reps:Math.max(...rs.map(e=>gnum(e.reps))),fecha:ord[i].fecha};break}}}));
   const ok=gSesOk().filter(s=>s.mes===mk).pop();const prox=ok?((ok.sesion||0)+1)%r.sesiones.length:0;
   const ses={};Object.values(G.ses).filter(s=>s.fecha===HOY).forEach(s=>{const c=JSON.parse(JSON.stringify(s));delete c.id;ses[s.id]=c});
   const dh=G.dia[HOY]||{};
   const data={mes:mk,rutina:{sesiones:r.sesiones},ult,proxima:prox,ses,hoyDia:{fecha:HOY,ml:gMl(dh),creatina:!!dh.creatina}};
   const js=JSON.stringify(data);let prev='';try{prev=localStorage.getItem('lk_offw')||''}catch(x){}
   if(js!==prev){const full=JSON.stringify({act:Date.now(),...data});const cells=[];for(let i=0;i<full.length;i+=45000)cells.push("'"+full.slice(i,i+45000));while(cells.length<10)cells.push('');
    await mcp.callTool(SHEETS,'update_values',{spreadsheetId:RELOJ_SHEET,range:'Offline!A1:J1',values:[cells]});try{localStorage.setItem('lk_offw',js)}catch(x){}}}
  const rows=gFilas(await sheetVals(RELOJ_SHEET,"'Sesiones offline'!A1:C1000"));
  let done={};try{done=JSON.parse(localStorage.getItem('lk_offok')||'{}')||{}}catch(x){}
  for(const row of rows){const id=String(row.id||''),ts=+row.ts||0;if(!id||!ts||done[id]===ts)continue;let o;try{o=JSON.parse(row.json)}catch(x){done[id]=ts;continue}
   if(id.startsWith('dia_')){const f=id.slice(4);const d=JSON.parse(JSON.stringify(G.dia[f]||{}));d.agua=d.agua||[];const antes=JSON.stringify(d);
    const del=o.del||[];d.agua=d.agua.filter(x=>!x.o||!del.includes(x.o));(o.agua||[]).forEach(a=>{if(!d.agua.some(x=>x.o===a.o))d.agua.push(a)});
    if(o.creatina&&!d.creatina){d.creatina=true;d.creatinaH=o.creatinaH||'';d.creatinaG=CREA_G;delete d.creaNo}
    if(JSON.stringify(d)!==antes)await gDiaSave(f,d);done[id]=ts;continue}
   if(G.dirty[id])continue;const cur=G.ses[id];if(cur&&(cur.actualizado||0)>=ts){done[id]=ts;continue}
   const d=cur?JSON.parse(JSON.stringify(cur)):{fecha:o.fecha,mes:o.mes,sesion:o.sesion||0,series:{},reloj:{},nota:''};delete d.id;d.series=d.series||{};d.reloj=d.reloj||{};
   Object.entries(o.series||{}).forEach(([b,rc])=>{if(rc&&((rc.entries||[]).some(e=>gnum(e.kg)!=null||gnum(e.reps)!=null)||rc.done))d.series[b]=rc});
   if(o.obj&&!d.obj)d.obj=o.obj;if(o.crono&&!d.crono)d.crono=o.crono;if(o.nota&&!d.nota)d.nota=o.nota;
   if(o.terminada&&!d.terminada){d.terminada=true;d.terminadaEl=o.terminadaEl||ts}
   const w=o.reloj||{};if(w.rpe!=null&&d.reloj.rpe==null)d.reloj.rpe=w.rpe;if(w.app&&d.reloj.min==null){d.reloj.min=w.min;d.reloj.hora=w.hora;d.reloj.app=true}
   d.actualizado=ts;G.ses[id]={id,...d};await db.collection('gym_sesiones').doc(id).set(d);done[id]=ts}
  try{localStorage.setItem('lk_offok',JSON.stringify(done))}catch(x){}
 }catch(x){}finally{offBusy=false}}
