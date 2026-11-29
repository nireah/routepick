import * as mock from "./mock.js";
export async function loadDB(){
  try{
    const r=await fetch("/api/data");if(!r.ok)throw new Error(r.status);
    return {db:await r.json(),source:"Superhuman Docs"};
  }catch(e){
    return {db:{TG:mock.TG,CR:mock.CR,PL:mock.PL,TV:mock.TV,SC:mock.SC},source:"Mock 데이터"};
  }
}
export const logDownload=(travel_id,download_type)=>fetch("/api/download",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({travel_id,download_type})}).catch(()=>{});
