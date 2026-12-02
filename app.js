(() => {
  const game = new Chess();
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const engineStatus = document.getElementById('engineStatus');
  const movesEl = document.getElementById('moves');
  const glyph = {w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
  let selected = null, targets = [], worker = null, engineReady = false, thinking = false;
  let history = [];

  function startEngine() {
    try {
      // Stockfish browser build hosted by jsDelivr; internet required.
      worker = new Worker('./stockfish-19-lite-single.js');
      worker.onmessage = e => {
        const line = String(e.data || '');
        if (line === 'uciok') { worker.postMessage('isready'); }
        if (line === 'readyok') { engineReady = true; engineStatus.textContent = 'المحرك: Stockfish 16 جاهز'; maybeEngineMove(); }
        if (line.startsWith('bestmove')) {
          thinking = false;
          const uci = line.split(/\s+/)[1];
          if (uci && uci !== '(none)' && game.turn() !== humanColor()) {
            const move = {from:uci.slice(0,2),to:uci.slice(2,4)};
            if (uci.length > 4) move.promotion = uci[4];
            game.move(move); render();
          }
        }
      };worker.onerror = (e) => {
  engineStatus.textContent = 'خطأ المحرك: ' + (e.message || 'خطأ غير معروف') + ' | السطر: ' + (e.lineno || '?');
};
    
      worker.postMessage('uci');
    } catch (err) { engineStatus.textContent = 'المحرك غير متاح في هذا المتصفح.'; }
  }
  function humanColor(){return document.getElementById('color').value === 'white' ? 'w' : 'b';}
  function orientSquares(){const white=humanColor()==='w';let out=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const file=white?c:7-c,rank=white?7-r:r;out.push('abcdefgh'[file]+(rank+1));}return out;}
  function render(){
    boardEl.innerHTML='';
    const legal=game.moves({verbose:true});
    const squares=orientSquares();
    squares.forEach((sq,i)=>{
      const piece=game.get(sq),button=document.createElement('button');
      const row=Math.floor(i/8),col=i%8;
      button.className='square '+((row+col)%2===0?'light':'dark');
      if(selected===sq)button.classList.add('selected');
      if(targets.includes(sq)){button.classList.add('target');if(piece)button.classList.add('capture');}
      button.textContent=piece?glyph[piece.color][piece.type]:'';
      button.setAttribute('aria-label',sq);
      button.onclick=()=>onSquare(sq);
      boardEl.appendChild(button);
    });
    const turn=game.turn()==='w'?'الأبيض':'الأسود';
    statusEl.textContent=game.in_checkmate()?'كش مات — '+(game.turn()==='w'?'الأسود':'الأبيض')+' يفوز':game.in_draw()?'تعادل':(game.in_check()?'كش! ':'')+'دور '+turn;
    movesEl.innerHTML='';
    const hist=game.history();
    for(let i=0;i<hist.length;i+=2){const li=document.createElement('li');li.textContent=(i/2+1)+'. '+hist[i]+(hist[i+1]?'  '+hist[i+1]:'');movesEl.appendChild(li);}
  }
  function onSquare(sq){
    if(thinking || game.game_over() || game.turn()!==humanColor())return;
    const p=game.get(sq);
    if(selected && targets.includes(sq)){
      const moving=game.get(selected);
      const move={from:selected,to:sq};
      if(moving.type==='p' && (sq.endsWith('8')||sq.endsWith('1')))move.promotion='q';
      const done=game.move(move);
      if(done){selected=null;targets=[];render();maybeEngineMove();return;}
    }
    if(p && p.color===game.turn()){
      selected=sq;targets=game.moves({square:sq,verbose:true}).map(m=>m.to);
    }else{selected=null;targets=[];}
    render();
  }
  function maybeEngineMove(){
    if(!worker||!engineReady||game.game_over()||game.turn()===humanColor()||thinking)return;
    thinking=true;engineStatus.textContent='المحرك يفكر...';
    const level=Number(document.getElementById('level').value);
    worker.postMessage('position fen '+game.fen());
    worker.postMessage('setoption name Skill Level value '+level);
    worker.postMessage('go depth '+(level>=15?15:level>=10?12:level>=5?9:5));
  }
  document.getElementById('newGame').onclick=()=>{
    game.reset();selected=null;targets=[];thinking=false;
    if(worker){worker.terminate();worker=null;engineReady=false;}
    engineStatus.textContent='إعادة تشغيل المحرك...';render();startEngine();
    if(humanColor()==='b')setTimeout(maybeEngineMove,300);
  };
  document.getElementById('undo').onclick=()=>{
    if(thinking)return;
    game.undo();if(game.turn()!==humanColor())game.undo();
    selected=null;targets=[];render();
  };
  document.getElementById('color').onchange=()=>document.getElementById('newGame').click();
  render();startEngine();
  if(humanColor()==='b')setTimeout(maybeEngineMove,900);
})();
