(function(){
'use strict';
var deg=true,ans=0,mem=0,expr='',justEval=false,hist=[];
try{hist=JSON.parse(localStorage.getItem('calc_hist')||'[]');mem=+localStorage.getItem('calc_mem')||0}catch(e){}
var $=function(i){return document.getElementById(i)};
// ---- parser ----
function fact(n){if(n<0||Math.floor(n)!==n)throw Error('خطأ');if(n>170)return Infinity;var r=1;for(var i=2;i<=n;i++)r*=i;return r}
function parse(s){
 var toks=[],i=0,m;
 s=s.replace(/\s+/g,'');
 while(i<s.length){
  var rest=s.slice(i);
  if((m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(rest))){toks.push({t:'n',v:parseFloat(m[0])});i+=m[0].length}
  else if((m=/^(asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|ln|log|sqrt|cbrt|abs|exp|Ans|π|e)/.exec(rest))){
   if(m[0]==='π')toks.push({t:'n',v:Math.PI});else if(m[0]==='e')toks.push({t:'n',v:Math.E});else if(m[0]==='Ans')toks.push({t:'n',v:ans});else toks.push({t:'f',v:m[0]});
   i+=m[0].length}
  else if('+-×÷^()%!√'.indexOf(s[i])>=0){toks.push({t:s[i]});i++}
  else throw Error('خطأ');
 }
 var p=0;
 function peek(){return toks[p]}
 function isVal(t){return t&&(t.t==='n'||t.t==='f'||t.t==='('||t.t==='√')}
 function expr(){var v=term();while(peek()&&(peek().t==='+'||peek().t==='-')){var o=toks[p++].t;var r=term();v=o==='+'?v+r:v-r}return v}
 function term(){var v=unary();for(;;){var t=peek();if(!t)break;
   if(t.t==='×'||t.t==='÷'){p++;var r=unary();v=t.t==='×'?v*r:v/r}
   else if(isVal(t)){v=v*unary()} // implicit multiply
   else break}return v}
 function unary(){var t=peek();if(t&&t.t==='-'){p++;return -unary()}if(t&&t.t==='+'){p++;return unary()}return power()}
 function power(){var b=postfix();if(peek()&&peek().t==='^'){p++;var e=unary();return Math.pow(b,e)}return b}
 function postfix(){var v=atom();while(peek()&&(peek().t==='!'||peek().t==='%')){var o=toks[p++].t;v=o==='!'?fact(v):v/100}return v}
 function atom(){var t=toks[p++];if(!t)throw Error('خطأ');
  if(t.t==='n')return t.v;
  if(t.t==='('){var v=expr();if(peek()&&peek().t===')')p++;return v}
  if(t.t==='√'){return Math.sqrt(unary())}
  if(t.t==='f'){var a;if(peek()&&peek().t==='('){p++;a=expr();if(peek()&&peek().t===')')p++}else a=unary();return fn(t.v,a)}
  throw Error('خطأ')}
 var v=expr();if(p<toks.length)throw Error('خطأ');return v;
}
function fn(f,a){
 var r=deg?Math.PI/180:1,k=deg?180/Math.PI:1;
 switch(f){
 case'sin':return clean(Math.sin(a*r));case'cos':return clean(Math.cos(a*r));
 case'tan':if(deg&&Math.abs(((a%180)+180)%180-90)<1e-9)throw Error('غير معرّف');return clean(Math.tan(a*r));
 case'asin':return Math.asin(a)*k;case'acos':return Math.acos(a)*k;case'atan':return Math.atan(a)*k;
 case'sinh':return Math.sinh(a);case'cosh':return Math.cosh(a);case'tanh':return Math.tanh(a);
 case'ln':return Math.log(a);case'log':return Math.log10(a);case'sqrt':return Math.sqrt(a);
 case'cbrt':return Math.cbrt(a);case'abs':return Math.abs(a);case'exp':return Math.exp(a)}
}
function clean(x){return Math.abs(x)<1e-14?0:x}
function fmt(v){
 if(typeof v!=='number'||isNaN(v))throw Error('خطأ');
 if(!isFinite(v))throw Error(v>0?'∞':'-∞');
 var s=parseFloat(v.toPrecision(12));
 var a=Math.abs(s);
 if(a!==0&&(a>=1e12||a<1e-9))return s.toExponential().replace('e+','e');
 return String(s);
}
// ---- UI ----
var rows=[
 [['2nd','2nd','f s'],['sin(','sin','f s'],['cos(','cos','f s'],['tan(','tan','f s'],['AC','AC','c']],
 [['π','π','f s'],['ln(','ln','f s'],['log(','log','f s'],['√(','√','f s'],['⌫','⌫','c']],
 [['^','xʸ','f s'],['!','x!','f s'],['(','(','f'],[')',')','f'],['÷','÷','o']],
 [['mem','MR','f'],['7','7','n'],['8','8','n'],['9','9','n'],['×','×','o']],
 [['m+','M+','f'],['4','4','n'],['5','5','n'],['6','6','n'],['-','−','o']],
 [['m-','M−','f'],['1','1','n'],['2','2','n'],['3','3','n'],['+','+','o']],
 [['mc','MC','f'],['0','0','n'],['.','.','n'],['%','%','f'],['=','=','eq']]
];
var inv=false;
var keys=$('keys');
rows.forEach(function(r){r.forEach(function(k){var b=document.createElement('button');b.className=k[2];b.textContent=k[1];b.dataset.k=k[0];b.dataset.l=k[1];keys.appendChild(b)})});
function show(){
 $('expr').textContent=expr;$('mem').textContent=mem?'M = '+fmt(mem):'';
 $('bang').textContent=deg?'DEG':'RAD';
 live();
}
function live(){
 var r=$('res');r.className='';
 if(!expr){if(!justEval)r.textContent='0';return}
 try{var v=fmt(parse(autoClose(expr)));r.textContent=v}catch(e){/* keep previous */}
}
function autoClose(s){var o=(s.match(/\(/g)||[]).length,c=(s.match(/\)/g)||[]).length;return s+Array(Math.max(0,o-c)+1).join(')')}
function equals(){
 if(!expr)return;
 try{var v=parse(autoClose(expr));var f=fmt(v);hist.unshift({e:expr,r:f});hist=hist.slice(0,100);localStorage.setItem('calc_hist',JSON.stringify(hist));
  ans=v;$('res').textContent=f;$('res').className='';expr='';justEval=true;$('expr').textContent=hist[0].e+' =';$('mem').textContent=mem?'M = '+fmt(mem):'';
 }catch(e){$('res').textContent=e.message||'خطأ';$('res').className='err'}
}
function press(k){
 if(k==='='){equals();return}
 if(k==='AC'){expr='';justEval=false;$('res').textContent='0';show();return}
 if(k==='⌫'){expr=expr.replace(/(asin\(|acos\(|atan\(|sinh\(|cosh\(|tanh\(|sin\(|cos\(|tan\(|sqrt\(|cbrt\(|ln\(|log\(|exp\(|Ans|.)$/,'');if(!expr){justEval=false;$('res').textContent='0'}show();return}
 if(k==='2nd'){inv=!inv;swap();return}
 if(k==='m+'||k==='m-'){try{var v=parse(autoClose(expr||fmt(ans)));mem+=k==='m+'?v:-v;localStorage.setItem('calc_mem',mem);expr=justEval?expr:expr}catch(e){}show();return}
 if(k==='mc'){mem=0;localStorage.setItem('calc_mem',0);show();return}
 if(k==='mem'){k=fmt(mem)}
 var isOp=/^[+\-×÷^]$/.test(k);
 if(justEval){if(isOp||k==='!'||k==='%'){expr='Ans'}else expr='';justEval=false}
 if(isOp&&expr&&/[+\-×÷^]$/.test(expr)&&!(k==='-'&&/[×÷^]$/.test(expr)))expr=expr.slice(0,-1);
 expr+=k;show();
}
function swap(){
 var map={'sin(':['asin(','sin⁻¹'],'cos(':['acos(','cos⁻¹'],'tan(':['atan(','tan⁻¹'],'ln(':['exp(','eˣ'],'log(':['sinh(','sinh'],'√(':['cbrt(','∛']};
 [].forEach.call(keys.children,function(b){
  var k=b.dataset.k;
  if(k==='2nd')b.style.color=inv?'#fff':'';
  var base=null;for(var x in map)if(map[x][0]===b.dataset.k)base=x;
  if(inv&&map[k]){b.dataset.k=map[k][0];b.textContent=map[k][1]}
  else if(!inv&&base){b.dataset.k=base;b.textContent=b.dataset.l}
 });
}
keys.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(navigator.vibrate)navigator.vibrate(8);press(b.dataset.k)});
$('bsci').onclick=function(){document.body.classList.toggle('sci');this.classList.toggle('on')};
$('bang').onclick=function(){deg=!deg;show()};
function renderHist(){var h=$('hl');h.innerHTML='';if(!hist.length){h.innerHTML='<div style="color:#6c7a92;text-align:center">لا يوجد سجل</div>';return}
 hist.forEach(function(x){var d=document.createElement('div');d.innerHTML='<small></small><b></b>';d.children[0].textContent=x.e;d.children[1].textContent='= '+x.r;d.onclick=function(){expr=x.r;justEval=false;$('hist').classList.remove('show');show()};h.appendChild(d)})}
$('bhist').onclick=function(){renderHist();$('hist').classList.add('show')};
$('hclose').onclick=function(){$('hist').classList.remove('show')};
$('hclr').onclick=function(){hist=[];localStorage.removeItem('calc_hist');renderHist()};
document.addEventListener('keydown',function(e){
 var k=e.key;
 if(/^[0-9.+\-()^!%]$/.test(k))press(k);
 else if(k==='*')press('×');else if(k==='/'){e.preventDefault();press('÷')}
 else if(k==='Enter'||k==='=')press('=');else if(k==='Backspace')press('⌫');else if(k==='Escape')press('AC');
});
// install
var dp;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;$('inst').style.display='block'});
$('inst').onclick=function(){if(dp){dp.prompt();dp=null;$('inst').style.display='none'}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
show();
window.__calc={parse:parse,fmt:fmt,setDeg:function(d){deg=d}};
})();
