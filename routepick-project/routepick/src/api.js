export async function loadDB(){
  const r=await fetch("/api/data");
  const ct=r.headers.get("content-type")||"";
  if(!ct.includes("json"))throw new Error("/api/data 를 찾을 수 없어요 (api 폴더/Root Directory 확인)");
  const j=await r.json();
  if(!r.ok)throw new Error(j.error||("서버 오류 "+r.status));
  if(!j.TV?.length)throw new Error("travels 테이블에 행이 없어요");
  return {db:j,source:"Superhuman Docs"};
}
export const logDownload=(travel_id,download_type)=>fetch("/api/download",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({travel_id,download_type})}).catch(()=>{});
