const B="https://coda.io/apis/v1";
// ▼ 테이블 이름 대신 ID(예: "grid-AbCdEf")를 쓰려면 아래 값을 바꾸세요. 기본값은 테이블 이름입니다.
export const TABLES={
  creators:"grid-EB5S-An39K",
  travels:"grid-6ZJDGFVGVP",
  travel_schedules:"grid-dpdvXCzkN8",
  places:"grid--coiTKEsyt",
  tags:"grid-k3Mmrx0eKK",
  download_histories:"grid-hyh-2M2YTc",
};
const H=()=>({Authorization:`Bearer ${process.env.CODA_API_TOKEN}`,"Content-Type":"application/json"});
const D=()=>process.env.CODA_DOC_ID;
export async function rows(table){
  const out=[];let tok="";
  do{
    const u=`${B}/docs/${D()}/tables/${encodeURIComponent(table)}/rows?useColumnNames=true&valueFormat=simple&limit=200${tok?`&pageToken=${encodeURIComponent(tok)}`:""}`;
    const r=await fetch(u,{headers:H()});
    if(!r.ok)throw new Error(`테이블 '${table}' 조회 실패 (${r.status}): ${(await r.text()).slice(0,200)}`);
    const j=await r.json();out.push(...j.items);tok=j.nextPageToken;
  }while(tok);
  return out;
}
export const getRow=async(table,id)=>{
  const r=await fetch(`${B}/docs/${D()}/tables/${encodeURIComponent(table)}/rows/${encodeURIComponent(id)}?useColumnNames=true&valueFormat=simple`,{headers:H()});
  if(!r.ok)throw new Error(`${table}/${id}: ${r.status}`);return r.json();
};
export const send=(path,body,method="POST")=>fetch(`${B}/docs/${D()}/${path}`,{method,headers:H(),body:JSON.stringify(body)});
export async function listTables(){
  const r=await fetch(`${B}/docs/${D()}/tables?limit=100`,{headers:H()});
  if(!r.ok)throw new Error(`테이블 목록 조회 실패 (${r.status}): ${(await r.text()).slice(0,200)}`);
  return (await r.json()).items.map(t=>({name:t.name,id:t.id,type:t.tableType}));
}
