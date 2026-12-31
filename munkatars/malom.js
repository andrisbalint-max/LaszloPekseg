/* A László pékség malma: a bolti rajz állása és arányai telt formákkal. t: 0..1 = egy negyed fordulat,
   minden negyed fordulatnál pontosan a bolti rajz állása jön vissza. */
(function(g){
var H=[741,193],P=[
 [[690,181],[580,87],[720,161],[628,53]],
 [[756,164],[800,66],[776,178],[823,124]],
 [[789,214],[876,259],[771,241],[868,306]],
 [[736,249],[703,362],[711,234],[643,346]]];
var pol=P.map(function(q){return q.map(function(c){var x=c[0]-H[0],y=c[1]-H[1];return[Math.hypot(x,y),Math.atan2(y,x)]})}),i,k;
for(k=0;k<4;k++)for(i=1;i<4;i++)while(pol[i][k][1]<pol[i-1][k][1])pol[i][k][1]+=2*Math.PI;
function m4(i){return((i%4)+4)%4}
function A(i,k){return pol[m4(i)][k][1]+Math.floor(i/4)*2*Math.PI}
function cr(a,b,c,d,t){return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
function f(p){return Math.round(p[0]*10)/10+' '+Math.round(p[1]*10)/10}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
g.malom=function(t,racs){var v='',r='',s='',h='',b='';racs=racs||[.2,.4,.6,.8];
 for(var i=0;i<4;i++){var q=[0,1,2,3].map(function(k){
   var R=cr(pol[m4(i-1)][k][0],pol[i][k][0],pol[m4(i+1)][k][0],pol[m4(i+2)][k][0],t),a=cr(A(i-1,k),A(i,k),A(i+1,k),A(i+2,k),t);
   return[H[0]+R*Math.cos(a),H[1]+R*Math.sin(a)]});
  var at=function(x,u){return mix(mix(q[0],q[1],u),mix(q[2],q[3],u),x)};
  v+='M'+[q[0],q[1],q[3],q[2]].map(f).join('L')+'Z';
  h+='M'+[at(.5,0),at(.5,1),q[3],q[2]].map(f).join('L')+'Z';b+='M'+f(H)+'L'+f(at(.5,1));
  r+='M'+f(at(.5,.12))+'L'+f(at(.5,.94));
  racs.forEach(function(u){r+='M'+f(at(.06,u))+'L'+f(at(.94,u))});
  s+='M'+f(H)+'L'+f(at(.5,0))}
 return{v:v,r:r,s:s,h:h,b:b}};
})(typeof window==='undefined'?globalThis:window);
