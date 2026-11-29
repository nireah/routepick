import {listTables} from "./_coda.js";
// 테이블 이름/ID 확인용. 확인 후 이 파일은 삭제해도 됩니다.
export default async function handler(req,res){
  try{res.status(200).json(await listTables())}
  catch(e){res.status(500).json({error:String(e.message)})}
}
