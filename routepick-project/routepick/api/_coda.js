const B="https://coda.io/apis/v1";
const H=()=>({Authorization:`Bearer ${process.env.CODA_API_TOKEN}`,"Content-Type":"application/json"});
const D=()=>process.env.CODA_DOC_ID;
export async function rows(table){
  const out=[];let tok="";
  do{
    const u=`${B}/docs/${D()}/tables/${encodeURIComponent(table)}/rows?useColumnNames=true&valueFormat=simple&limit=200${tok?`&pageToken=${encodeURIComponent(tok)}`:""}`;
    const r=await fetch(u,{headers:H()});
    if(!r.ok)throw new Error(`${table}: ${r.status}`);
    const j=await r.json();out.push(...j.items);tok=j.nextPageToken;
  }while(tok);
  return out;
}
export const getRow=async(table,id)=>{
  const r=await fetch(`${B}/docs/${D()}/tables/${table}/rows/${encodeURIComponent(id)}?useColumnNames=true&valueFormat=simple`,{headers:H()});
  if(!r.ok)throw new Error(`${table}/${id}: ${r.status}`);return r.json();
};
export const send=(path,body,method="POST")=>fetch(`${B}/docs/${D()}/${path}`,{method,headers:H(),body:JSON.stringify(body)});
