// All reads use stable unique keys and exact counts so a server row cap
// cannot silently turn a partial archive into a complete one.
export async function fetchAllRows(client, table, keys, {pageSize=500}={}) {
  if (!keys?.length || !Number.isInteger(pageSize) || pageSize<1) throw new Error("Invalid pagination configuration");
  const rows=[], seen=new Set();
  let expected=null;
  for (;;) {
    let query=client.from(table).select("*",{count:"exact"});
    for (const key of keys) query=query.order(key,{ascending:true});
    const {data,error,count}=await query.range(rows.length,rows.length+pageSize-1);
    if(error) throw Object.assign(new Error(table+": "+error.message),{code:error.code});
    if(!Number.isSafeInteger(count)||count<0||!Array.isArray(data)) throw new Error(table+": invalid page response");
    if(expected===null) expected=count;
    if(count!==expected) throw new Error(table+": row count changed during sync; retry");
    for(const row of data){
      const values=keys.map(key=>row[key]);
      if(values.some(value=>value===null||value===undefined)) throw new Error(table+": missing pagination key");
      const identity=JSON.stringify(values);
      if(seen.has(identity)) throw new Error(table+": duplicate pagination key; retry");
      seen.add(identity); rows.push(row);
    }
    if(rows.length===expected) return rows;
    if(!data.length||rows.length>expected) throw new Error(table+": incomplete page response; retry");
  }
}
