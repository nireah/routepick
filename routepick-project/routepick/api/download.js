import {getRow,send,TABLES} from "./_coda.js";
// 다운로드 기록 저장 + travels.download_count 서버 갱신 (토큰에 쓰기 권한 필요)
export default async function handler(req,res){
  if(req.method!=="POST")return res.status(405).end();
  try{
    const {travel_id,download_type}=req.body||{};
    if(!["PDF","Excel"].includes(download_type))return res.status(400).json({error:"invalid type"});
    const t=await getRow(TABLES.travels,travel_id);
    const cells=[["label",`${t.name} ${download_type}`],["travel_id",t.name],["download_type",download_type],["downloaded_at",new Date().toISOString()]].map(([column,value])=>({column,value}));
    await send(`tables/${encodeURIComponent(TABLES.download_histories)}/rows`,{rows:[{cells}]});
    await send(`tables/${encodeURIComponent(TABLES.travels)}/rows/${encodeURIComponent(travel_id)}`,{row:{cells:[{column:"download_count",value:(Number(t.values.download_count)||0)+1}]}},"PUT");
    res.status(200).json({ok:true});
  }catch(e){res.status(500).json({error:String(e.message)})}
}
