/* Central de jogos da tela inicial: carro, caminhão-cobrinha e Pac-Man de caixas. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const keyMap={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
  const vec={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  const opposite={up:'down',down:'up',left:'right',right:'left'};

  const SnakeGame={
    canvas:null,ctx:null,running:false,over:false,score:0,snake:[],food:null,dir:'right',nextDir:'right',last:0,acc:0,raf:null,
    init(){this.canvas=$('snakeCanvas');if(!this.canvas)return;this.ctx=this.canvas.getContext('2d');this.reset();},
    reset(){this.stop();this.over=false;this.score=0;this.dir='right';this.nextDir='right';this.acc=0;this.snake=[{x:10,y:8},{x:9,y:8},{x:8,y:8},{x:7,y:8}];this.placeFood();$('snake-game-over')?.classList.add('hidden');this.updateHud();this.draw();},
    start(){if(this.over)this.reset();this.running=true;this.last=performance.now();if(!this.raf)this.loop(this.last);},
    stop(){this.running=false;if(this.raf){cancelAnimationFrame(this.raf);this.raf=null;}},
    setDirection(d){if(!d||opposite[d]===this.dir)return;this.nextDir=d;},
    placeFood(){const free=[];for(let y=0;y<18;y++)for(let x=0;x<40;x++)if(!this.snake.some(p=>p.x===x&&p.y===y))free.push({x,y});this.food=free[Math.floor(Math.random()*free.length)]||{x:30,y:8};},
    tick(){this.dir=this.nextDir;const d=vec[this.dir],head=this.snake[0],next={x:head.x+d.x,y:head.y+d.y};if(next.x<0||next.y<0||next.x>=40||next.y>=18||this.snake.some(p=>p.x===next.x&&p.y===next.y)){this.finish();return;}this.snake.unshift(next);if(next.x===this.food.x&&next.y===this.food.y){this.score++;this.placeFood();this.updateHud();}else this.snake.pop();},
    finish(){this.running=false;this.over=true;$('snake-final-score').textContent=`PACOTES ${String(this.score).padStart(5,'0')}`;$('snake-game-over')?.classList.remove('hidden');},
    updateHud(){if($('snake-score'))$('snake-score').textContent=`PACOTES ${String(this.score).padStart(5,'0')}`;},
    draw(){const c=this.ctx;if(!c)return;const w=20;c.fillStyle='#111827';c.fillRect(0,0,800,360);c.strokeStyle='rgba(139,197,63,.10)';c.lineWidth=1;for(let x=0;x<=40;x++){c.beginPath();c.moveTo(x*w,0);c.lineTo(x*w,360);c.stroke();}for(let y=0;y<=18;y++){c.beginPath();c.moveTo(0,y*w);c.lineTo(800,y*w);c.stroke();}if(this.food){const x=this.food.x*w,y=this.food.y*w;c.fillStyle='#c47a19';c.fillRect(x+3,y+3,14,14);c.fillStyle='#8bc53f';c.fillRect(x+9,y+3,3,14);c.fillRect(x+3,y+9,14,3);c.strokeStyle='#f5d08a';c.strokeRect(x+3,y+3,14,14);}this.snake.forEach((p,i)=>{const x=p.x*w,y=p.y*w;c.fillStyle=i===0?'#ffffff':'#8bc53f';c.fillRect(x+2,y+3,16,14);c.fillStyle='#17241b';c.fillRect(x+13,y+6,5,8);c.fillStyle='#1f2937';c.beginPath();c.arc(x+5,y+17,3,0,Math.PI*2);c.arc(x+15,y+17,3,0,Math.PI*2);c.fill();if(i===0){c.fillStyle='#17241b';c.font='700 6px Montserrat';c.fillText('SPOT',x+3,y+10);}});},
    loop(t){if(!this.running){this.raf=null;return;}this.acc+=Math.min(80,t-this.last);this.last=t;while(this.acc>=105){this.tick();this.acc-=105;if(!this.running)break;}this.draw();this.raf=requestAnimationFrame(x=>this.loop(x));}
  };

  const PacmanGame={
    canvas:null,ctx:null,running:false,over:false,score:0,lives:3,raf:null,last:0,acc:0,dir:'right',desired:'right',pac:{x:1,y:1},car:{x:23,y:11},boxes:[],map:[],cols:25,rows:13,tile:32,
    init(){this.canvas=$('pacmanCanvas');if(!this.canvas)return;this.ctx=this.canvas.getContext('2d');this.buildMap();this.reset();},
    buildMap(){this.map=Array.from({length:this.rows},(_,y)=>Array.from({length:this.cols},(_,x)=>(x===0||y===0||x===this.cols-1||y===this.rows-1)?'#':'.'));[4,8].forEach(y=>{for(let x=2;x<23;x++)if(![6,12,18].includes(x))this.map[y][x]='#';});for(let x of [5,9,15,20])for(let y=2;y<11;y++)if(![4,8].includes(y))this.map[y][x]='#';},
    reset(){this.stop();this.over=false;this.score=0;this.lives=3;this.dir='right';this.desired='right';this.pac={x:1,y:1};this.car={x:23,y:11};this.boxes=[];for(let y=1;y<this.rows-1;y++)for(let x=1;x<this.cols-1;x++)if(this.map[y][x]==='.'&&!(x===1&&y===1)&&!(x===23&&y===11)&&Math.random()>.18)this.boxes.push({x,y});$('pacman-game-over')?.classList.add('hidden');this.updateHud();this.draw();},
    start(){if(this.over)this.reset();this.running=true;this.last=performance.now();if(!this.raf)this.loop(this.last);},
    stop(){this.running=false;if(this.raf){cancelAnimationFrame(this.raf);this.raf=null;}},
    open(x,y){return y>=0&&x>=0&&x<this.cols&&y<this.rows&&this.map[y][x]==='.';},
    setDirection(d){if(d)this.desired=d;},
    movePac(){const wanted=vec[this.desired],tryPos={x:this.pac.x+wanted.x,y:this.pac.y+wanted.y};if(this.open(tryPos.x,tryPos.y))this.dir=this.desired;const d=vec[this.dir],next={x:this.pac.x+d.x,y:this.pac.y+d.y};if(this.open(next.x,next.y))this.pac=next;this.boxes=this.boxes.filter(b=>{if(b.x===this.pac.x&&b.y===this.pac.y){this.score+=10;return false;}return true;});if(!this.boxes.length)this.finish(true);},
    moveCar(){const options=Object.keys(vec).map(d=>{const v=vec[d],p={x:this.car.x+v.x,y:this.car.y+v.y};return {d,p};}).filter(o=>this.open(o.p.x,o.p.y));if(!options.length)return;options.sort((a,b)=>{const da=Math.abs(a.p.x-this.pac.x)+Math.abs(a.p.y-this.pac.y),db=Math.abs(b.p.x-this.pac.x)+Math.abs(b.p.y-this.pac.y);return db-da;});this.car=options[0].p;if(this.car.x===this.pac.x&&this.car.y===this.pac.y){this.lives--;this.updateHud();if(this.lives<=0)this.finish(false);else{this.pac={x:1,y:1};this.car={x:23,y:11};}}},
    finish(win){this.running=false;this.over=true;$('pacman-result').textContent=win?'TODAS AS CAIXAS!':'O CARRO TE ALCANÇOU';$('pacman-final-score').textContent=`CAIXAS ${String(this.score).padStart(5,'0')}`;$('pacman-game-over')?.classList.remove('hidden');},
    updateHud(){if($('pacman-score'))$('pacman-score').textContent=`CAIXAS ${String(this.score).padStart(5,'0')}`;if($('pacman-lives'))$('pacman-lives').textContent=`VIDAS ${this.lives}`;},
    draw(){const c=this.ctx,t=this.tile;if(!c)return;c.fillStyle='#050b22';c.fillRect(0,0,800,440);for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++){if(this.map[y][x]==='#'){c.fillStyle='#153a9b';c.fillRect(x*t+3,y*t+3,t-6,t-6);c.strokeStyle='#3d75e8';c.strokeRect(x*t+5,y*t+5,t-10,t-10);}}this.boxes.forEach(b=>{const x=b.x*t+t/2,y=b.y*t+t/2;c.fillStyle='#c47a19';c.fillRect(x-8,y-7,16,14);c.fillStyle='#8bc53f';c.fillRect(x-2,y-7,4,14);c.fillRect(x-8,y-2,16,4);c.strokeStyle='#f6d58f';c.strokeRect(x-8,y-7,16,14);});const px=this.pac.x*t+t/2,py=this.pac.y*t+t/2;c.fillStyle='#ffd21f';c.beginPath();c.moveTo(px,py);c.arc(px,py,t*.34,0.35,Math.PI*2-0.35);c.closePath();c.fill();c.fillStyle='#17241b';c.beginPath();c.arc(px+5,py-9,2.4,0,Math.PI*2);c.fill();const cx=this.car.x*t+5,cy=this.car.y*t+8;c.fillStyle='#e34b3b';c.beginPath();c.roundRect(cx,cy,22,15,4);c.fill();c.fillStyle='#8bc53f';c.fillRect(cx+5,cy+3,8,5);c.fillStyle='#111827';c.beginPath();c.arc(cx+6,cy+16,4,0,Math.PI*2);c.arc(cx+19,cy+16,4,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.font='700 7px Montserrat';c.fillText('FUGA',cx+2,cy+12);},
    loop(t){if(!this.running){this.raf=null;return;}this.acc+=Math.min(100,t-this.last);this.last=t;while(this.acc>=155){this.movePac();if(this.running)this.moveCar();this.acc-=155;}this.draw();this.raf=requestAnimationFrame(x=>this.loop(x));}
  };

  const ArcadeGames={
    active:'car',ready:false,
    init(){if(this.ready)return;this.ready=true;SnakeGame.init();PacmanGame.init();document.querySelectorAll('[data-game]').forEach(btn=>btn.addEventListener('click',()=>this.show(btn.dataset.game)));document.querySelectorAll('[data-restart-game]').forEach(btn=>btn.addEventListener('click',()=>{const g=btn.dataset.restartGame;g==='snake'?SnakeGame.reset():PacmanGame.reset();this.show(g);}));document.addEventListener('keydown',e=>{if(this.active==='car')return;const d=keyMap[e.key];if(!d)return;const target=e.target;if(target&&['INPUT','TEXTAREA','SELECT'].includes(target.tagName))return;e.preventDefault();this.active==='snake'?SnakeGame.setDirection(d):PacmanGame.setDirection(d);});this.bindSwipe($('snakeCanvas'),d=>SnakeGame.setDirection(d));this.bindSwipe($('pacmanCanvas'),d=>PacmanGame.setDirection(d));},
    bindSwipe(canvas,fn){if(!canvas)return;let start=null;canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];start={x:t.clientX,y:t.clientY};},{passive:true});canvas.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;fn(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));},{passive:true});},
    show(mode){this.init();mode=['car','snake','pacman'].includes(mode)?mode:'car';if(this.active==='snake')SnakeGame.stop();if(this.active==='pacman')PacmanGame.stop();document.querySelectorAll('.game-picker-btn').forEach(b=>{const on=b.dataset.game===mode;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});['game-container','snake-game-container','pacman-game-container'].forEach(id=>{$(id)?.classList.add('hidden');$(id)?.setAttribute('aria-hidden','true');});const panel=$(mode==='car'?'game-container':`${mode}-game-container`);panel?.classList.remove('hidden');panel?.setAttribute('aria-hidden','false');this.active=mode;if(mode==='car'){typeof Game!=='undefined'&&Game.resume();}else{typeof Game!=='undefined'&&Game.pause();mode==='snake'?SnakeGame.start():PacmanGame.start();}},
    pause(){if(this.active==='snake')SnakeGame.stop();if(this.active==='pacman')PacmanGame.stop();},
    resume(){if(this.active==='snake')SnakeGame.start();if(this.active==='pacman')PacmanGame.start();else if(this.active==='car')typeof Game!=='undefined'&&Game.resume();}
  };
  window.ArcadeGames=ArcadeGames;
  const boot=()=>ArcadeGames.show('car');
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  window.addEventListener('load',()=>{if(ArcadeGames.active!=='car'&&typeof Game!=='undefined')Game.pause();});
})();
