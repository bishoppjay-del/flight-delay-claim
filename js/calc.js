(function(){
function hav(a,b){var R=6371,r=Math.PI/180,dl=(b[2]-a[2])*r,dn=(b[3]-a[3])*r;var x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a[2]*r)*Math.cos(b[2]*r)*Math.sin(dn/2)*Math.sin(dn/2);return 2*R*Math.asin(Math.sqrt(x));}
function opt(sel){AIRPORTS.slice().sort(function(a,b){return a[1].localeCompare(b[1])}).forEach(function(p){var o=document.createElement('option');o.value=p[0];o.textContent=p[1]+' ('+p[0]+')';sel.appendChild(o);});}
var f=document.getElementById('from'),t=document.getElementById('to');opt(f);opt(t);f.value='LHR';t.value='SIN';
function find(c){for(var i=0;i<AIRPORTS.length;i++)if(AIRPORTS[i][0]===c)return AIRPORTS[i];}
document.getElementById('calc').addEventListener('submit',function(e){e.preventDefault();
 var a=find(f.value),b=find(t.value),air=document.getElementById('airline').value,ev=document.getElementById('event').value,h=parseFloat(document.getElementById('hours').value||'0'),ex=document.getElementById('extra').checked,out=document.getElementById('result');
 if(a[0]===b[0]){out.innerHTML='<p>Pick two different airports.</p>';return;}
 var d=Math.round(hav(a,b)),schemes=[];
 if(a[4]==='EU'||(b[4]==='EU'&&air==='EU'))schemes.push('EU261');
 if(a[4]==='UK'||(b[4]==='UK'&&(air==='UK'||air==='EU')))schemes.push('UK261');
 var html='<p><b>Distance:</b> about '+d.toLocaleString()+' km (great-circle).</p>';
 if(!schemes.length){out.innerHTML=html+'<p class="no"><b>Probably not covered.</b> EU261/UK261 cover flights departing the EU or UK on any airline, or arriving there on an EU (or, for UK261, a UK or EU) airline. Check your local rules: in Australia the ACCC says airlines must follow the Australian Consumer Law and their own customer service plan.</p>';return;}
 var scheme=schemes.indexOf('UK261')>-1&&a[4]==='UK'?'UK261':schemes[0];
 var intra=(a[4]!=='OT'&&b[4]!=='OT');
 var band=d<=1500?0:((d<=3500||intra)?1:2);
 var eur=[250,400,600][band],gbp=[220,350,520][band],cur=scheme==='UK261'?'£':'€',amt=scheme==='UK261'?gbp:eur;
 var ok=(ev==='cancel')||(ev==='denied')||(h>=3);
 if(!ok){out.innerHTML=html+'<p class="no"><b>Under 3 hours late at your final destination.</b> Delay compensation starts at 3 hours arrival delay. You may still be owed meals and care while you waited.</p>';return;}
 var note='';
 if(band===2&&ev==='delay'&&h<4){amt=amt/2;note=' (halved: long-haul delay of 3 to 4 hours)';}
 if(ex){out.innerHTML=html+'<p class="warn"><b>Extraordinary circumstances claimed.</b> Bad weather, air traffic control restrictions, security risks and some strikes can remove compensation. Technical faults usually do not. Ask the airline for the specific reason in writing.</p><p>If the reason turns out to be ordinary, the figure would be <b>'+cur+amt+'</b> per passenger under '+scheme+note+'.</p>';return;}
 out.innerHTML=html+'<p class="yes"><b>Likely claim: '+cur+amt+' per passenger</b> under '+scheme+note+'.</p><p>That is fixed compensation on top of meals, care and a refund or re-route. Claim directly with the airline first; claim companies often keep 25 to 35%.</p><p><a class="btn" href="https://payhip.com/Andwatco?utm_source=flight-delay-claim&utm_medium=result">Get the claim letter kit</a></p>';
});
})();
