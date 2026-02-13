
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Enemy, 
  Player, 
  EnemyType, 
  Particle, 
  GameState 
} from './types';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  PLAYER_SIZE, 
  PLAYER_SPEED, 
  PLAYER_MAX_HP, 
  ENEMY_CONFIGS, 
  ATTACK_RANGE,
  ATTACK_COOLDOWN,
  IMAGE_URLS
} from './constants';
import { getTacticalAdvice } from './geminiService';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<{ [key: string]: HTMLImageElement }>({});
  const [imagesLoaded, setImagesLoaded] = useState(false);
  
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isGameOver: false,
    wave: 1,
    tacticalAdvice: "Loading tactical assets..."
  });

  const [player, setPlayer] = useState<Player>({
    id: 'player',
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    color: '#3b82f6',
    score: 0,
    level: 1,
    kills: 0,
    lastAttackTime: 0
  });

  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [keys, setKeys] = useState<{ [key: string]: boolean }>({});
  const [playerFacing, setPlayerFacing] = useState<1 | -1>(1);

  const requestRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const waveTimerRef = useRef<number>(0);

  // Load Images on Mount
  useEffect(() => {
    const loadImages = async () => {
      const promises = Object.entries(IMAGE_URLS).map(([key, url]) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.src = url;
          img.onload = () => {
            imagesRef.current[key] = img;
            resolve(true);
          };
        });
      });
      await Promise.all(promises);
      setImagesLoaded(true);
      setGameState(prev => ({ ...prev, tacticalAdvice: "Assets Ready. Deploy when ready." }));
    };
    loadImages();
  }, []);

  // Keyboard handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => setKeys(prev => ({ ...prev, [e.key.toLowerCase()]: true }));
    const handleKeyUp = (e: KeyboardEvent) => setKeys(prev => ({ ...prev, [e.key.toLowerCase()]: false }));
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const spawnEnemy = useCallback((type: EnemyType) => {
    const config = ENEMY_CONFIGS[type];
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = Math.random() * CANVAS_WIDTH; y = -100; }
    else if (side === 1) { x = CANVAS_WIDTH + 100; y = Math.random() * CANVAS_HEIGHT; }
    else if (side === 2) { x = Math.random() * CANVAS_WIDTH; y = CANVAS_HEIGHT + 100; }
    else { x = -100; y = Math.random() * CANVAS_HEIGHT; }

    const newEnemy: Enemy = {
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      width: config.size,
      height: config.size,
      hp: config.hp,
      maxHp: config.hp,
      color: config.color,
      type,
      speed: config.speed,
      damage: config.damage
    };
    setEnemies(prev => [...prev, newEnemy]);
  }, []);

  const createParticles = (x: number, y: number, color: string, count: number) => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newParticles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1.0,
        color
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  const handleAttack = useCallback(() => {
    const now = Date.now();
    if (now - player.lastAttackTime < ATTACK_COOLDOWN) return;

    setPlayer(prev => ({ ...prev, lastAttackTime: now }));
    
    setEnemies(prevEnemies => {
      let killsThisTurn = 0;
      const updated = prevEnemies.map(enemy => {
        const dx = (player.x + player.width/2) - (enemy.x + enemy.width/2);
        const dy = (player.y + player.height/2) - (enemy.y + enemy.height/2);
        const dist = Math.sqrt(dx*dx + dy*dy);

        if (dist < ATTACK_RANGE) {
          const damage = Math.floor(Math.random() * 50) + 1;
          createParticles(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color, 8);
          return { ...enemy, hp: enemy.hp - damage };
        }
        return enemy;
      }).filter(enemy => {
        if (enemy.hp <= 0) {
          killsThisTurn++;
          return false;
        }
        return true;
      });

      if (killsThisTurn > 0) {
        setPlayer(p => ({ 
          ...p, 
          score: p.score + (killsThisTurn * 10),
          kills: p.kills + killsThisTurn
        }));
      }
      return updated;
    });

    createParticles(player.x + player.width/2, player.y + player.height/2, '#ffffff', 5);
  }, [player]);

  const update = useCallback((time: number) => {
    if (!gameState.isPlaying || gameState.isGameOver) return;
    
    const deltaTime = time - (lastTimeRef.current || time);
    lastTimeRef.current = time;

    // Player Movement
    let dx = 0;
    let dy = 0;
    if (keys['w']) dy -= 1;
    if (keys['s']) dy += 1;
    if (keys['a']) { dx -= 1; setPlayerFacing(-1); }
    if (keys['d']) { dx += 1; setPlayerFacing(1); }

    if (dx !== 0 || dy !== 0) {
      const length = Math.sqrt(dx * dx + dy * dy);
      setPlayer(prev => {
        const nextX = Math.max(0, Math.min(CANVAS_WIDTH - prev.width, prev.x + (dx / length) * PLAYER_SPEED));
        const nextY = Math.max(0, Math.min(CANVAS_HEIGHT - prev.height, prev.y + (dy / length) * PLAYER_SPEED));
        return { ...prev, x: nextX, y: nextY };
      });
    }

    // Player Attack
    if (keys['j']) {
      handleAttack();
    }

    // Wave Spawning
    waveTimerRef.current += deltaTime;
    if (waveTimerRef.current > 1500) { 
      waveTimerRef.current = 0;
      const spawnChance = Math.random();
      if (spawnChance < 0.5) spawnEnemy(EnemyType.ZOMBIE);
      else if (spawnChance < 0.8) spawnEnemy(EnemyType.ARMED_ZOMBIE);
      else spawnEnemy(EnemyType.MUTANT_ZOMBIE);

      if (gameState.wave % 5 === 0 && enemies.filter(e => e.type === EnemyType.BOSS).length === 0) {
        spawnEnemy(EnemyType.BOSS);
      }
    }

    // Enemies movement & collision
    setEnemies(prevEnemies => {
      return prevEnemies.map(enemy => {
        const ex = enemy.x + enemy.width/2;
        const ey = enemy.y + enemy.height/2;
        const px = player.x + player.width/2;
        const py = player.y + player.height/2;

        const ang = Math.atan2(py - ey, px - ex);
        const nextX = enemy.x + Math.cos(ang) * enemy.speed;
        const nextY = enemy.y + Math.sin(ang) * enemy.speed;

        const dist = Math.sqrt(Math.pow(px - (nextX + enemy.width/2), 2) + Math.pow(py - (nextY + enemy.height/2), 2));
        if (dist < (player.width/2 + enemy.width/2)) {
          setPlayer(p => {
             const newHp = Math.max(0, p.hp - (enemy.damage / 60)); 
             if (newHp <= 0 && !gameState.isGameOver) {
               setGameState(gs => ({ ...gs, isGameOver: true }));
             }
             return { ...p, hp: newHp };
          });
        }

        return { ...enemy, x: nextX, y: nextY };
      });
    });

    // Particles update
    setParticles(prev => prev.map(p => ({
      ...p,
      x: p.x + p.vx,
      y: p.y + p.vy,
      life: p.life - 0.02
    })).filter(p => p.life > 0));

    // Wave Progression
    if (player.kills > gameState.wave * 15) {
      setGameState(prev => ({ ...prev, wave: prev.wave + 1 }));
      fetchAdvice();
    }

    requestRef.current = requestAnimationFrame(update);
  }, [gameState, keys, handleAttack, spawnEnemy, player, enemies]);

  const fetchAdvice = async () => {
    const advice = await getTacticalAdvice(player.score, gameState.wave, Math.floor(player.hp));
    setGameState(prev => ({ ...prev, tacticalAdvice: advice }));
  };

  useEffect(() => {
    if (gameState.isPlaying && !gameState.isGameOver) {
      requestRef.current = requestAnimationFrame(update);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState.isPlaying, gameState.isGameOver, update]);

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imagesLoaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Arena Floor Grid
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    for (let i = 0; i < CANVAS_WIDTH; i += 40) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke();
    }
    for (let j = 0; j < CANVAS_HEIGHT; j += 40) {
      ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(CANVAS_WIDTH, j); ctx.stroke();
    }

    // Particles
    particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Enemies
    enemies.forEach(enemy => {
      const img = imagesRef.current[ENEMY_CONFIGS[enemy.type].imageKey];
      if (img) {
        const isFacingLeft = (player.x + player.width/2) < (enemy.x + enemy.width/2);
        
        ctx.save();
        if (isFacingLeft) {
          ctx.translate(enemy.x + enemy.width, enemy.y);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0, enemy.width, enemy.height);
        } else {
          ctx.drawImage(img, enemy.x, enemy.y, enemy.width, enemy.height);
        }
        ctx.restore();
      }
      
      // HP bar
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(enemy.x, enemy.y - 12, enemy.width, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(enemy.x, enemy.y - 12, (enemy.hp / enemy.maxHp) * enemy.width, 6);
    });

    // Player
    const playerImg = imagesRef.current['PLAYER'];
    if (playerImg) {
      ctx.save();
      if (playerFacing === -1) {
        ctx.translate(player.x + player.width, player.y);
        ctx.scale(-1, 1);
        ctx.drawImage(playerImg, 0, 0, player.width, player.height);
      } else {
        ctx.drawImage(playerImg, player.x, player.y, player.width, player.height);
      }
      ctx.restore();
    }

    // Player Attack Range (Visual Feedback)
    if (Date.now() - player.lastAttackTime < 100) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x + player.width/2, player.y + player.height/2, ATTACK_RANGE, 0, Math.PI * 2);
      ctx.stroke();
      
      // Flash effect on entities inside range (simulated via glow)
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'white';
    }

  }, [player, enemies, particles, imagesLoaded, playerFacing]);

  const startGame = () => {
    if (!imagesLoaded) return;
    setGameState({
      isPlaying: true,
      isGameOver: false,
      wave: 1,
      tacticalAdvice: "Eyes up, soldier. They're coming."
    });
    setPlayer({
      id: 'player',
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      width: PLAYER_SIZE,
      height: PLAYER_SIZE,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      color: '#3b82f6',
      score: 0,
      level: 1,
      kills: 0,
      lastAttackTime: 0
    });
    setEnemies([]);
    setParticles([]);
    fetchAdvice();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 p-4 text-white font-sans">
      {/* Header Info */}
      <div className="w-full max-w-[800px] flex justify-between mb-4 items-end">
        <div className="flex flex-col">
          <h1 className="text-2xl font-black text-blue-500 uppercase italic tracking-tighter">SOLDIER SURVIVOR</h1>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-blue-900 text-[10px] rounded font-bold">ALPHA BUILD</span>
            <p className="text-sm text-slate-400 font-mono">SECTOR WAVE: {gameState.wave}</p>
          </div>
        </div>
        <div className="text-right font-mono">
          <p className="text-3xl font-bold text-yellow-400 leading-none">{player.score.toLocaleString()}</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Points Secured</p>
        </div>
      </div>

      {/* Tactical Console */}
      <div className="w-full max-w-[800px] bg-slate-900/50 border-l-4 border-blue-600 p-4 mb-4 rounded-r-xl backdrop-blur-md flex items-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-blue-500 overflow-hidden bg-slate-800 flex-shrink-0">
           <img src="https://api.dicebear.com/7.x/bottts/svg?seed=commander" alt="Commander" />
        </div>
        <div>
          <p className="text-[10px] uppercase text-blue-400 font-bold tracking-widest">Command Feedback</p>
          <p className="text-md font-medium text-slate-100 italic">"{gameState.tacticalAdvice}"</p>
        </div>
      </div>

      {/* Game Area */}
      <div className="relative border-8 border-slate-900 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,1)]">
        <canvas 
          ref={canvasRef} 
          width={CANVAS_WIDTH} 
          height={CANVAS_HEIGHT}
          className="bg-[#050505] cursor-crosshair"
        />

        {/* Loading / Start Screen Overlay */}
        {!gameState.isPlaying && !gameState.isGameOver && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center backdrop-blur-md">
            {!imagesLoaded ? (
              <div className="text-blue-500 animate-pulse font-mono text-xl">INITIALIZING BIO-DATA...</div>
            ) : (
              <>
                <h2 className="text-6xl font-black text-white mb-2 italic tracking-tighter pixel-font">SQUAD DOWN</h2>
                <div className="h-1 w-24 bg-blue-600 mb-6"></div>
                <p className="text-slate-400 mb-8 max-w-sm text-center text-sm leading-relaxed">
                  You are the last operative in Sector 7. 
                  Hold your ground. Neutralize all threats.
                </p>
                <div className="flex gap-8 mb-10">
                   <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-slate-800 rounded-lg mb-2 p-1 border border-slate-700">
                         <img src={IMAGE_URLS.PLAYER} className="w-full h-full object-contain" />
                      </div>
                      <span className="text-[10px] uppercase text-slate-500 font-bold">Operative</span>
                   </div>
                   <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-slate-800 rounded-lg mb-2 p-1 border border-slate-700">
                         <img src={IMAGE_URLS.ZOMBIE} className="w-full h-full object-contain" />
                      </div>
                      <span className="text-[10px] uppercase text-slate-500 font-bold">Infected</span>
                   </div>
                </div>
                <button 
                  onClick={startGame}
                  className="group relative px-12 py-4 bg-blue-600 text-white font-black rounded-full overflow-hidden transition-all hover:bg-blue-500"
                >
                  <span className="relative z-10 uppercase tracking-widest">Engage Combat</span>
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                </button>
              </>
            )}
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState.isGameOver && (
          <div className="absolute inset-0 bg-red-950/95 flex flex-col items-center justify-center animate-in fade-in duration-700">
            <h2 className="text-7xl font-black text-white mb-2 pixel-font italic tracking-tighter">K.I.A.</h2>
            <p className="text-sm text-red-400 uppercase tracking-[0.5em] mb-10">Sector Lost</p>
            
            <div className="bg-black/50 p-6 rounded-2xl border border-red-900/50 text-center mb-10 min-w-[300px]">
               <p className="text-slate-400 text-xs uppercase mb-1">Combat Performance</p>
               <p className="text-4xl font-bold text-white mb-4">{player.score.toLocaleString()}</p>
               <div className="flex justify-around text-xs font-mono">
                  <div><p className="text-red-500">KILLS</p><p>{player.kills}</p></div>
                  <div><p className="text-red-500">WAVE</p><p>{gameState.wave}</p></div>
               </div>
            </div>

            <button 
              onClick={startGame}
              className="px-10 py-4 bg-white text-red-950 font-black rounded-full hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
            >
              Request Reinforcements
            </button>
          </div>
        )}

        {/* HUD - HP Bar */}
        {gameState.isPlaying && !gameState.isGameOver && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center">
            <div className="w-72 h-4 bg-black/80 border border-slate-700 rounded-full overflow-hidden backdrop-blur-md p-0.5">
              <div 
                className="h-full bg-gradient-to-r from-red-600 via-yellow-500 to-green-500 transition-all duration-300 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                style={{ width: `${(player.hp / player.maxHp) * 100}%` }}
              />
            </div>
            <div className="mt-1 text-[9px] font-black text-white uppercase tracking-[0.3em] opacity-80">
              VITALITY STATUS: {Math.ceil((player.hp / player.maxHp) * 100)}%
            </div>
          </div>
        )}
      </div>

      {/* Control Legend */}
      <div className="mt-6 flex gap-10 text-[10px] font-black uppercase tracking-widest text-slate-600">
        <div className="flex items-center gap-2"><span className="text-white bg-slate-800 px-2 py-1 rounded">WASD</span> Movement</div>
        <div className="flex items-center gap-2"><span className="text-white bg-slate-800 px-2 py-1 rounded">J</span> Melee Attack</div>
        <div className="flex items-center gap-2"><span className="text-white bg-slate-800 px-2 py-1 rounded">ESC</span> Pause</div>
      </div>
    </div>
  );
};

export default App;
