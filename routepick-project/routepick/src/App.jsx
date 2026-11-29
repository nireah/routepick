import {createContext,useContext,useEffect,useState} from "react";
import {createPortal} from "react-dom";
import * as XLSX from "xlsx";
import {loadDB,logDownload} from "./api.js";
const GP=["#7b2ff7,#ff4d8d","#00c6ff,#7b2ff7","#ff9a44,#ff4d8d","#11998e,#38ef7d","#f7971e,#ffd200","#5f2c82,#49a09d"];
import "./styles.css";

const Ctx=createContext();const useC=()=>useContext(Ctx);
const by=(a,id)=>a.find(x=>x.id===id);
const sec=t=>String(t||"0").split(":").reduce((a,b)=>a*60+ +b,0);
const mmss=t=>Math.floor(sec(t)/60)+":"+String(sec(t)%60).padStart(2,"0");
const gr=s=>{let h=0;for(const c of String(s))h+=c.charCodeAt(0);return `linear-gradient(150deg,${GP[h%GP.length]})`};
const bg=(o,k="cover_image")=>o[k]?`center/cover url("${o[k]}")`:gr(o.id);
const n=x=>x>=10000?(x/10000).toFixed(1)+"만":Number(x).toLocaleString();
const sched=(db,id)=>db.SC.filter(s=>s.travel_id===id).sort((a,b)=>a.day-b.day||a.order-b.order);
const vlink=(t,s)=>`${t.video_url}${t.video_url.includes("?")?"&":"?"}t=${sec(s.video_timestamp)}s`;
const cn=(db,t)=>by(db.CR,t.creator_id)?.name||"";
function usePersist(k,d){
  const [v,s]=useState(()=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}});
  useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},[k,v]);
  return [v,s];
}

/* ---------- 재사용 컴포넌트 ---------- */
const Tags=({t})=>{const {db}=useC();return t.tag_ids.map(i=>by(db.TG,i)&&<span className="tg" key={i}>#{by(db.TG,i).name}</span>)};
function Card({t,i,rk}){const {db,go}=useC();
  return <div className="card" onClick={()=>go("travel",t.id)}><div className="po" style={{background:bg(t)}}>{rk&&<span className="rk">{i+1}</span>}</div><h4>{t.title}</h4><p>{cn(db,t)} · {t.city}</p></div>}
function Li({t}){const {db,go}=useC();
  return <div className="li" onClick={()=>go("travel",t.id)}><div className="th" style={{background:bg(t)}}/><div><h3>{t.title}</h3><p>{cn(db,t)} · {t.country} {t.city} · {t.travel_days}일</p><p style={{marginTop:4}}><Tags t={t}/></p></div></div>}
const Head=({o,k,children})=>{const {back}=useC();return <><div className="dh" style={{background:bg(o,k)}}><button className="bk" onClick={back}>‹</button>{children}</div></>};
const Chips=({k,items})=>{const {f,setF}=useC();return <div className="wrap">{items.map(([v,l])=><button key={v} className={"chip"+(f[k]===v?" on":"")} onClick={()=>setF({...f,[k]:f[k]===v?"":v})}>{l}</button>)}</div>};

/* ---------- 화면 ---------- */
function Home(){const {db,go,pickFilter}=useC();const [sort,setSort]=useState("pop");
  const pop=[...db.TV].sort((a,b)=>b.view_count-a.view_count),h=pop[0];
  const list=sort==="pop"?pop:[...db.TV].sort((a,b)=>b.published_at.localeCompare(a.published_at));
  if(!h)return <div className="empty">등록된 여행이 없어요</div>;
  return <>
    <div className="top"><div className="logo">Route<b>Pick</b></div><span>🔍</span></div>
    <div className="hero" style={{background:bg(h)}} onClick={()=>go("travel",h.id)}><span className="tag">{cn(db,h)}</span><h1>{h.title}</h1>
      <div className="meta">{h.travel_days-1}박 {h.travel_days}일 · 방문 장소 {sched(db,h.id).length}곳 · {h.country} {h.city}</div><div className="row"><button className="btn p">▶ 여행 보기</button></div></div>
    <div className="sec"><h2>{sort==="pop"?"인기 여행 콘텐츠":"최신 여행 콘텐츠"}<span>
      <button className={"chip"+(sort==="pop"?" on":"")} onClick={()=>setSort("pop")}>인기순</button> <button className={"chip"+(sort==="new"?" on":"")} onClick={()=>setSort("new")}>최신순</button></span></h2>
      <div className="hs">{list.map((t,i)=><Card key={t.id} t={t} i={i} rk={sort==="pop"}/>)}</div></div>
    <div className="sec"><h2>채널별 여행</h2><div className="hs">{db.CR.map(c=><div className="ch" key={c.id} onClick={()=>go("creator",c.id)}><i style={{background:bg(c,"thumbnail")}}/>{c.name}<small>여행 {db.TV.filter(t=>t.creator_id===c.id).length}편</small></div>)}</div></div>
    <div className="sec"><h2>지역별 여행</h2><div className="hs">{[...new Set(db.TV.map(t=>t.country))].map(c=><div className="tile" key={c} style={{background:gr(c)}} onClick={()=>pickFilter("co",c)}>{c}<small>{db.TV.filter(t=>t.country===c).length}편</small></div>)}</div></div>
    <div className="sec"><h2>테마별 여행</h2><div className="hs">{db.TG.map(g=><button className="chip" key={g.id} onClick={()=>pickFilter("tg",g.id)}>#{g.name}</button>)}</div></div></>}

function Explore(){const {db,f,setF}=useC();
  const r=db.TV.filter(t=>(!f.q||(t.title+t.city+t.country+sched(db,t.id).map(s=>by(db.PL,s.place_id)?.name).join()).includes(f.q))&&(!f.c||t.creator_id===f.c)&&(!f.co||t.country===f.co)&&(!f.tg||t.tag_ids.includes(f.tg)));
  return <div className="pad"><h1>탐색</h1><input className="search" placeholder="여행, 도시, 장소 검색" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/>
    <div className="fl">채널</div><Chips k="c" items={db.CR.map(c=>[c.id,c.name])}/>
    <div className="fl">국가</div><Chips k="co" items={[...new Set(db.TV.map(t=>t.country))].map(c=>[c,c])}/>
    <div className="fl">태그</div><Chips k="tg" items={db.TG.map(g=>[g.id,"#"+g.name])}/>
    <div className="fl">검색 결과 {r.length}편</div>{r.map(t=><Li key={t.id} t={t}/>)}{!r.length&&<div className="empty">조건에 맞는 여행이 없어요</div>}</div>}

function Creator({id}){const {db}=useC();const c=by(db.CR,id),ts=db.TV.filter(t=>t.creator_id===id);
  return <><Head o={c} k="thumbnail"/><div className="dt"><span className="ct">{c.type}</span><h1>{c.name}</h1></div><p className="ds">{c.description}</p>
    <div className="mt">여행 {ts.length}편 {c.link&&<a className="mini" href={c.link} target="_blank" rel="noopener noreferrer">원본 채널 ↗</a>}</div><div className="tp">{ts.map(t=><Li key={t.id} t={t}/>)}</div></>}

function Place({id}){const {db,go}=useC();const p=by(db.PL,id),ap=db.SC.filter(s=>s.place_id===id);
  return <><Head o={p}/><div className="dt"><span className="ct">{p.category}</span><h1>{p.name}</h1></div><p className="ds">{p.description}</p>
    <div className="tp"><div className="kv"><span>주소</span>{p.address}</div><div className="kv"><span>지역</span>{p.country} {p.city}</div><div className="kv"><span>좌표</span>{p.latitude.toFixed(6)}, {p.longitude.toFixed(6)}</div>{p.phone&&<div className="kv"><span>전화</span>{p.phone}</div>}
      <a className="mini" href={p.google_maps_url} target="_blank" rel="noopener noreferrer">📍 구글맵</a>{p.website_url&&<a className="mini" href={p.website_url} target="_blank" rel="noopener noreferrer">↗ 웹사이트</a>}
      <div className="cat" style={{marginTop:20}}>이 장소가 나온 여행</div>
      {ap.map(s=>{const t=by(db.TV,s.travel_id);return t&&<div className="li" key={s.id} onClick={()=>go("travel",t.id)}><div className="th" style={{background:bg(t),height:56}}/><div><h3>{t.title}</h3><p>DAY {s.day} · {s.arrival_time} · ▶ {mmss(s.video_timestamp)}</p></div></div>})}</div></>}

function MapTab({t,rows}){const {go}=useC();
  const la=rows.map(r=>r.p.latitude),lo=rows.map(r=>r.p.longitude),mn=a=>Math.min(...a),mx=a=>Math.max(...a);
  const X=v=>Math.round(30+(v-mn(lo))/((mx(lo)-mn(lo))||1)*280),Y=v=>Math.round(200-(v-mn(la))/((mx(la)-mn(la))||1)*170);
  return <><div className="map"><svg viewBox="0 0 340 230" width="100%"><path d="M0 120Q110 90 340 130M150 0Q170 110 130 230" stroke="#272733" strokeWidth="7" fill="none"/>
    <polyline points={rows.map(r=>X(r.p.longitude)+","+Y(r.p.latitude)).join(" ")} fill="none" stroke="#b36bff" strokeWidth="3" strokeDasharray="6 5" strokeLinejoin="round"/>
    {rows.map((r,i)=><g key={r.s.id} style={{cursor:"pointer"}} onClick={()=>go("place",r.p.id)}><circle cx={X(r.p.longitude)} cy={Y(r.p.latitude)} r="12" fill="#b36bff" stroke="#07070b" strokeWidth="2"/><text x={X(r.p.longitude)} y={Y(r.p.latitude)+4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{i+1}</text></g>)}</svg></div>
    <div style={{marginTop:10}}>{rows.map((r,i)=><div className="mp" key={r.s.id} onClick={()=>go("place",r.p.id)}><div className="num">{i+1}</div><div><b>{r.p.name}</b><p>{r.p.category} · DAY {r.s.day}</p></div></div>)}</div></>}

function SchTab({t,rows}){const {go}=useC();
  return [...new Set(rows.map(r=>r.s.day))].map(d=><div key={d}><div className="day">DAY {d}</div><div className="tl">{rows.filter(r=>r.s.day===d).map(({s,p})=>
    <div className="ti" key={s.id}><time>{s.arrival_time}{s.departure_time&&" – "+s.departure_time}</time><h3>{p.name}</h3><p>{p.address}</p>{s.memo&&<p style={{marginTop:4,color:"#ccc"}}>{s.memo}</p>}
      <a className="mini" href={p.google_maps_url} target="_blank" rel="noopener noreferrer">📍 지도 보기</a>{t.video_url&&<a className="mini" href={vlink(t,s)} target="_blank" rel="noopener noreferrer">▶ 영상 {mmss(s.video_timestamp)}</a>}<span className="mini" onClick={()=>go("place",p.id)}>장소 상세</span></div>)}</div></div>)}

function PlTab({rows}){const {go}=useC();
  return [...new Set(rows.map(r=>r.p.category))].map(c=><div key={c}><div className="cat">{c}</div>{rows.filter(r=>r.p.category===c).map(({p})=>
    <div className="pc" key={p.id} onClick={()=>go("place",p.id)}><div className="th" style={{background:bg(p)}}/><div><h3>{p.name}</h3><p>{p.description}</p><p>{p.address}</p></div></div>)}</div>)}

const xlsxRows=rows=>rows.map(({s,p})=>({"날짜":`DAY ${s.day}`,"시간":s.arrival_time,"장소":p.name,"카테고리":p.category,"주소":p.address,"메모":s.memo,"링크":p.google_maps_url}));
function exportXlsx(t,rows){const ws=XLSX.utils.json_to_sheet(xlsxRows(rows));ws["!cols"]=[8,8,22,10,34,24,40].map(wch=>({wch}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"일정");XLSX.writeFile(wb,`${t.title}.xlsx`)}

function DlTab({t,rows,download}){
  return <><div className="dl"><h3>📄 PDF 여행 가이드</h3><p>인쇄 창에서 'PDF로 저장'을 선택하면 여행사 일정표 형태의 문서가 저장됩니다.</p><ul><li>여행 제목 · 채널 · 기간</li><li>날짜별 상세 일정 ({rows.length}개 방문지)</li></ul><button className="btn" onClick={()=>download("PDF")}>PDF 다운로드</button></div>
    <div className="dl"><h3>📊 Excel 일정표</h3><p>직접 수정할 수 있는 여행 계획표(.xlsx)입니다.</p><div style={{overflowX:"auto",margin:"10px 0"}}><table><thead><tr>{["날짜","시간","장소","카테고리","주소","메모","링크"].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{xlsxRows(rows).map((r,i)=><tr key={i}>{Object.values(r).map((v,j)=><td key={j}>{j===6?"구글맵":v}</td>)}</tr>)}</tbody></table></div><button className="btn" onClick={()=>download("Excel")}>Excel 다운로드</button></div></>}

function PrintSheet({t,rows}){const {db}=useC();
  return createPortal(<div className="sheet"><h1>{t.title}</h1><div className="sub">{cn(db,t)} · {t.country} {t.city} · {t.travel_days-1}박 {t.travel_days}일</div><p style={{margin:"10px 0"}}>{t.description}</p>
    {[...new Set(rows.map(r=>r.s.day))].map(d=><div key={d}><h2>DAY {d}</h2><table><thead><tr><th>시간</th><th>장소</th><th>분류</th><th>주소</th><th>메모</th></tr></thead>
      <tbody>{rows.filter(r=>r.s.day===d).map(({s,p})=><tr key={s.id}><td>{s.arrival_time}</td><td>{p.name}</td><td>{p.category}</td><td>{p.address}</td><td>{s.memo}</td></tr>)}</tbody></table></div>)}</div>,document.body)}

function Travel({id}){const {db,fav,toggleFav,vc,hist,addHist,toast,loadedAt}=useC();const [tb,setTb]=useState(0);
  const t=by(db.TV,id),c=by(db.CR,t.creator_id),f=fav.includes(id);
  const rows=sched(db,id).map(s=>({s,p:by(db.PL,s.place_id)})).filter(r=>r.p);
  const download=type=>{type==="Excel"?exportXlsx(t,rows):setTimeout(()=>window.print(),50);
    addHist({id:"h"+Date.now(),label:`${t.title} ${type}`,travel_id:id,download_type:type,downloaded_at:new Date().toISOString(),ts:Date.now()});logDownload(id,type);toast(`${type} 다운로드를 시작했어요`)};
  const dlCount=t.download_count+hist.filter(h=>h.travel_id===id&&h.ts>loadedAt).length;
  const Tab=[MapTab,SchTab,PlTab,DlTab][tb];
  return <><Head o={t}><button className="bk hr" onClick={()=>toggleFav(id)}>{f?"♥":"♡"}</button></Head>
    <div className="dt">{c&&<ContextLink c={c}/>}<h1>{t.title}</h1><div><Tags t={t}/></div></div>
    <div className="stats"><div>기간<b>{t.travel_days-1}박 {t.travel_days}일</b></div><div>방문 장소<b>{rows.length}곳</b></div><div>국가/도시<b>{t.country}·{t.city}</b></div></div>
    <p className="ds">{t.description}</p>
    <div className="mt">조회 {n(t.view_count+(vc[id]||0))} · 즐겨찾기 {n(t.favorite_count+(f?1:0))} · 다운로드 {n(dlCount)} · {t.published_at} {t.video_url&&<a className="mini" style={{margin:0}} href={t.video_url} target="_blank" rel="noopener noreferrer">원본 영상 ↗</a>}</div>
    <div className="tabs">{["지도","일정","장소","다운로드"].map((x,i)=><div key={x} className={i===tb?"on":""} onClick={()=>setTb(i)}>{x}</div>)}</div>
    <div className="tp"><Tab t={t} rows={rows} download={download}/></div><PrintSheet t={t} rows={rows}/></>}
const ContextLink=({c})=>{const {go}=useC();return <span className="ct" onClick={()=>go("creator",c.id)}>{c.name} ›</span>};

function Saved(){const {db,fav}=useC();const ts=db.TV.filter(t=>fav.includes(t.id));
  return <div className="pad"><h1>저장</h1>{ts.map(t=><Li key={t.id} t={t}/>)}{!ts.length&&<div className="empty">저장한 여행이 없어요<br/>상세 화면에서 ♡를 눌러 저장해 보세요</div>}</div>}
function My(){const {fav,hist,src}=useC();
  return <div className="pad"><h1>MY</h1><div className="li" style={{cursor:"default"}}><div className="th" style={{width:56,height:56,borderRadius:"50%",background:"var(--gr)"}}/><div><h3>여행자님</h3><p>저장 {fav.length}편 · 다운로드 {hist.length}건</p></div></div>
    <div className="cat" style={{marginTop:22}}>다운로드 기록</div>{hist.map(h=><div className="li" key={h.id} style={{cursor:"default"}}><div><h3>{h.label}</h3><p>{h.download_type} · {new Date(h.downloaded_at).toLocaleString("ko-KR")}</p></div></div>)}{!hist.length&&<div className="empty">아직 다운로드 기록이 없어요</div>}
    <p className="mt" style={{padding:"16px 0 0"}}>데이터 소스: {src}<br/>로그인 기능 추가 시 users, favorites 테이블로 이전됩니다.</p></div>}

/* ---------- App ---------- */
export default function App(){
  const [db,setDb]=useState(null),[src,setSrc]=useState(""),[err,setErr]=useState(""),[loadedAt,setLoadedAt]=useState(0);
  const [tab,setTab]=useState("home"),[stack,setStack]=useState([]),[f,setF]=useState({q:"",c:"",co:"",tg:""});
  const [fav,setFav]=usePersist("fav",[]),[hist,setHist]=usePersist("hist",[]),[vc,setVc]=usePersist("vc",{});
  const [msg,setMsg]=useState("");
  useEffect(()=>{loadDB().then(r=>{setDb(r.db);setSrc(r.source);setLoadedAt(Date.now())}).catch(e=>setErr(String(e.message)))},[]);
  useEffect(()=>{window.scrollTo(0,0)},[tab,stack.length]);
  const toast=m=>{setMsg(m);setTimeout(()=>setMsg(""),1800)};
  const ctx={db,src,loadedAt,f,setF,fav,hist,vc,toast,
    go:(k,id)=>{if(k==="travel")setVc(v=>({...v,[id]:(v[id]||0)+1}));setStack(s=>[...s,[k,id]])},
    back:()=>setStack(s=>s.slice(0,-1)),
    pickFilter:(k,v)=>{setF({q:"",c:"",co:"",tg:"",[k]:v});setStack([]);setTab("explore")},
    toggleFav:id=>{setFav(a=>a.includes(id)?a.filter(x=>x!==id):[...a,id])},
    addHist:h=>setHist(a=>[h,...a])};
  const top=stack[stack.length-1],V={travel:Travel,creator:Creator,place:Place},T={home:Home,explore:Explore,saved:Saved,my:My};
  const View=top?V[top[0]]:T[tab];
  return <Ctx.Provider value={ctx}><div id="app">{db?<View id={top?.[1]}/>:err?<div className="empty" style={{padding:"80px 20px"}}>⚠ 데이터를 불러오지 못했어요<br/><span style={{fontSize:12,wordBreak:"break-all"}}>{err}</span><br/><br/><button className="btn p" onClick={()=>location.reload()}>다시 시도</button></div>:<div className="empty">불러오는 중…</div>}
    <div className="nav">{[["home","🏠","홈"],["explore","🔎","탐색"],["saved","🔖","저장"],["my","👤","MY"]].map(([k,e,l])=><div key={k} className={tab===k?"on":""} onClick={()=>{setTab(k);setStack([])}}><span>{e}</span>{l}</div>)}</div></div>
    <div className={"toast"+(msg?" on":"")}>{msg}</div></Ctx.Provider>}
