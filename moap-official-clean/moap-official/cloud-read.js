// Stable primary-key ordering, exact count and completeness checks for every page.
export async function fetchAllRows(client,table,{key="id",pageSize=500,columns="*"}={}){
  if(!Number.isInteger(pageSize)||pageSize<1)throw new Error("Invalid page size");
  const rows=[],seen=new Set();let expected=null,offset=0;
  for(;;){
    const {data,error,count}=await client.from(table).select(columns,{count:"exact"}).order(key,{ascending:true}).range(offset,offset+pageSize-1);
    if(error){const e=new Error(table+": "+error.message);e.code=error.code;throw e;}
    if(!Array.isArray(data)||!Number.isSafeInteger(count)||count<0)throw new Error(table+": 无法核实分页总量");
    if(expected===null)expected=count;
    if(expected!==count)throw new Error(table+": 同步期间数据量发生变化，请重新同步");
    for(const row of data){
      const id=row[key];
      if(id==null||seen.has(String(id)))throw new Error(table+": 分页主键缺失或重复");
      seen.add(String(id));rows.push(row);
    }
    if(rows.length===expected)return rows;
    if(!data.length||rows.length>expected)throw new Error(table+": 分页数据不完整");
    offset=rows.length;
  }
}
export async function resolveEntryRole(client){
  if(!client)return "readonly";
  try{
    const {data,error}=await client.auth.getUser();
    if(error||!data?.user||data.user.is_anonymous)return "readonly";
    const role=await client.rpc("is_admin");
    return !role.error&&role.data===true?"admin":"readonly";
  }catch{return "readonly";}
}
