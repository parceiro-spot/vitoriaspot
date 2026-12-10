/* Central de jogos da tela inicial: carro, caminhão-cobrinha e Pac-Man de caixas. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const setupCanvas=(canvas,width,height)=>{if(!canvas)return;const dpr=Math.max(2,Math.min(window.devicePixelRatio||1,3));canvas.style.width='100%';canvas.style.height='auto';canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;return ctx;};
  const keyMap={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
  const vec={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  const opposite={up:'down',down:'up',left:'right',right:'left'};

  const SnakeGame={
    canvas:null,ctx:null,running:false,over:false,score:0,level:1,snake:[],food:null,dir:'right',nextDir:'right',last:0,acc:0,raf:null,
    init(){this.canvas=$('snakeCanvas');if(!this.canvas)return;this.ctx=setupCanvas(this.canvas,800,360);this.reset();},
    reset(){this.stop();this.over=false;this.score=0;this.level=1;this.dir='right';this.nextDir='right';this.acc=0;this.snake=[{x:10,y:8},{x:9,y:8},{x:8,y:8},{x:7,y:8}];this.placeFood();$('snake-game-over')?.classList.add('hidden');this.updateHud();this.draw();},
    populateDots(){this.powerDots=[{x:2,y:2},{x:25,y:2},{x:2,y:18},{x:25,y:18}].filter(p=>this.map[p.y][p.x]==='.');this.boxes=[];for(let y=1;y<this.rows-1;y++)for(let x=1;x<this.cols-1;x++){const inCage=x>=11&&x<=16&&y>=9&&y<=12;const occupied=this.ghosts.some(g=>g.x===x&&g.y===y);if(this.map[y][x]==='.'&&!inCage&&!(x===1&&y===1)&&!occupied&&!this.powerDots.some(p=>p.x===x&&p.y===y))this.boxes.push({x,y});}},
    nextLevel(){this.level++;this.palette=(this.level-1)%4;this.pac={x:1,y:1};this.dir='right';this.desired='right';this.ghosts=[{x:12,y:11,color:'#ef4b55',dir:'left',released:false},{x:15,y:11,color:'#f58ad9',dir:'right',released:false},{x:12,y:10,color:'#43b8e8',dir:'up',released:false},{x:15,y:10,color:'#f5a623',dir:'down',released:false}];this.populateDots();this.updateHud();},
    start(){if(this.over)this.reset();this.running=true;this.last=performance.now();if(!this.raf)this.loop(this.last);},
    stop(){this.running=false;if(this.raf){cancelAnimationFrame(this.raf);this.raf=null;}},
    setDirection(d){if(!d||opposite[d]===this.dir)return;this.nextDir=d;},
    placeFood(){const free=[];for(let y=0;y<18;y++)for(let x=0;x<40;x++)if(!this.snake.some(p=>p.x===x&&p.y===y))free.push({x,y});this.food=free[Math.floor(Math.random()*free.length)]||{x:30,y:8};},
    tick(){this.dir=this.nextDir;const d=vec[this.dir],head=this.snake[0],next={x:head.x+d.x,y:head.y+d.y};if(next.x<0||next.y<0||next.x>=40||next.y>=18||this.snake.some(p=>p.x===next.x&&p.y===next.y)){this.finish();return;}this.snake.unshift(next);if(next.x===this.food.x&&next.y===this.food.y){this.score++;this.level=Math.floor((this.snake.length-4)/5)+1;this.placeFood();this.updateHud();}else this.snake.pop();},
    finish(){this.running=false;this.over=true;$('snake-final-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;$('snake-game-over')?.classList.remove('hidden');},
    updateHud(){if($('snake-score'))$('snake-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;if($('snake-level'))$('snake-level').textContent=`NÍVEL ${this.level}`;},
    draw(){const c=this.ctx;if(!c)return;const w=20;c.clearRect(0,0,800,360);const bg=c.createLinearGradient(0,0,0,360);bg.addColorStop(0,'#101d35');bg.addColorStop(1,'#07101f');c.fillStyle=bg;c.fillRect(0,0,800,360);c.strokeStyle='rgba(139,197,63,.08)';for(let x=0;x<=40;x++){c.beginPath();c.moveTo(x*w,0);c.lineTo(x*w,360);c.stroke();}for(let y=0;y<=18;y++){c.beginPath();c.moveTo(0,y*w);c.lineTo(800,y*w);c.stroke();}if(this.food){const x=this.food.x*w+10,y=this.food.y*w+10;c.save();c.shadowColor='#f2a93b';c.shadowBlur=13;c.fillStyle='#f3bd54';c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();c.fillStyle='#fff0b0';c.beginPath();c.arc(x-2,y-2,2,0,Math.PI*2);c.fill();c.restore();}this.snake.slice().reverse().forEach((p,ri)=>{const i=this.snake.length-1-ri,x=p.x*w+10,y=p.y*w+10,r=i===0?9:7;c.save();c.shadowColor='#53c653';c.shadowBlur=i===0?14:8;const body=c.createRadialGradient(x-3,y-4,1,x,y,r);body.addColorStop(0,i===0?'#e8ff9a':'#b2eb72');body.addColorStop(.5,'#67bd4b');body.addColorStop(1,'#246b3b');c.fillStyle=body;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.shadowBlur=0;if(i===0){const d=vec[this.dir];const ex=x+d.x*4,ey=y+d.y*4;c.fillStyle='#fff';c.beginPath();c.arc(ex-d.y*3,ey+d.x*3,2.5,0,Math.PI*2);c.arc(ex+d.y*3,ey-d.x*3,2.5,0,Math.PI*2);c.fill();c.fillStyle='#17241b';c.beginPath();c.arc(ex-d.y*3+d.x,ey+d.x*3+d.y,1.1,0,Math.PI*2);c.arc(ex+d.y*3+d.x,ey-d.x*3+d.y,1.1,0,Math.PI*2);c.fill();c.strokeStyle='#e85d75';c.lineWidth=1;c.beginPath();c.moveTo(x+d.x*8,y+d.y*8);c.lineTo(x+d.x*13,y+d.y*13);c.stroke();}c.restore();});},
    loop(t){if(!this.running){this.raf=null;return;}this.acc+=Math.min(80,t-this.last);this.last=t;const pace=Math.max(82,190-(this.level-1)*14);while(this.acc>=pace){this.tick();this.acc-=pace;if(!this.running)break;}this.draw();this.raf=requestAnimationFrame(x=>this.loop(x));}
  };

  const TetrisGame={
    canvas:null,ctx:null,running:false,over:false,score:0,lines:0,board:[],piece:null,raf:null,last:0,acc:0,drop:650,
    shapes:[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]], colors:['#8bc53f','#f2c94c','#b56cff','#48a9e8','#ef8b3a','#e85d75','#45c7a5'],
    init(){this.canvas=$('tetrisCanvas');if(!this.canvas)return;this.ctx=setupCanvas(this.canvas,300,600);this.reset();},
    reset(){this.stop();this.over=false;this.score=0;this.lines=0;this.board=Array.from({length:20},()=>Array(10).fill(0));this.spawn();$('tetris-game-over')?.classList.add('hidden');this.updateHud();this.draw();},
    start(){if(this.over)this.reset();this.running=true;this.last=performance.now();if(!this.raf)this.loop(this.last);},
    stop(){this.running=false;if(this.raf){cancelAnimationFrame(this.raf);this.raf=null;}},
    spawn(){const n=Math.floor(Math.random()*this.shapes.length),shape=this.shapes[n].map(r=>r.slice());this.piece={shape,x:Math.floor((10-shape[0].length)/2),y:0,color:n+1};if(this.collides(this.piece,0,0))this.finish();},
    collides(p,dx,dy,shape=p.shape){return shape.some((row,y)=>row.some((v,x)=>v&&(p.x+x+dx<0||p.x+x+dx>=10||p.y+y+dy>=20||(p.y+y+dy>=0&&this.board[p.y+y+dy][p.x+x+dx]))));},
    move(dx){if(!this.collides(this.piece,dx,0))this.piece.x+=dx;},
    rotate(){const old=this.piece.shape,rot=old[0].map((_,x)=>old.map(row=>row[x]).reverse());if(!this.collides(this.piece,0,0,rot)){this.piece.shape=rot;return;}for(const kick of [-1,1,-2,2])if(!this.collides(this.piece,kick,0,rot)){this.piece.x+=kick;this.piece.shape=rot;return;}},
    dropOne(){if(!this.collides(this.piece,0,1))this.piece.y++;else{this.lock();this.clearLines();this.spawn();}},
    hardDrop(){let distance=0;while(!this.collides(this.piece,0,1)){this.piece.y++;distance++;}this.score+=distance*2;this.lock();this.clearLines();this.updateHud();this.spawn();},
    lock(){this.piece.shape.forEach((row,y)=>row.forEach((v,x)=>{if(v&&this.piece.y+y>=0)this.board[this.piece.y+y][this.piece.x+x]=this.piece.color;}));},
    clearLines(){let n=0;this.board=this.board.filter(row=>{if(row.every(Boolean)){n++;return false;}return true;});while(this.board.length<20)this.board.unshift(Array(10).fill(0));if(n){this.lines+=n;this.score+=[0,100,300,500,800][n]||800;this.drop=Math.max(120,650-this.lines*18);this.updateHud();}},
    finish(){this.running=false;this.over=true;$('tetris-final-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;$('tetris-game-over')?.classList.remove('hidden');},
    updateHud(){if($('tetris-score'))$('tetris-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;if($('tetris-lines'))$('tetris-lines').textContent=`LINHAS ${this.lines}`;},
    draw(){const c=this.ctx;if(!c)return;c.fillStyle='#111827';c.fillRect(0,0,300,600);const z=30;c.strokeStyle='rgba(139,197,63,.12)';for(let x=0;x<=10;x++){c.beginPath();c.moveTo(x*z,0);c.lineTo(x*z,600);c.stroke();}for(let y=0;y<=20;y++){c.beginPath();c.moveTo(0,y*z);c.lineTo(300,y*z);c.stroke();}const block=(x,y,n)=>{c.fillStyle=this.colors[n-1]||'#fff';c.fillRect(x*z+2,y*z+2,z-4,z-4);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x*z+4,y*z+4,z-8,4);};this.board.forEach((row,y)=>row.forEach((v,x)=>v&&block(x,y,v)));if(this.piece)this.piece.shape.forEach((row,y)=>row.forEach((v,x)=>v&&this.piece.y+y>=0&&block(this.piece.x+x,this.piece.y+y,this.piece.color)));},
    loop(t){if(!this.running){this.raf=null;return;}this.acc+=Math.min(100,t-this.last);this.last=t;if(this.acc>=this.drop){this.acc=0;this.dropOne();}this.draw();this.raf=requestAnimationFrame(x=>this.loop(x));}
  };

  const PacmanGame={
    canvas:null,ctx:null,W:560,H:620,t:20,cols:28,rows:31,
    running:false,over:false,score:0,lives:3,level:1,raf:null,last:0,acc:0,
    grid:[],dotsLeft:0,pac:null,ghosts:[],tick:0,frightTicks:0,combo:0,readyMs:0,palette:0,wallLayer:null,wallKey:'',
    LAYOUT:[
      '############################',
      '#............##............#',
      '#.####.#####.##.#####.####.#',
      '#o####.#####.##.#####.####o#',
      '#.####.#####.##.#####.####.#',
      '#..........................#',
      '#.####.##.########.##.####.#',
      '#.####.##.########.##.####.#',
      '#......##....##....##......#',
      '######.##### ## #####.######',
      '######.##### ## #####.######',
      '######.##          ##.######',
      '######.## ###--### ##.######',
      '######.## #      # ##.######',
      '      .   #      #   .      ',
      '######.## #      # ##.######',
      '######.## ######## ##.######',
      '######.##          ##.######',
      '######.## ######## ##.######',
      '######.## ######## ##.######',
      '#............##............#',
      '#.####.#####.##.#####.####.#',
      '#.####.#####.##.#####.####.#',
      '#o..##.......  .......##..o#',
      '###.##.##.########.##.##.###',
      '###.##.##.########.##.##.###',
      '#......##....##....##......#',
      '#.##########.##.##########.#',
      '#.##########.##.##########.#',
      '#..........................#',
      '############################'
    ],
    init(){this.canvas=$('pacmanCanvas');if(!this.canvas)return;this.ctx=setupCanvas(this.canvas,this.W,this.H);this.reset();},
    parse(){this.grid=this.LAYOUT.map(r=>r.split(''));this.dotsLeft=this.grid.reduce((n,r)=>n+r.filter(c=>c==='.'||c==='o').length,0);},
    makeGhosts(){const mk=(color,x,y,state,release,corner)=>({color,x,y,px:x,py:y,dir:'left',state,release,corner,fr:false});return [mk('#ff3b3b',13,11,'normal',0,{x:25,y:0}),mk('#ffb8ff',13,14,'house',0,{x:2,y:0}),mk('#00e5ff',11,14,'house',26,{x:27,y:30}),mk('#ffb852',16,14,'house',56,{x:0,y:30})];},
    resetPositions(){this.pac={x:13,y:23,px:13,py:23,dir:'left'};this.desired='left';this.ghosts=this.makeGhosts();this.tick=0;this.frightTicks=0;this.combo=0;this.acc=0;this.readyMs=1500;},
    reset(){this.stop();this.over=false;this.score=0;this.lives=3;this.level=1;this.palette=0;this.parse();this.resetPositions();$('pacman-game-over')?.classList.add('hidden');this.updateHud();this.draw();},
    nextLevel(){this.level++;this.palette=(this.level-1)%4;this.parse();this.resetPositions();this.updateHud();},
    start(){if(this.over)this.reset();this.running=true;this.last=performance.now();if(!this.raf)this.loop(this.last);},
    stop(){this.running=false;if(this.raf){cancelAnimationFrame(this.raf);this.raf=null;}},
    pace(){return Math.max(95,150-(this.level-1)*8);},
    wrap(x,y){return y===14?(x+this.cols)%this.cols:x;},
    walk(x,y){if(y<0||y>=this.rows)return false;if(y===14&&(x<0||x>=this.cols))return true;if(x<0||x>=this.cols)return false;const c=this.grid[y][x];return c!=='#'&&c!=='-';},
    setDirection(d){if(d)this.desired=d;},
    frighten(){this.frightTicks=Math.max(16,56-(this.level-1)*6);this.combo=0;this.ghosts.forEach(g=>{if(g.state==='normal'){g.fr=true;g.dir=opposite[g.dir];}});},
    movePac(){
      const p=this.pac;p.px=p.x;p.py=p.y;
      const tryDir=d=>{const v=vec[d],nx=p.x+v.x,ny=p.y+v.y;return this.walk(nx,ny)?{x:this.wrap(nx,ny),y:ny}:null;};
      let n=tryDir(this.desired);if(n)p.dir=this.desired;else n=tryDir(p.dir);
      if(n){p.x=n.x;p.y=n.y;}
      const c=this.grid[p.y][p.x];
      if(c==='.'){this.grid[p.y][p.x]=' ';this.score+=10;this.dotsLeft--;}
      else if(c==='o'){this.grid[p.y][p.x]=' ';this.score+=50;this.dotsLeft--;this.frighten();}
    },
    target(g){
      if(g.state==='eaten')return {x:13,y:11};
      if((this.tick%170)<40)return g.corner;
      const p=this.pac,v=vec[p.dir],i=this.ghosts.indexOf(g);
      if(i===0)return {x:p.x,y:p.y};
      if(i===1)return {x:p.x+v.x*4,y:p.y+v.y*4};
      if(i===2){const r={x:p.x+v.x*2,y:p.y+v.y*2},b=this.ghosts[0];return {x:r.x*2-b.x,y:r.y*2-b.y};}
      return Math.hypot(g.x-p.x,g.y-p.y)>8?{x:p.x,y:p.y}:g.corner;
    },
    chooseMove(g){
      const back=opposite[g.dir];
      let opts=['up','left','down','right'].filter(d=>d!==back).map(d=>{const v=vec[d],nx=g.x+v.x,ny=g.y+v.y;return this.walk(nx,ny)?{d,x:this.wrap(nx,ny),y:ny}:null;}).filter(Boolean);
      if(!opts.length){const v=vec[back],nx=g.x+v.x,ny=g.y+v.y;if(this.walk(nx,ny))opts=[{d:back,x:this.wrap(nx,ny),y:ny}];}
      if(!opts.length)return null;
      if(g.state==='normal'&&g.fr)return opts[Math.floor(Math.random()*opts.length)];
      const tg=this.target(g),dist=o=>(o.x-tg.x)**2+(o.y-tg.y)**2;
      return opts.reduce((a,b)=>dist(a)<=dist(b)?a:b);
    },
    moveGhosts(){
      for(const g of this.ghosts){
        g.px=g.x;g.py=g.y;
        if(g.state==='house'){if(this.tick>=g.release)g.state='leaving';continue;}
        if(g.state==='leaving'){if(g.x!==13)g.x+=g.x<13?1:-1;else if(g.y>11)g.y--;if(g.x===13&&g.y===11){g.state='normal';g.dir='left';g.fr=false;}continue;}
        if(g.state==='enter'){g.y++;if(g.y>=14){g.y=14;g.state='leaving';g.fr=false;}continue;}
        if(g.state==='normal'){if(g.fr&&this.tick%2===1)continue;if(!g.fr&&this.tick%9===0)continue;}
        const m=this.chooseMove(g);if(!m)continue;
        g.dir=m.d;g.x=m.x;g.y=m.y;
        if(g.state==='eaten'&&g.x===13&&g.y===11)g.state='enter';
      }
    },
    collide(){
      const p=this.pac;
      for(const g of this.ghosts){
        if(g.state!=='normal')continue;
        const hit=(g.x===p.x&&g.y===p.y)||(g.x===p.px&&g.y===p.py&&g.px===p.x&&g.py===p.y);
        if(!hit)continue;
        if(g.fr){this.score+=200*Math.pow(2,Math.min(this.combo,3));this.combo++;g.state='eaten';g.fr=false;}
        else{this.lives--;this.updateHud();if(this.lives<=0)this.finish(false);else this.resetPositions();return true;}
      }
      return false;
    },
    stepGame(){
      this.tick++;this.movePac();
      if(this.collide())return;
      this.moveGhosts();
      if(this.collide())return;
      if(this.frightTicks>0){this.frightTicks--;if(this.frightTicks===0)this.ghosts.forEach(g=>{g.fr=false;});}
      if(this.dotsLeft<=0){this.nextLevel();return;}
      this.updateHud();
    },
    finish(win){this.running=false;this.over=true;$('pacman-result').textContent=win?'TODAS AS CAIXAS!':'OS FANTASMAS TE PEGARAM';$('pacman-final-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;$('pacman-game-over')?.classList.remove('hidden');},
    updateHud(){if($('pacman-score'))$('pacman-score').textContent=`PONTOS ${String(this.score).padStart(5,'0')}`;if($('pacman-level'))$('pacman-level').textContent=`NÍVEL ${this.level}`;if($('pacman-lives'))$('pacman-lives').textContent=`VIDAS ${this.lives}`;},
    buildWalls(){
      const c=this.canvas,t=this.t,off=document.createElement('canvas');off.width=c.width;off.height=c.height;
      const o=off.getContext('2d');o.scale(c.width/this.W,c.height/this.H);
      const colors=['#2a4fff','#b44cff','#18c3d6','#ff9a1f'],col=colors[this.palette%4];
      const wall=(x,y)=>y>=0&&y<this.rows&&x>=0&&x<this.cols&&this.LAYOUT[y][x]==='#';
      const open=(x,y)=>y>=0&&y<this.rows&&x>=0&&x<this.cols&&this.LAYOUT[y][x]!=='#';
      o.fillStyle='#050a26';
      for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(wall(x,y))o.fillRect(x*t,y*t,t,t);
      o.strokeStyle=col;o.lineWidth=2;o.lineCap='square';o.shadowColor=col;o.shadowBlur=5;
      o.beginPath();
      for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++){
        if(!wall(x,y))continue;const X=x*t,Y=y*t;
        if(open(x,y-1)){o.moveTo(X,Y);o.lineTo(X+t,Y);}
        if(open(x,y+1)){o.moveTo(X,Y+t);o.lineTo(X+t,Y+t);}
        if(open(x-1,y)){o.moveTo(X,Y);o.lineTo(X,Y+t);}
        if(open(x+1,y)){o.moveTo(X+t,Y);o.lineTo(X+t,Y+t);}
      }
      o.stroke();
      o.strokeStyle='#ffb8de';o.shadowColor='#ffb8de';o.lineWidth=3;o.beginPath();
      for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)if(this.LAYOUT[y][x]==='-'){o.moveTo(x*t,y*t+t/2);o.lineTo(x*t+t,y*t+t/2);}
      o.stroke();
      this.wallLayer=off;this.wallKey=`${c.width}x${c.height}:${this.palette}`;
    },
    ghostBody(c,gx,gy,r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(gx,gy-1,r,Math.PI,0);c.lineTo(gx+r,gy+r);
      const feet=3,w=(r*2)/feet;for(let i=0;i<feet;i++){const x0=gx+r-i*w;c.lineTo(x0-w/4,gy+r-3);c.lineTo(x0-w/2,gy+r);c.lineTo(x0-w*3/4,gy+r-3);c.lineTo(x0-w,gy+r);}
      c.closePath();c.fill();
    },
    draw(){
      const c=this.ctx,t=this.t;if(!c||!this.grid.length)return;
      c.clearRect(0,0,this.W,this.H);c.fillStyle='#02030c';c.fillRect(0,0,this.W,this.H);
      if(!this.wallLayer||this.wallKey!==`${this.canvas.width}x${this.canvas.height}:${this.palette}`)this.buildWalls();
      c.drawImage(this.wallLayer,0,0,this.W,this.H);
      const now=performance.now(),blink=Math.floor(now/260)%2===0;
      for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++){
        const ch=this.grid[y][x];if(ch==='.'){c.fillStyle='#ffd9c9';c.beginPath();c.arc(x*t+t/2,y*t+t/2,2.2,0,Math.PI*2);c.fill();}
        else if(ch==='o'&&blink){c.save();c.shadowColor='#fff';c.shadowBlur=10;c.fillStyle='#fff';c.beginPath();c.arc(x*t+t/2,y*t+t/2,6,0,Math.PI*2);c.fill();c.restore();}
      }
      const alpha=this.readyMs>0?1:Math.max(0,Math.min(1,this.acc/this.pace()));
      const pos=e=>{const same=Math.abs(e.x-e.px)>1||Math.abs(e.y-e.py)>1;return {x:((same?e.x:e.px+(e.x-e.px)*alpha)+.5)*t,y:((same?e.y:e.py+(e.y-e.py)*alpha)+.5)*t};};
      const p=this.pac,pp=pos(p),angles={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2},a=angles[p.dir]||0,mo=.06+.30*Math.abs(Math.sin(now/90));
      c.save();c.shadowColor='#ffd21f';c.shadowBlur=10;c.fillStyle='#ffe11a';c.beginPath();c.moveTo(pp.x,pp.y);c.arc(pp.x,pp.y,t*.46,a+mo,a+Math.PI*2-mo);c.closePath();c.fill();c.restore();
      this.ghosts.forEach(g=>{
        const q=pos(g),r=t*.46;c.save();
        if(g.state==='eaten'||g.state==='enter'){}
        else if(g.fr){const flash=this.frightTicks<=14&&Math.floor(now/200)%2===0;this.ghostBody(c,q.x,q.y,r,flash?'#f4f4ff':'#2433ff');c.fillStyle=flash?'#ff3b3b':'#ffd9c9';c.fillRect(q.x-4,q.y-3,2.5,2.5);c.fillRect(q.x+2,q.y-3,2.5,2.5);c.strokeStyle=flash?'#ff3b3b':'#ffd9c9';c.lineWidth=1.3;c.beginPath();c.moveTo(q.x-5,q.y+4);for(let i=0;i<5;i++)c.lineTo(q.x-5+i*2.5+1.25,q.y+(i%2?4:2.2));c.stroke();c.restore();return;}
        else this.ghostBody(c,q.x,q.y,r,g.color);
        const v=vec[g.dir]||{x:0,y:0};
        c.fillStyle='#fff';c.beginPath();c.ellipse(q.x-4,q.y-3,3.2,4.2,0,0,Math.PI*2);c.ellipse(q.x+4,q.y-3,3.2,4.2,0,0,Math.PI*2);c.fill();
        c.fillStyle='#1d3bff';c.beginPath();c.arc(q.x-4+v.x*1.6,q.y-3+v.y*1.8,1.7,0,Math.PI*2);c.arc(q.x+4+v.x*1.6,q.y-3+v.y*1.8,1.7,0,Math.PI*2);c.fill();c.restore();
      });
      if(this.readyMs>0){c.fillStyle='#ffe11a';c.font='800 15px Montserrat,Arial,sans-serif';c.textAlign='center';c.fillText('PRONTO!',this.W/2,17*t+14);}
    },
    loop(ts){
      if(!this.running){this.raf=null;return;}
      const dt=Math.min(100,ts-this.last);this.last=ts;
      if(this.readyMs>0)this.readyMs-=dt;
      else{this.acc+=dt;const pace=this.pace();while(this.acc>=pace&&this.running){this.acc-=pace;this.stepGame();}}
      this.draw();this.raf=requestAnimationFrame(x=>this.loop(x));
    }
  };

  const ArcadeGames={
    active:'car',ready:false,
    init(){if(this.ready)return;this.ready=true;SnakeGame.init();TetrisGame.init();PacmanGame.init();document.querySelectorAll('[data-game]').forEach(btn=>btn.addEventListener('click',()=>this.show(btn.dataset.game)));document.querySelectorAll('[data-restart-game]').forEach(btn=>btn.addEventListener('click',()=>{const g=btn.dataset.restartGame;g==='snake'?SnakeGame.reset():g==='tetris'?TetrisGame.reset():PacmanGame.reset();this.show(g);}));document.addEventListener('keydown',e=>{if(this.active==='car')return;const d=keyMap[e.key];if(!d&&!(this.active==='tetris'&&e.key===' '))return;const target=e.target;if(target&&['INPUT','TEXTAREA','SELECT'].includes(target.tagName))return;e.preventDefault();if(this.active==='tetris'){if(e.key===' ')TetrisGame.hardDrop();else if(e.key==='ArrowUp'||e.key==='w'||e.key==='W')TetrisGame.rotate();else if(d==='left'||d==='right')TetrisGame.move(d==='left'?-1:1);else if(d==='down')TetrisGame.dropOne();}else this.active==='snake'?SnakeGame.setDirection(d):PacmanGame.setDirection(d);});this.bindSwipe($('snakeCanvas'),d=>SnakeGame.setDirection(d));this.bindSwipe($('pacmanCanvas'),d=>PacmanGame.setDirection(d));this.bindSwipe($('tetrisCanvas'),d=>{if(d==='left'||d==='right')TetrisGame.move(d==='left'?-1:1);else if(d==='up')TetrisGame.rotate();else TetrisGame.dropOne();});},
    bindSwipe(canvas,fn){if(!canvas)return;let start=null;canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];start={x:t.clientX,y:t.clientY};},{passive:true});canvas.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;fn(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));},{passive:true});},
    show(mode){this.init();mode=['car','snake','pacman','tetris'].includes(mode)?mode:'car';if(this.active==='snake')SnakeGame.stop();if(this.active==='pacman')PacmanGame.stop();if(this.active==='tetris')TetrisGame.stop();document.querySelectorAll('.game-picker-btn').forEach(b=>{const on=b.dataset.game===mode;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});['game-container','snake-game-container','pacman-game-container','tetris-game-container'].forEach(id=>{$(id)?.classList.add('hidden');$(id)?.setAttribute('aria-hidden','true');});const panel=$(mode==='car'?'game-container':`${mode}-game-container`);panel?.classList.remove('hidden');panel?.setAttribute('aria-hidden','false');this.active=mode;if(mode==='car'){typeof Game!=='undefined'&&Game.resume();}else{typeof Game!=='undefined'&&Game.pause();mode==='snake'?SnakeGame.start():mode==='tetris'?TetrisGame.start():PacmanGame.start();}},
    pause(){if(this.active==='snake')SnakeGame.stop();if(this.active==='pacman')PacmanGame.stop();if(this.active==='tetris')TetrisGame.stop();},
    resume(){if(this.active==='snake')SnakeGame.start();if(this.active==='pacman')PacmanGame.start();if(this.active==='tetris')TetrisGame.start();else if(this.active==='car')typeof Game!=='undefined'&&Game.resume();}
  };
  window.ArcadeGames=ArcadeGames;
  const boot=()=>ArcadeGames.show('car');
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  window.addEventListener('resize',()=>{if(SnakeGame.canvas)SnakeGame.ctx=setupCanvas(SnakeGame.canvas,800,360);if(TetrisGame.canvas)TetrisGame.ctx=setupCanvas(TetrisGame.canvas,300,600);if(PacmanGame.canvas)PacmanGame.ctx=setupCanvas(PacmanGame.canvas,PacmanGame.W,PacmanGame.H);if(ArcadeGames.active==='snake')SnakeGame.draw();if(ArcadeGames.active==='tetris')TetrisGame.draw();if(ArcadeGames.active==='pacman')PacmanGame.draw();});
  window.addEventListener('load',()=>{if(ArcadeGames.active!=='car'&&typeof Game!=='undefined')Game.pause();});
})();
