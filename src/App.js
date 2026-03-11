import { useState, useRef, useEffect, useCallback } from "react";

const TILES = [
  { id: 0, name: 'Vuoto', color: '#080810' },
  { id: 1, name: 'Pavimento', color: '#4a4858' },
  { id: 2, name: 'Muro', color: '#1a1825' },
  { id: 3, name: 'Erba', color: '#2d6b28' },
  { id: 4, name: 'Acqua', color: '#1a4aaa' },
  { id: 5, name: 'Foresta', color: '#1a4d15' },
  { id: 6, name: 'Montagna', color: '#5a5868' },
  { id: 7, name: 'Sabbia', color: '#c4a55a' },
  { id: 8, name: 'Lava', color: '#c04010' },
  { id: 9, name: 'Sentiero', color: '#7a6a4a' },
  { id: 10, name: 'Legno', color: '#6a4a2a' },
  { id: 11, name: 'Acque Prof.', color: '#0a1560' },
  { id: 12, name: 'Neve', color: '#ccd8e8' },
  { id: 13, name: 'Pietra Scura', color: '#2e2c3a' },
];

const OBJECTS = [
  { id: 'door', name: 'Porta', symbol: '🚪' },
  { id: 'lockedDoor', name: 'Porta Chiusa', symbol: '🔒' },
  { id: 'stairsUp', name: 'Scale ↑', symbol: '⬆️' },
  { id: 'stairsDown', name: 'Scale ↓', symbol: '⬇️' },
  { id: 'treasure', name: 'Tesoro', symbol: '💰' },
  { id: 'chest', name: 'Forziere', symbol: '📦' },
  { id: 'monster', name: 'Mostro', symbol: '👹' },
  { id: 'trap', name: 'Trappola', symbol: '⚠️' },
  { id: 'pillar', name: 'Pilastro', symbol: '🏛️' },
  { id: 'altar', name: 'Altare', symbol: '🗿' },
  { id: 'npc', name: 'PNG', symbol: '🧙' },
  { id: 'campfire', name: 'Fuoco', symbol: '🔥' },
];

const TILE_SIZE = 32;
const DEFAULT_ROWS = 20;
const DEFAULT_COLS = 30;

function createEmptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => new Array(cols).fill(0));
}

function drawTileOnCanvas(ctx, tileId, x, y, size) {
  const tile = TILES[tileId] || TILES[0];
  ctx.fillStyle = tile.color;
  ctx.fillRect(x, y, size, size);
  if (tileId === 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x, y, size / 2, size / 2);
    ctx.fillRect(x + size / 2, y + size / 2, size / 2, size / 2);
  }
  if (tileId === 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
    ctx.fillStyle = 'rgba(120,115,140,0.12)';
    ctx.fillRect(x, y, size, 2);
    ctx.fillRect(x, y, 2, size);
  }
  if (tileId === 3) {
    ctx.fillStyle = 'rgba(0,80,0,0.25)';
    ctx.beginPath(); ctx.arc(x + size*0.3, y + size*0.6, size*0.1, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + size*0.65, y + size*0.4, size*0.08, 0, Math.PI*2); ctx.fill();
  }
  if (tileId === 4 || tileId === 11) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(x + size*0.1, y + size*0.35, size*0.75, size*0.1);
    ctx.fillRect(x + size*0.05, y + size*0.65, size*0.55, size*0.08);
  }
  if (tileId === 5) {
    ctx.fillStyle = 'rgba(0,30,0,0.45)';
    ctx.beginPath(); ctx.arc(x + size/2, y + size/2, size*0.35, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(80,180,60,0.15)';
    ctx.beginPath(); ctx.arc(x + size*0.4, y + size*0.4, size*0.15, 0, Math.PI*2); ctx.fill();
  }
  if (tileId === 6) {
    ctx.fillStyle = 'rgba(200,200,220,0.28)';
    ctx.beginPath(); ctx.moveTo(x+size*0.15,y+size*0.95); ctx.lineTo(x+size*0.5,y+size*0.1); ctx.lineTo(x+size*0.85,y+size*0.95); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(x+size*0.38,y+size*0.28); ctx.lineTo(x+size*0.5,y+size*0.1); ctx.lineTo(x+size*0.62,y+size*0.28); ctx.fill();
  }
  if (tileId === 8) {
    const g = ctx.createRadialGradient(x+size/2,y+size/2,0,x+size/2,y+size/2,size/2);
    g.addColorStop(0,'rgba(255,190,40,0.35)'); g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x,y,size,size);
  }
  if (tileId === 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + size*(0.1+i*0.3), y + size*0.3, size*0.05, size*0.4);
    }
  }
}

export default function DnDMapMaker() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 40, y: 40 });
  const isPaintingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const gridRef = useRef(null);
  const objectsRef = useRef([]);
  const toolRef = useRef('paint');
  const selectedTileRef = useRef(1);
  const selectedObjectRef = useRef('door');
  const brushSizeRef = useRef(1);
  const showGridRef = useRef(true);

  const [mapName, setMapName] = useState('La Cripta Oscura');
  const [grid, setGrid] = useState(() => createEmptyGrid(DEFAULT_ROWS, DEFAULT_COLS));
  const [objects, setObjects] = useState([]);
  const [selectedTile, setSelectedTile] = useState(1);
  const [selectedObject, setSelectedObject] = useState('door');
  const [tool, setTool] = useState('paint');
  const [brushSize, setBrushSize] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [activeTab, setActiveTab] = useState('tiles');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [mapRows, setMapRows] = useState(DEFAULT_ROWS);
  const [mapCols, setMapCols] = useState(DEFAULT_COLS);
  const [zoomDisplay, setZoomDisplay] = useState(100);

  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { objectsRef.current = objects; }, [objects]);
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { selectedTileRef.current = selectedTile; }, [selectedTile]);
  useEffect(() => { selectedObjectRef.current = selectedObject; }, [selectedObject]);
  useEffect(() => { brushSizeRef.current = brushSize; }, [brushSize]);
  useEffect(() => { showGridRef.current = showGrid; }, [showGrid]);

  const requestDraw = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const g = gridRef.current;
      if (!g) return;
      const rows = g.length;
      const cols = g[0]?.length || 0;
      const z = zoomRef.current;
      const { x: px, y: py } = panRef.current;
      const ts = TILE_SIZE * z;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Map border glow
      ctx.shadowColor = 'rgba(212,164,58,0.15)';
      ctx.shadowBlur = 20;
      ctx.strokeStyle = 'rgba(212,164,58,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 1, py - 1, cols * ts + 2, rows * ts + 2);
      ctx.shadowBlur = 0;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tx = c * ts + px, ty = r * ts + py;
          if (tx + ts < 0 || tx > canvas.width || ty + ts < 0 || ty > canvas.height) continue;
          drawTileOnCanvas(ctx, g[r][c], tx, ty, ts);
        }
      }

      if (showGridRef.current && ts > 6) {
        ctx.strokeStyle = 'rgba(212,164,58,0.09)';
        ctx.lineWidth = 0.5;
        for (let r = 0; r <= rows; r++) {
          ctx.beginPath(); ctx.moveTo(px, r * ts + py); ctx.lineTo(cols * ts + px, r * ts + py); ctx.stroke();
        }
        for (let c = 0; c <= cols; c++) {
          ctx.beginPath(); ctx.moveTo(c * ts + px, py); ctx.lineTo(c * ts + px, rows * ts + py); ctx.stroke();
        }
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const obj of objectsRef.current) {
        const tx = obj.c * ts + px + ts / 2, ty = obj.r * ts + py + ts / 2;
        if (tx < -ts || tx > canvas.width + ts || ty < -ts || ty > canvas.height + ts) continue;
        const objDef = OBJECTS.find(o => o.id === obj.type);
        if (objDef) { ctx.font = `${Math.max(8, ts * 0.65)}px serif`; ctx.fillText(objDef.symbol, tx, ty); }
      }
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      requestDraw();
    });
    ro.observe(canvas);
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    requestDraw();
    return () => ro.disconnect();
  }, [requestDraw]);

  useEffect(() => { requestDraw(); }, [grid, objects, showGrid, requestDraw]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        panRef.current = { x: 40, y: 40 };
        zoomRef.current = 1;
        setZoomDisplay(100);
        requestDraw();
      }
      if (e.key === 'p') setTool('paint');
      if (e.key === 'e') setTool('erase');
      if (e.key === 'f') setTool('fill');
      if (e.key === 'o') setTool('object');
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [requestDraw]);

  const getCell = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const z = zoomRef.current, { x: px, y: py } = panRef.current;
    return {
      r: Math.floor((clientY - rect.top - py) / (TILE_SIZE * z)),
      c: Math.floor((clientX - rect.left - px) / (TILE_SIZE * z)),
    };
  };

  const floodFill = (g, r, c, target, fill) => {
    if (target === fill) return g;
    const rows = g.length, cols = g[0].length;
    const newG = g.map(row => [...row]);
    const stack = [[r, c]];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      if (cr < 0 || cr >= rows || cc < 0 || cc >= cols || newG[cr][cc] !== target) continue;
      newG[cr][cc] = fill;
      stack.push([cr+1,cc],[cr-1,cc],[cr,cc+1],[cr,cc-1]);
    }
    return newG;
  };

  const applyTool = useCallback((r, c) => {
    const g = gridRef.current;
    if (!g) return;
    const rows = g.length, cols = g[0]?.length || 0;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const t = toolRef.current, tileId = selectedTileRef.current, bs = brushSizeRef.current;
    if (t === 'fill') { setGrid(prev => floodFill(prev, r, c, prev[r][c], tileId)); return; }
    if (t === 'object') {
      setObjects(prev => [...prev.filter(o => !(o.r === r && o.c === c)), { r, c, type: selectedObjectRef.current }]);
      return;
    }
    setGrid(prev => {
      const newG = prev.map(row => [...row]);
      const half = Math.floor(bs / 2);
      for (let dr = -half; dr <= half; dr++)
        for (let dc = -half; dc <= half; dc++) {
          const nr = r+dr, nc = c+dc;
          if (nr>=0&&nr<rows&&nc>=0&&nc<cols) newG[nr][nc] = t === 'erase' ? 0 : tileId;
        }
      return newG;
    });
    if (t === 'erase') {
      const half = Math.floor(bs / 2);
      setObjects(prev => prev.filter(o => !(o.r>=r-half&&o.r<=r+half&&o.c>=c-half&&o.c<=c+half)));
    }
  }, []);

  const onMouseDown = (e) => {
    if (e.button === 1 || e.button === 2) {
      isDraggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      e.preventDefault(); return;
    }
    isPaintingRef.current = true;
    const { r, c } = getCell(e.clientX, e.clientY);
    applyTool(r, c);
  };

  const onMouseMove = (e) => {
    if (isDraggingRef.current) {
      panRef.current = { x: panRef.current.x + e.clientX - lastMouseRef.current.x, y: panRef.current.y + e.clientY - lastMouseRef.current.y };
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      requestDraw(); return;
    }
    if (!isPaintingRef.current || toolRef.current === 'fill') return;
    const { r, c } = getCell(e.clientX, e.clientY);
    applyTool(r, c);
  };

  const onMouseUp = () => { isPaintingRef.current = false; isDraggingRef.current = false; };

  const onWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.88;
    zoomRef.current = Math.max(0.2, Math.min(6, zoomRef.current * factor));
    setZoomDisplay(Math.round(zoomRef.current * 100));
    requestDraw();
  };

  const generateWithAI = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true); setAiMessage('');
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          system: `Sei un esperto generatore di mappe per D&D 5e. Crea mappe dettagliate, interessanti e giocabili.
Rispondi SOLO con un oggetto JSON valido (senza markdown, senza backtick, senza commenti) con questa struttura esatta:
{"name":"Nome","description":"Descrizione atmosferica breve","grid":[[numeri]],"objects":[{"r":0,"c":0,"type":"tipo"}]}

Dimensioni: max 25 colonne x 18 righe. Min 10x10.
Tile ID: 0=vuoto, 1=pavimento pietra, 2=muro, 3=erba, 4=acqua, 5=foresta, 6=montagna, 7=sabbia, 8=lava, 9=sentiero, 10=legno, 11=acque profonde, 12=neve, 13=pietra scura
Oggetti validi: door, lockedDoor, stairsUp, stairsDown, treasure, chest, monster, trap, pillar, altar, npc, campfire

Regole design dungeon: usa 0 per spazio vuoto esterno, 2 per muri (spessore 1), 1 per pavimenti interni. Crea corridoi, stanze, aree interessanti.
Regole wilderness: usa terrain naturali variati, aggiungi sentieri e punti d'interesse.
Posiziona oggetti in modo logico e narrativamente interessante.`,
          messages: [{ role: "user", content: `Genera una mappa D&D per: ${aiPrompt}` }]
        })
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text||'').join('') || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON');
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.grid && Array.isArray(parsed.grid)) {
        setGrid(parsed.grid);
        setObjects(parsed.objects || []);
        if (parsed.name) setMapName(parsed.name);
        setMapRows(parsed.grid.length);
        setMapCols(parsed.grid[0]?.length || DEFAULT_COLS);
        setAiMessage(`✨ ${parsed.description || 'Mappa generata con successo!'}`);
        panRef.current = { x: 40, y: 40 };
        zoomRef.current = 1;
        setZoomDisplay(100);
      }
    } catch (err) {
      setAiMessage('❌ Errore nella generazione. Riprova con una descrizione diversa.');
    } finally { setAiLoading(false); }
  };

  const exportImage = () => {
    const canvas = canvasRef.current;
    const a = document.createElement('a');
    a.download = `${mapName}.png`; a.href = canvas.toDataURL(); a.click();
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ name: mapName, grid, objects }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.download = `${mapName}.json`; a.href = URL.createObjectURL(blob); a.click();
  };

  const S = {
    app: { display:'flex', height:'100vh', background:'#050508', fontFamily:"Georgia, 'Times New Roman', serif", color:'#c9b99a', overflow:'hidden' },
    sidebar: { width:230, background:'#0e0c18', borderRight:'1px solid rgba(212,164,58,0.18)', display:'flex', flexDirection:'column', overflowY:'auto' },
    header: { padding:'14px 14px 10px', borderBottom:'1px solid rgba(212,164,58,0.12)', background:'rgba(212,164,58,0.04)' },
    title: { fontSize:16, fontWeight:700, color:'#d4a43a', letterSpacing:2, marginBottom:8, textTransform:'uppercase' },
    nameInput: { width:'100%', boxSizing:'border-box', background:'rgba(0,0,0,0.35)', border:'1px solid rgba(212,164,58,0.22)', borderRadius:3, padding:'4px 7px', color:'#c9b99a', fontSize:12, fontFamily:'inherit' },
    tabs: { display:'flex', borderBottom:'1px solid rgba(212,164,58,0.12)' },
    tab: (active) => ({ flex:1, padding:'7px 2px', background: active ? 'rgba(212,164,58,0.12)' : 'transparent', border:'none', color: active ? '#d4a43a' : '#5a5060', cursor:'pointer', fontSize:10, textTransform:'uppercase', letterSpacing:0.5, fontFamily:'inherit' }),
    content: { flex:1, overflowY:'auto', padding:'10px' },
    sectionLabel: { fontSize:9, color:'#6a5a70', textTransform:'uppercase', letterSpacing:1.5, marginBottom:6, marginTop:4 },
    toolGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:4, marginBottom:10 },
    toolBtn: (active) => ({ padding:'7px 4px', background: active ? 'rgba(212,164,58,0.22)' : 'rgba(255,255,255,0.03)', border:`1px solid ${active ? 'rgba(212,164,58,0.55)' : 'rgba(255,255,255,0.07)'}`, borderRadius:4, color: active ? '#d4a43a' : '#9a8a7a', cursor:'pointer', fontSize:11, textAlign:'center', fontFamily:'inherit' }),
    tileGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:3 },
    tileBtn: (active) => ({ display:'flex', alignItems:'center', gap:5, padding:'5px 6px', background: active ? 'rgba(212,164,58,0.12)' : 'rgba(255,255,255,0.025)', border:`1px solid ${active ? 'rgba(212,164,58,0.45)' : 'rgba(255,255,255,0.06)'}`, borderRadius:3, color:'#c9b99a', cursor:'pointer', fontSize:10, fontFamily:'inherit', textAlign:'left' }),
    tileDot: (color) => ({ width:13, height:13, background:color, borderRadius:2, flexShrink:0, border:'1px solid rgba(255,255,255,0.1)' }),
    objBtn: (active) => ({ display:'flex', alignItems:'center', gap:5, padding:'5px 6px', background: active ? 'rgba(212,164,58,0.12)' : 'rgba(255,255,255,0.025)', border:`1px solid ${active ? 'rgba(212,164,58,0.45)' : 'rgba(255,255,255,0.06)'}`, borderRadius:3, color:'#c9b99a', cursor:'pointer', fontSize:10, fontFamily:'inherit' }),
    textarea: { width:'100%', boxSizing:'border-box', background:'rgba(0,0,0,0.3)', border:'1px solid rgba(212,164,58,0.2)', borderRadius:4, padding:8, color:'#c9b99a', fontSize:11, fontFamily:'inherit', resize:'vertical', lineHeight:1.6 },
    aiBtn: (loading) => ({ marginTop:10, width:'100%', padding:'9px 0', background: loading ? 'rgba(212,164,58,0.06)' : 'rgba(212,164,58,0.18)', border:'1px solid rgba(212,164,58,0.4)', borderRadius:4, color:'#d4a43a', cursor: loading ? 'wait' : 'pointer', fontSize:12, fontWeight:600, fontFamily:'inherit', letterSpacing:0.5 }),
    suggestion: { display:'block', width:'100%', textAlign:'left', marginTop:3, padding:'4px 7px', background:'rgba(212,164,58,0.04)', border:'1px solid rgba(212,164,58,0.12)', borderRadius:3, color:'#8a7a6a', cursor:'pointer', fontSize:10, fontFamily:'inherit' },
    aiMsg: { marginTop:8, padding:'8px 10px', background:'rgba(212,164,58,0.06)', border:'1px solid rgba(212,164,58,0.15)', borderRadius:4, fontSize:11, color:'#c9b99a', lineHeight:1.6 },
    actionBtn: (danger) => ({ display:'block', width:'100%', marginBottom:4, padding:'7px 0', background: danger ? 'rgba(180,40,40,0.1)' : 'rgba(212,164,58,0.1)', border:`1px solid ${danger ? 'rgba(180,40,40,0.3)' : 'rgba(212,164,58,0.3)'}`, borderRadius:3, color: danger ? '#c05050' : '#d4a43a', cursor:'pointer', fontSize:11, fontFamily:'inherit' }),
    numInput: { width:'100%', background:'rgba(0,0,0,0.3)', border:'1px solid rgba(212,164,58,0.2)', borderRadius:3, padding:'4px 6px', color:'#c9b99a', fontSize:11, boxSizing:'border-box' },
    help: { padding:'8px 10px', borderTop:'1px solid rgba(212,164,58,0.08)', fontSize:9, color:'#4a404e', lineHeight:1.7 },
    canvas: { width:'100%', height:'100%', display:'block' },
    hud: { position:'absolute', bottom:12, right:14, display:'flex', gap:8, alignItems:'center' },
    hudItem: { background:'rgba(0,0,0,0.7)', border:'1px solid rgba(212,164,58,0.18)', borderRadius:4, padding:'4px 9px', fontSize:10, color:'#7a6870' },
  };

  const TOOLS_LIST = [
    { id:'paint', label:'Dipingi', icon:'🖌️', key:'P' },
    { id:'erase', label:'Cancella', icon:'⬜', key:'E' },
    { id:'fill', label:'Riempi', icon:'🪣', key:'F' },
    { id:'object', label:'Oggetto', icon:'📍', key:'O' },
  ];

  const SUGGESTIONS = ['Un dungeon con boss finale', 'Una foresta con villaggio', 'Rovine sommerse', 'Caverne laviche con dragone', 'Fortezza nella neve'];

  return (
    <div style={S.app}>
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&display=swap" rel="stylesheet" />
      
      {/* Sidebar */}
      <div style={S.sidebar}>
        <div style={S.header}>
          <div style={{...S.title, fontFamily:"'Cinzel', Georgia, serif"}}>⚔️ DnD Mapper</div>
          <input value={mapName} onChange={e => setMapName(e.target.value)} style={S.nameInput} placeholder="Nome mappa..." />
        </div>

        <div style={S.tabs}>
          {[['tiles','🗺️ Terreno'],['objects','📦 Oggetti'],['ai','✨ AI'],['settings','⚙️']].map(([tab, label]) => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={S.tab(activeTab === tab)}>{label}</button>
          ))}
        </div>

        <div style={S.content}>
          {/* Tools - always visible */}
          <div style={S.sectionLabel}>Strumenti</div>
          <div style={S.toolGrid}>
            {TOOLS_LIST.map(t => (
              <button key={t.id} onClick={() => setTool(t.id)} style={S.toolBtn(tool === t.id)} title={`[${t.key}]`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          {(tool === 'paint' || tool === 'erase') && (
            <div style={{ marginBottom:10 }}>
              <div style={S.sectionLabel}>Pennello: {brushSize}×{brushSize}</div>
              <input type="range" min={1} max={5} value={brushSize} onChange={e => setBrushSize(+e.target.value)} style={{ width:'100%' }} />
            </div>
          )}

          {/* Tiles tab */}
          {activeTab === 'tiles' && (
            <>
              <div style={S.sectionLabel}>Tipo di Terreno</div>
              <div style={S.tileGrid}>
                {TILES.map(tile => (
                  <button key={tile.id} onClick={() => { setSelectedTile(tile.id); setTool('paint'); }} style={S.tileBtn(selectedTile === tile.id)}>
                    <span style={S.tileDot(tile.color)} />
                    <span>{tile.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Objects tab */}
          {activeTab === 'objects' && (
            <>
              <div style={S.sectionLabel}>Posiziona Oggetti</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:3 }}>
                {OBJECTS.map(obj => (
                  <button key={obj.id} onClick={() => { setSelectedObject(obj.id); setTool('object'); }} style={S.objBtn(selectedObject === obj.id && tool === 'object')}>
                    <span style={{ fontSize:14 }}>{obj.symbol}</span>
                    <span>{obj.name}</span>
                  </button>
                ))}
              </div>
              <div style={{ marginTop:8, fontSize:10, color:'#5a5060', lineHeight:1.5 }}>
                Seleziona un oggetto e clicca sulla mappa. Usa 🗑️ per cancellare.
              </div>
            </>
          )}

          {/* AI tab */}
          {activeTab === 'ai' && (
            <>
              <div style={S.sectionLabel}>Genera con AI</div>
              <div style={{ fontSize:11, color:'#8a7a7a', marginBottom:8, lineHeight:1.6 }}>
                Descrivi la mappa e l'AI la creerà automaticamente con terreno, stanze e oggetti.
              </div>
              <textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} rows={4}
                placeholder="Es: Un dungeon sotterraneo con 4 stanze, corridoi segreti e un drago alla fine..." style={S.textarea} />
              <div style={{ marginTop:6, ...S.sectionLabel }}>Suggerimenti rapidi</div>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => setAiPrompt(s)} style={S.suggestion}>› {s}</button>
              ))}
              <button onClick={generateWithAI} disabled={aiLoading} style={S.aiBtn(aiLoading)}>
                {aiLoading ? '⏳ Generando la mappa...' : '✨ Genera Mappa'}
              </button>
              {aiMessage && <div style={S.aiMsg}>{aiMessage}</div>}
            </>
          )}

          {/* Settings tab */}
          {activeTab === 'settings' && (
            <>
              <div style={S.sectionLabel}>Dimensioni Mappa</div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:4 }}>
                <span style={{ fontSize:10, color:'#8a7a7a', width:50, flexShrink:0 }}>Righe</span>
                <input type="number" min={5} max={50} value={mapRows} onChange={e => setMapRows(+e.target.value)} style={S.numInput} />
              </div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:8 }}>
                <span style={{ fontSize:10, color:'#8a7a7a', width:50, flexShrink:0 }}>Colonne</span>
                <input type="number" min={5} max={60} value={mapCols} onChange={e => setMapCols(+e.target.value)} style={S.numInput} />
              </div>
              <button onClick={() => { setGrid(prev => Array.from({length:mapRows},(_,r)=>Array.from({length:mapCols},(_,c)=>prev[r]?.[c]??0))); setObjects(prev=>prev.filter(o=>o.r<mapRows&&o.c<mapCols)); }} style={S.actionBtn(false)}>
                ↔️ Ridimensiona
              </button>

              <div style={{ marginTop:10, ...S.sectionLabel }}>Visualizzazione</div>
              <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', fontSize:11, marginBottom:10 }}>
                <input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} />
                Mostra griglia
              </label>

              <div style={S.sectionLabel}>Esporta</div>
              <button onClick={exportImage} style={S.actionBtn(false)}>📷 Esporta PNG</button>
              <button onClick={exportJSON} style={S.actionBtn(false)}>💾 Esporta JSON</button>
              <div style={{ marginTop:8, ...S.sectionLabel }}>Pericoloso</div>
              <button onClick={() => { setGrid(createEmptyGrid(mapRows,mapCols)); setObjects([]); }} style={S.actionBtn(true)}>
                🗑️ Cancella Tutto
              </button>
            </>
          )}
        </div>

        <div style={S.help}>
          🖌️ Click sx: disegna &nbsp;·&nbsp; 🖱️ Click dx/medio: sposta<br/>
          🔄 Rotella: zoom &nbsp;·&nbsp; [R]: reset vista<br/>
          [P] Dipingi · [E] Cancella · [F] Riempi · [O] Oggetto
        </div>
      </div>

      {/* Canvas */}
      <div ref={containerRef} style={{ flex:1, position:'relative', overflow:'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{ ...S.canvas, cursor: tool === 'erase' ? 'cell' : tool === 'fill' ? 'crosshair' : 'crosshair' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onWheel={onWheel}
          onContextMenu={e => e.preventDefault()}
        />
        <div style={S.hud}>
          <div style={S.hudItem}>
            {TILES[selectedTile] && <span style={{ display:'inline-block', width:8, height:8, background:TILES[selectedTile].color, borderRadius:1, marginRight:4, verticalAlign:'middle', border:'1px solid rgba(255,255,255,0.1)' }} />}
            {tool === 'object' ? OBJECTS.find(o=>o.id===selectedObject)?.symbol + ' ' + (OBJECTS.find(o=>o.id===selectedObject)?.name||'') : (TILES[selectedTile]?.name || '')}
          </div>
          <div style={S.hudItem}>🔍 {zoomDisplay}%</div>
          <div style={S.hudItem}>{grid.length} × {grid[0]?.length || 0}</div>
          <div style={S.hudItem}>{objects.length} oggetti</div>
        </div>
      </div>
    </div>
  );
}