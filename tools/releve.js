/* Relevé de prix : à exécuter dans un onglet ouvert sur la boutique. RELEVE(mode, liste) ; résultat dans window.R, texte compact avec SORTIE(). */
window.RELEVE=async(MODE,T)=>{
 window.TT=T; window.R={mode:MODE,done:0,res:{},err:[],vide:0};
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const nap=ms=>new Promise(r=>setTimeout(r,ms)), z=s=>String(s||'').replace(/^0+/,'').toLowerCase();
 const sugg=async q=>{for(let t=0;t<3;t++){const r=await fetch('/search/suggest.json?q='+encodeURIComponent(q)+'&resources[type]=product&resources[limit]=10');if(r.ok)return (await r.json()).resources.results.products||[];await nap(4000);}throw Error('recherche refusée');};
 const lignes=h=>h.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,'\n').split('\n').map(s=>s.trim()).filter(Boolean);
 let VN={},cache={}; const A='https://api.snapcaster.ca';
 if(MODE==='sc'){const V=await (await fetch(A+'/api/v1/vendor/vendors?is_active=true')).json();(V.data||[]).forEach(v=>{VN[v.slug]=v.name.trim();});}
 for(const c of T){ let hit=null; try{
  const nN=norm(c.n), pad=c.num.padStart(4,'0'), sN=norm(c.sn);
  const isVar=c.bc==='borderless'||(c.fe||[]).some(x=>['showcase','extendedart','etched','inverted'].includes(x))||c.fa;
  if(MODE==='sc'){ hit={};
   for(let p=1;p<=6;p++){ const j=await (await fetch(A+'/api/v1/catalog/search?region=ca&mode=singles&tcg=mtg&keyword='+encodeURIComponent(c.n)+'&sortBy=price-asc&maxResultsPerPage=100&pageNumber='+p)).json(); const rs=(j.data&&j.data.results)||[];
    for(const r of rs){ const ok=r.tcgplayer_product_id?r.tcgplayer_product_id==c.tcg:(String(r.set_abbreviation||'').toUpperCase()==c.set&&z(r.collector_number)==z(c.num)); if(!ok) continue;
     const pr=String(r.printing||''), foil=/foil/i.test(pr)&&!/non/i.test(pr); if(foil!==!!c.f) continue;
     if(r.condition&&!/^(NM|Near)/i.test(r.condition)) continue; if(r.language&&!/^(EN|English)$/i.test(r.language)) continue;
     const v=VN[r.vendor]||r.vendor; if(!(v in hit)||r.price<hit[v]) hit[v]=r.price; }
    if(rs.length<100) break; }
  } else if(MODE==='imaginaire'){
   const L=cache[c.n]||(cache[c.n]=lignes(await (await fetch('/en/magic/advanced-search/results.html?q='+encodeURIComponent(c.n))).text())), code=(c.set+c.num+(c.f?'F':'')).toUpperCase(), i=L.findIndex(l=>l.toUpperCase()===code);
   if(i>=0){ let a=null; for(let j=i+1;j<Math.min(L.length,i+12);j++){ const l=L[j]; if(/out of stock|rupture/i.test(l)) a=false; if(l.toUpperCase()===code+'NM') a=true; const m=l.match(/^(\d+[.,]\d\d)/); if(m){ hit={p:+m[1].replace(',','.'),a:!!a}; break; } } }
  } else if(MODE==='ck'){
   let items=[]; for(let t=0;t<3;t++){ const r=await fetch('/catalog/search?search=header&filter%5Btab%5D='+(c.f?'mtg_foil':'mtg_card')+'&filter%5Bname%5D='+encodeURIComponent(c.n)); items=[...new DOMParser().parseFromString(await r.text(),'text/html').querySelectorAll('.productItemWrapper')]; if(r.ok&&items.length) break; await nap(2500); }
   if(!items.length) R.vide++; const w=sN.split(' ').filter(x=>x.length>2)[0]||sN;
   for(const it of items){ const t=it.textContent.replace(/\s+/g,' '), m=t.match(/Collector #:\s*(\S+)/); if(!m||z(m[1])!==z(c.num)||!norm(t).includes(w)) continue;
    const nm=it.querySelector('.itemAddToCart'); if(!nm) continue; const nt=nm.textContent.replace(/\s+/g,' '), pm=nt.match(/\$(\d+(?:,\d{3})*\.\d\d)/); if(!pm) continue;
    hit={p:+pm[1].replace(/,/g,''),a:/available/i.test(nt)&&!/out of stock/i.test(nt)}; break; }
   await nap(700);
  } else {
   for(const q of (MODE==='401'||MODE==='wt'?[c.n+' '+c.set,c.n]:[c.n+' '+c.sn,c.n])){
    const ps=(await sugg(q)).filter(p=>norm(p.title).startsWith(nN)); let cand;
    if(MODE==='f2f') cand=ps.filter(p=>p.title.includes('['+c.num+']')&&(c.f?/\[Foil\]/:/\[Non-Foil\]/).test(p.title));
    else { const base=ps.filter(p=>MODE==='hg'?(m=>m&&norm(m[1])===sN)(p.title.match(/\[([^\]]+)\]\s*$/)):p.title.includes('('+c.set+')')&&(MODE==='wt'?/- Foil\s*$/:/\(Foil\)/).test(p.title)===!!c.f);
     cand=MODE==='401'?base:base.filter(p=>p.title.includes('('+pad+')'));
     if(!cand.length&&!isVar) cand=base.filter(p=>!/\(\d{4}\)/.test(p.title)&&!/Showcase|Borderless|Extended|Etched|Retro|Promo|Prerelease|Serialized|Art Card|Display/i.test(p.title)); }
    for(const p of cand){ if(MODE==='f2f'){ hit={p:+p.price_max,a:p.available}; break; }
     const js=await (await fetch('/products/'+p.handle+'.js')).json(); if(MODE==='401'&&!(js.tags||[]).includes('TCG_'+c.tcg)) continue;
     const v=js.variants.find(v=>/^(NM|Near Mint)/i.test(v.title)&&(MODE!=='hg'||/Foil/i.test(v.title)===!!c.f)); if(v){ hit={p:v.price/100,a:v.available}; break; } }
    if(hit) break; }
   await nap(150);
  } }catch(e){R.err.push(c.n+': '+e.message)}
  R.res[c.k]=hit; R.done++; }
};
window.SORTIE=(a=0,b=1e9)=>TT.slice(a,b).map(c=>{const h=R.res[c.k];return h?h.p+(h.a?'*':''):''}).join(',');
