import {rows,TABLES} from "./_coda.js";
// simple 포맷에서 Relation 컬럼은 '표시 이름' 문자열(또는 배열)로 온다 → 이름으로 행 ID를 찾는다.
const arr=v=>Array.isArray(v)?v:v?String(v).split(/\s*,\s*/):[];
const nm=v=>(v&&typeof v==="object"?v.name||v.rowId:v);
const hm=x=>{const m=String(x||"").match(/(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,"0")+":"+m[2]:""};
const ts=x=>typeof x==="number"?[x/3600,(x%3600)/60,x%60].map(k=>String(Math.floor(k)).padStart(2,"0")).join(":"):String(x||"00:00:00");
const num=x=>Number(x)||0;
export default async function handler(req,res){
  if(!process.env.CODA_API_TOKEN||!process.env.CODA_DOC_ID)return res.status(500).json({error:"환경변수 CODA_API_TOKEN / CODA_DOC_ID 가 설정되지 않았어요 (설정 후 재배포 필요)"});
  try{
    const [c,t,s,p,g]=await Promise.all(["creators","travels","travel_schedules","places","tags"].map(k=>rows(TABLES[k])));
    const idOf=list=>new Map(list.map(r=>[r.name,r.id]));
    const cid=idOf(c),tid=idOf(t),pid=idOf(p),gid=idOf(g);
    const v=r=>r.values;
    const db={
      TG:g.map(r=>({id:r.id,name:r.name})),
      CR:c.map(r=>({id:r.id,name:r.name,type:v(r).type||"",thumbnail:v(r).thumbnail||"",description:v(r).description||"",link:v(r).link||""})),
      PL:p.map(r=>({id:r.id,name:r.name,category:v(r).category||"",country:v(r).country||"",city:v(r).city||"",address:v(r).address||"",latitude:num(v(r).latitude),longitude:num(v(r).longitude),google_maps_url:v(r).google_maps_url||`https://www.google.com/maps?q=${v(r).latitude},${v(r).longitude}`,website_url:v(r).website_url||"",phone:v(r).phone||"",description:v(r).description||""})),
      TV:t.map(r=>({id:r.id,title:r.name,creator_id:cid.get(nm(v(r).creator_id)),country:v(r).country||"",city:v(r).city||"",cover_image:v(r).cover_image||"",travel_days:num(v(r).travel_days),video_url:v(r).video_url||"",published_at:String(v(r).published_at||"").slice(0,10),description:v(r).description||"",view_count:num(v(r).view_count),favorite_count:num(v(r).favorite_count),download_count:num(v(r).download_count),tag_ids:arr(v(r).tag_ids).map(x=>gid.get(nm(x))).filter(Boolean)})),
      SC:s.map(r=>({id:r.id,travel_id:tid.get(nm(v(r).travel_id)),place_id:pid.get(nm(v(r).place_id)),day:num(v(r).day),order:num(v(r).order),arrival_time:hm(v(r).arrival_time),departure_time:hm(v(r).departure_time),video_timestamp:ts(v(r).video_timestamp),memo:v(r).memo||""})).filter(x=>x.travel_id&&x.place_id),
    };
    res.setHeader("Cache-Control","s-maxage=300, stale-while-revalidate=600");
    res.status(200).json(db);
  }catch(e){res.status(500).json({error:String(e.message)})}
}
